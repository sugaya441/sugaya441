// ============================================
// LINE風UIテーマ（デザインのみ）
// ============================================
const THEME = {
  green: "#06C755",
  bg: "#F2F3F5",
  card: "#FFFFFF",
  text: "#111827",
  muted: "#6B7280",
  border: "#E5E7EB",
  yellow: "#FFD93D",
  shadow: "0 8px 24px rgba(0,0,0,0.06)"
};

const { useState, useEffect, createContext, useContext } = React;

// ============================================
// GAS呼び出しヘルパー（Firestore正本はGAS側）
// ============================================

async function postToGAS(action, payload) {
  if (!GAS_ENDPOINT) throw new Error('GAS_ENDPOINT が未設定です');

  const res = await fetch(GAS_ENDPOINT, {
    method: 'POST',

    body: JSON.stringify({ action, ...payload })
  });

  // Apps ScriptがHTML等を返すケースもあるので、まずテキストで受ける
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error('GAS応答がJSONではありません: ' + text.slice(0, 200));
  }

  if (!res.ok || json.ok === false) {
    const msg = json && (json.error || json.message) ? (json.error || json.message) : 'GASエラー';
    throw new Error(msg);
  }
  // GAS側が { ok:true, data:{...} } 形式で返す場合に備えて、data を自動展開
  if (json && typeof json === 'object' && json.data && typeof json.data === 'object') {
    return Object.assign({ ok: json.ok }, json.data);
  }
  return json;
}

// 互換エイリアス：旧実装（callGas）からの呼び出しを postToGAS に接続
window.callGas = postToGAS;


// ============================================
// グローバル状態管理（ナビゲーション履歴追加）
// ============================================

const AppContext = createContext();

function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [screenHistory, setScreenHistory] = useState(['home']); // ナビゲーション履歴
  const [userData, setUserData] = useState({
    hasMainDivination: false,
    isSubscriber: false,
    isFriend: false,
    shareCount: 0,
    shareLimit: 15,
    divinationHistory: []
  });
  
  // LIFF初期化
  useEffect(() => {
    initializeLiff();
  }, []);
  
  async function initializeLiff() {
    try {
      await liff.init({ liffId: LIFF_ID });
      
      if (!liff.isLoggedIn()) {
        liff.login();
        return;
      }
      
      // 起動パラメータでページ分岐（女神おみくじへ）
      const qs = new URLSearchParams(window.location.search);
      const page = qs.get('page');
      if (page === 'goddess-roulette') {
        const v = qs.get('v');
        const origin = (window.location.origin && window.location.origin.includes('megami-divination.web.app'))
          ? window.location.origin
          : 'https://megami-divination.web.app';
        const rouletteUrl = `${origin}/goddess-roulette.html${v ? `?v=${encodeURIComponent(v)}` : ''}`;
        window.location.replace(rouletteUrl);
        return;
      }

      const profile = await liff.getProfile();
      setUser({
        userId: profile.userId,
        displayName: profile.displayName,
        pictureUrl: profile.pictureUrl
      });
      
      // Firebaseからユーザーデータを取得
      await loadUserData(profile.userId);
      
      setLoading(false);
    } catch (error) {
      console.error('LIFF初期化エラー:', error);
      alert('LINEアプリから開いてください');
      setLoading(false);
    }
  }
  
  async function loadUserData(userId) {
    try {
      // 正本はGAS→Firestore。フロントはGASから必要情報だけ取得する。
      const result = await postToGAS('getUserData', { userId });

      const shareCount = Number(result.shareCount || 0);
      localStorage.setItem('shareCount', String(shareCount));

      setUserData({
        hasMainDivination: !!result.hasMainDivination,
        isSubscriber: !!result.isSubscriber,
        isFriend: true,
        shareCount,
        shareLimit: Number(result.shareLimit || 15),
        divinationHistory: Array.isArray(result.divinationHistory) ? result.divinationHistory : []
      });
    } catch (error) {
      console.error('ユーザーデータ取得エラー:', error);

      // フォールバック：ローカルキャッシュ（正本ではない）
      const cachedShareCount = parseInt(localStorage.getItem('shareCount') || '0', 10);
      setUserData(prev => ({
        ...prev,
        shareCount: Number.isFinite(cachedShareCount) ? cachedShareCount : 0,
        shareLimit: 15
      }));
    }
  }
  
  // ナビゲーション履歴付き画面遷移
  const navigateToScreen = (screen) => {
    setScreenHistory(prev => [...prev, screen]);
    setCurrentScreen(screen);
  };
  
  // 戻る機能
  const navigateBack = () => {
    if (screenHistory.length > 1) {
      const newHistory = [...screenHistory];
      newHistory.pop(); // 現在の画面を削除
      const previousScreen = newHistory[newHistory.length - 1];
      setScreenHistory(newHistory);
      setCurrentScreen(previousScreen);
    } else {
      // 履歴がない場合はホームへ
      setCurrentScreen('home');
      setScreenHistory(['home']);
    }
  };
  
  // ホームへ戻る
  const navigateHome = () => {
    setCurrentScreen('home');
    setScreenHistory(['home']);
  };
  
  const value = {
    user,
    userData,
    loading,
    currentScreen,
    setCurrentScreen: navigateToScreen, // 履歴管理付き
    navigateBack,
    navigateHome,
    canGoBack: screenHistory.length > 1,
    refreshUserData: () => user && loadUserData(user.userId),
    callGas: postToGAS
  };
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function useApp() {
  return useContext(AppContext);
}

// ============================================
// 共通ナビゲーションヘッダーコンポーネント
// ============================================

function NavigationHeader({ title, subtitle, showBack = true, showHome = true }) {
  const { navigateBack, navigateHome, canGoBack } = useApp();
  
  return (
    <div style={{
      position: 'relative',
      textAlign: 'center',
      color: 'white',
      marginBottom: '24px',
      paddingTop: '20px'
    }}>
      {/* 戻るボタン（左上） */}
      {showBack && canGoBack && (
        <button
          onClick={navigateBack}
          style={{
            position: 'absolute',
            left: '0',
            top: '20px',
            background: 'rgba(255,255,255,0.2)',
            border: '1px solid rgba(255,255,255,0.5)',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            backdropFilter: 'blur(10px)'
          }}
        >
          <span>←</span>
          <span>戻る</span>
        </button>
      )}
      
      {/* ホームボタン（右上） */}
      {showHome && (
        <button
          onClick={navigateHome}
          style={{
            position: 'absolute',
            right: '0',
            top: '20px',
            background: 'rgba(255,255,255,0.2)',
            border: '1px solid rgba(255,255,255,0.5)',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            backdropFilter: 'blur(10px)'
          }}
        >
          <span>🏠</span>
          <span>ホーム</span>
        </button>
      )}
      
      {/* タイトル */}
      <h1 style={{ fontSize: '28px', marginBottom: '8px' }}>
        {title}
      </h1>
      {subtitle && (
        <p style={{ fontSize: '14px', opacity: 0.9 }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

// ============================================
// メインアプリコンポーネント
// ============================================

function MainRouter() {
  const { loading, currentScreen } = useApp();
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  switch (currentScreen) {
    case 'home':
      return <HomeScreen />;
    case 'free-divination':
      return <FreeDivinationScreen />;
    case 'free-result':
      return <FreeResultScreen />;
    case 'small-divination':  // 小鑑定
      return <SmallDivinationScreen />;
    case 'medium-divination-theme':  // 中鑑定: テーマ選択
      return <MediumDivinationThemeSelector />;
    case 'medium-divination-goddess':  // 中鑑定: 女神選択
      return <MediumDivinationGoddessSelector />;
    case 'medium-divination-form':  // 中鑑定: 入力・決済
      return <MediumDivinationForm />;
    case 'main-divination':
      return <MainDivinationScreen />;
    case 'subscription':
      return <SubscriptionScreen />;
    case 'mypage':
      return <MyPageScreen />;
    case 'history':
      return <HistoryScreen />;
    default:
      return <HomeScreen />;
  }
}

// ============================================
// ローディング画面
// ============================================

function LoadingScreen() {
  return (
    <div style={{
      width: '100%',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      background: THEME.bg
    }}>
      <div style={{
        fontSize: '48px',
        color: THEME.text,
        marginBottom: '20px'
      }}>
        ✨ 女神占い ✨
      </div>
      <div className="loading-spinner"></div>
      <p style={{
        color: THEME.text,
        marginTop: '16px',
        fontSize: '14px',
        opacity: 0.9
      }}>
        読み込み中...
      </p>
    </div>
  );
}

// ============================================
// ホーム画面
// ============================================

function HomeScreen() {
  const { user, userData, setCurrentScreen } = useApp();
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      {/* ヘッダー */}
      <div style={{ 
        textAlign: 'center', 
        color: THEME.text, 
        marginBottom: '30px',
        paddingTop: '20px'
      }}>
        <h1 style={{ 
          fontSize: '36px', 
          marginBottom: '8px',
          color: THEME.green
        }}>
          ✨ 女神占い ✨
        </h1>
        <p style={{ fontSize: '14px', color: THEME.muted }}> 
          ようこそ、{user?.displayName || 'ゲスト'}さん
        </p>
        {userData.isFriend && (
          <div style={{
            display: 'inline-block',
            background: '#E9F9EF',
            color: THEME.green,
            border: '1px solid #C7F3D6',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '12px',
            marginTop: '8px'
          }}>
            🎁 友達登録割引適用中
          </div>
        )}
      </div>
      
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        {/* マイページカード */}
        <MenuCard
          onClick={() => setCurrentScreen('mypage')}
          style={{ 
            background: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '18px', fontWeight: 'bold', color: THEME.text, marginBottom: '4px' }}>
                📊 マイページ
              </div>
              <div style={{ fontSize: '12px', color: '#666' }}>
                鑑定履歴: {userData.divinationHistory.length}件
              </div>
            </div>
            <div style={{ fontSize: '24px' }}>→</div>
          </div>
        </MenuCard>

        {/* 無料簡易占い */}
        <MenuCard
          onClick={() => setCurrentScreen('free-divination')}
          style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ fontSize: '22px', fontWeight: 'bold', marginBottom: '8px' }}>
            🎁 無料簡易占い
          </div>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>
            あなたの女神を無料で鑑定
          </div>
        </MenuCard>
        
        {/* ========== 小鑑定 ========== */}
        <MenuCard
          onClick={() => setCurrentScreen('small-divination')}
          style={{ 
            background: 'linear-gradient(135deg, #a8e063 0%, #56ab2f 100%)',
            color: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>
                💚 小鑑定
              </div>
              <div style={{ fontSize: '13px', opacity: 0.9 }}>
                女神からのメッセージ
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.3)',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              ¥200
            </div>
          </div>
        </MenuCard>
        
        {/* ========== 中鑑定 ========== */}
        <MenuCard
          onClick={() => setCurrentScreen('medium-divination-theme')}
          style={{ 
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            color: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>
                💖 中鑑定
              </div>
              <div style={{ fontSize: '13px', opacity: 0.9 }}>
                女神を選んで深く相談
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.3)',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              ¥600
            </div>
          </div>
        </MenuCard>
        
        {/* 女神おみくじ */}
        <MenuCard
          onClick={() => {
            const url = `https://megami-divination.web.app/goddess-roulette.html`;
            try {
              window.location.href = url;
            } catch (e) {
              window.location.href = url;
            }
          }}
          style={{
            background: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '22px', fontWeight: 'bold', marginBottom: '8px' }}>
                🎰 女神おみくじ
              </div>
              <div style={{ fontSize: '14px', opacity: 0.9 }}>
                結果をLINEでシェア（画像つき）
              </div>
            </div>
            <div style={{ fontSize: '18px', color: THEME.muted }}>
              ▶
            </div>
          </div>
        </MenuCard>

        {/* 本格鑑定 */}
        <MenuCard
          onClick={() => setCurrentScreen('main-divination')}
          style={{ 
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            color: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>
                🌟 本格鑑定
              </div>
              <div style={{ fontSize: '13px', opacity: 0.9 }}>
                完全版PDF + AI解析
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.3)',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              ¥1,600
            </div>
          </div>
        </MenuCard>

        {/* サブスク */}
        <MenuCard
          onClick={() => setCurrentScreen('subscription')}
          style={{ 
            background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            color: 'white',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>
                📅 小鑑定サブスク
              </div>
              <div style={{ fontSize: '13px', opacity: 0.9 }}>
                週2回配信 + 月1回中鑑定
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.3)',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              ¥2,000/月
            </div>
          </div>
        </MenuCard>

        {/* シェア状況 */}
        {userData.shareCount > 0 && (
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '20px',
            marginTop: '24px',
            boxShadow: THEME.shadow,
            border: '2px solid #ff9800'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>
                現在の割引額
              </div>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#e65100', marginBottom: '8px' }}>
                ¥{(userData.shareCount * 100).toLocaleString()}
              </div>
              <div style={{ fontSize: '12px', color: '#999' }}>
                シェア {userData.shareCount} 回達成！
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ============================================
// メニューカードコンポーネント
// ============================================

function MenuCard({ onClick, style, children }) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: '20px',
        borderRadius: '16px',
        boxShadow: THEME.shadow,
        cursor: 'pointer',
        transition: 'all 0.2s',
        ...style
      }}
      onTouchStart={(e) => {
        e.currentTarget.style.transform = 'scale(0.98)';
      }}
      onTouchEnd={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      {children}
    </div>
  );
}

// ============================================
// プレースホルダー画面（本格実装は後で）
// ============================================

function PlaceholderMainDivinationScreen() {
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        <NavigationHeader 
          title="🌟 本格鑑定"
          subtitle="準備中"
        />
        <div style={{ 
          background: 'white', 
          padding: '40px', 
          borderRadius: '16px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '16px', marginBottom: '20px' }}>
            本格鑑定画面は近日実装予定です
          </p>
        </div>
      </div>
    </div>
  );
}

function PlaceholderMidDivinationScreen() {
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        <NavigationHeader 
          title="💬 個別中鑑定"
          subtitle="準備中"
        />
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', textAlign: 'center' }}>
          <p style={{ fontSize: '16px', marginBottom: '20px' }}>
            個別中鑑定画面は近日実装予定です
          </p>
        </div>
      </div>
    </div>
  );
}

function MyPageScreen() {
  const { user, userData } = useApp();
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <NavigationHeader 
          title="📊 マイページ"
          showBack={true}
        />
        
        {/* ステータスカード */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '16px', color: THEME.text }}>
            ステータス
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <StatusItem 
              label="本鑑定" 
              value={userData.hasMainDivination ? '済み ✅' : '未実施'} 
              active={userData.hasMainDivination}
            />
            <StatusItem 
              label="サブスク会員" 
              value={userData.isSubscriber ? '有効 ✅' : '未加入'} 
              active={userData.isSubscriber}
            />
            <StatusItem 
              label="友達登録" 
              value={userData.isFriend ? '登録済み 🎁' : '未登録'} 
              active={userData.isFriend}
            />
          </div>
        </div>
        
        {/* 鑑定履歴 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '16px', color: THEME.text }}>
            📜 鑑定履歴（{userData.divinationHistory.length}件）
          </h3>
          {userData.divinationHistory.length === 0 ? (
            <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
              まだ鑑定履歴がありません
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {userData.divinationHistory.slice(0, 5).map((item, idx) => (
                <HistoryItem key={idx} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusItem({ label, value, active }) {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '12px',
      background: active ? '#E9F9EF' : THEME.card,
      borderRadius: '8px',
      border: active ? `1px solid ${THEME.green}` : `1px solid ${THEME.border}`,
    }}>
      <span style={{ fontSize: '14px', color: THEME.muted }}>{label}</span>
      <span style={{ 
        fontSize: '14px', 
        fontWeight: 'bold',
        color: active ? THEME.green : THEME.muted
      }}>
        {value}
      </span>
    </div>
  );
}

function HistoryItem({ item }) {
  const getServiceLabel = (type) => {
    switch(type) {
      case 'free': return '無料簡易';
      case 'main': return '本格鑑定';
      case 'mid': return '個別中鑑定';
      case 'subscription': return 'サブスク';
      default: return '鑑定';
    }
  };
  
  return (
    <div style={{
      padding: '16px',
      background: THEME.card,
      borderRadius: '12px',
      border: `1px solid ${THEME.border}`
    }}>
      <div style={{ 
        fontSize: '12px', 
        color: '#999',
        marginBottom: '4px'
      }}>
        {item.createdAt?.toDate?.()?.toLocaleDateString?.() || '日付不明'}
      </div>
      <div style={{ 
        fontSize: '14px', 
        fontWeight: 'bold',
        color: THEME.text,
        marginBottom: '8px'
      }}>
        {getServiceLabel(item.serviceType)}
      </div>
      {item.resultUrl && (
        <button
          onClick={() => window.open(item.resultUrl, '_blank')}
          style={{
            background: THEME.green,
            color: 'white',
            border: 'none',
            padding: '6px 16px',
            borderRadius: '6px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          結果を見る
        </button>
      )}
    </div>
  );
}

function HistoryScreen() {
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        <NavigationHeader 
          title="📜 鑑定履歴"
          subtitle="全履歴"
        />
        <div style={{ background: 'white', padding: '40px', borderRadius: '16px', textAlign: 'center' }}>
          <p style={{ fontSize: '16px', marginBottom: '20px' }}>
            履歴詳細画面は近日実装予定です
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================
// レンダリング
// ============================================

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);