// ============================================
// 無料鑑定結果表示画面（シンプル割引: 1シェア=¥100引き）
// v3.4 - 統一割引制度実装 + PNG画像表示対応
// ============================================

// 女神画像URLマッピング（グローバル関数）
const getGoddessImageUrl = (goddessName) => {
  const IMAGE_BASE_PATH = '/images/goddesses';
  const GODDESS_IMAGE_URLS = {
    'ククリヒメ': `${IMAGE_BASE_PATH}/ククリヒメ.png`,
    'コノハナサクヤヒメ': `${IMAGE_BASE_PATH}/コノハナサクヤヒメ.png`,
    'ハニヤスヒメ': `${IMAGE_BASE_PATH}/ハニヤスヒメ.png`,
    'イワナガヒメ': `${IMAGE_BASE_PATH}/イワナガヒメ.png`,
    'ヌナカワヒメ': `${IMAGE_BASE_PATH}/ヌナカワヒメ.png`,
    'アマノウズメ': `${IMAGE_BASE_PATH}/アマノウズメ.png`,
    'カグヤマビメ': `${IMAGE_BASE_PATH}/カグヤマビメ.png`,
    'オオゲツヒメ': `${IMAGE_BASE_PATH}/オオゲツヒメ.png`,
    'セオリツヒメ': `${IMAGE_BASE_PATH}/セオリツヒメ.png`,
    'イザナミ': `${IMAGE_BASE_PATH}/イザナミ.png`,
    'ヤマノカミ': `${IMAGE_BASE_PATH}/ヤマノカミ.png`,
    'アラハバキ': `${IMAGE_BASE_PATH}/アラハバキ.png`,
    'カミムスヒ': `${IMAGE_BASE_PATH}/カミムスヒ.png`
  };
  
  const cleanName = goddessName.replace(/[（(].*?[)）]/g, '').trim();
  return GODDESS_IMAGE_URLS[cleanName] || null;
};

// 女神イラスト表示設定（ズーム＆位置調整）
const GODDESS_DISPLAY_CONFIG = {
  // ========================================
  // グローバル設定
  // ========================================
  defaultZoom: 1.0,        // 基本ズーム倍率（1.0 = 100%）
  defaultPositionY: 50,    // 垂直位置（0=最上部、50=中央、100=最下部）
  
  // ========================================
  // 個別設定（女神ごとの微調整）
  // ========================================
  // 設定例：
  // 'ククリヒメ': { zoom: 1.3, positionY: 30 },  // 30%拡大、画像を上に移動（顔重視）
  // 'コノハナサクヤヒメ': { zoom: 1.0, positionY: 50 },  // 標準サイズ、中央
  
  // positionY の目安（画像の移動方向）：
  //   0-20  : 画像を大きく上に移動（顔・頭部が中心に）★顔アップに最適
  //   20-40 : 画像を上に移動（顔が見やすい）
  //   40-60 : 中央（バランス重視）← 50がデフォルト
  //   60-80 : 画像を下に移動（全身が見やすい）
  //   80-100: 画像を大きく下に移動（足元まで見える）
  
  // ※positionYは画像の移動量を表します：
  //   小さい値(0-30) = 画像を上に移動 → 顔が中心に
  //   大きい値(70-100) = 画像を下に移動 → 全身が見える
  
  // 本質女神（OS）
  'ククリヒメ': { zoom: 2.5, positionY: 20 },
  'コノハナサクヤヒメ': { zoom: 2.5, positionY: 20 },
  'ハニヤスヒメ': { zoom: 2.5, positionY: 20 },
  'イワナガヒメ': { zoom: 2.5, positionY: 20 },
  'ヌナカワヒメ': { zoom: 2.5, positionY: 20 },
  
  // 覚醒女神（スイッチ）
  'アマノウズメ': { zoom: 2.5, positionY: 20 },
  'カグヤマビメ': { zoom: 2.5, positionY: 20 },
  'オオゲツヒメ': { zoom: 2.5, positionY: 20 },
  'セオリツヒメ': { zoom: 2.5, positionY: 20 },
  
  // 至上神格
  'イザナミ': { zoom: 3.5, positionY: 0 },
  'ヤマノカミ': { zoom: 2.5, positionY: 20 },
  'アラハバキ': { zoom: 3.5, positionY: 0 },
  'カミムスヒ': { zoom: 3.5, positionY: 0 }
};

// 女神の表示設定を取得
const getGoddessDisplayConfig = (goddessName) => {
  const cleanName = goddessName.replace(/[（(].*?[)）]/g, '').trim();
  const config = GODDESS_DISPLAY_CONFIG[cleanName];
  
  return {
    zoom: config?.zoom || GODDESS_DISPLAY_CONFIG.defaultZoom,
    positionY: config?.positionY !== undefined ? config.positionY : GODDESS_DISPLAY_CONFIG.defaultPositionY
  };
};

function FreeResultScreen() {
  const { user, userData, setCurrentScreen, callGas, makeIdempotencyKey, refreshUserData } = useApp();
  const [result, setResult] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [imageUrl, setImageUrl] = useState(null);
  const [shareCount, setShareCount] = useState(0);
  const canvasRef = React.useRef(null);
  
  // シンプル割引計算（1シェア = ¥100引き、最大50%）
  const calculateShareDiscount = (basePrice, shares) => {
    const discountPerShare = 100;
    const maxDiscountRate = 0.5;
    
    const rawDiscount = shares * discountPerShare;
    const maxDiscount = Math.floor(basePrice * maxDiscountRate);
    
    const discount = Math.min(rawDiscount, maxDiscount);
    const finalPrice = basePrice - discount;
    const maxReached = rawDiscount >= maxDiscount;
    const sharesNeeded = maxReached ? 0 : Math.ceil((maxDiscount - rawDiscount) / discountPerShare);
    
    return { discount, finalPrice, maxReached, sharesNeeded };
  };
  
  // 各商品の価格計算
  const mainDivination = calculateShareDiscount(1500, shareCount);      // 本格鑑定
  const subscription = calculateShareDiscount(2000, shareCount);        // サブスク
  const setDiscount = calculateShareDiscount(3600, shareCount);         // セット割
  
  useEffect(() => {
    const storedResult = localStorage.getItem('freeReadingResult');
    if (storedResult) {
      const parsedResult = JSON.parse(storedResult);
      setResult(parsedResult);

      // shareCountはGAS正本（users.shareCount）を優先
      (async () => {
        if (!user?.userId) {
          const cached = parseInt(localStorage.getItem('shareCount_cache') || '0', 10);
          setShareCount(Number.isFinite(cached) ? cached : 0);
          return;
        }
        try {
          const res = await callGas('getUserData', { userId: user?.userId });
          const sc = Number.isFinite(res?.user?.shareCount) ? res.user.shareCount : 0;
          setShareCount(sc);
          localStorage.setItem('shareCount_cache', String(sc));
        } catch (e) {
          const cached = parseInt(localStorage.getItem('shareCount_cache') || '0', 10);
          setShareCount(Number.isFinite(cached) ? cached : 0);
        }
      })();

      generateResultImage(parsedResult);
    } else {
      setCurrentScreen('home');
    }
  }, []);
  
  // シェア記録
  const recordShare = async (platform) => {
    try {
      // シェア自体は記録だけ（割引カウントは『友だち追加＋無料鑑定完了』で増える）
      await callGas('shareComplete', {
        userId: user?.userId,
        platform,
        goddessName: result?.name,
        goddessCode: result?.code || '',
        idempotencyKey: makeIdempotencyKey('share')
      });
    } catch (error) {
      console.error('シェア記録エラー（GAS）:', error);
    }

    // カウントはここでは増やさない（成立条件はGAS側で判定）
    refreshUserData && refreshUserData();
    setTimeout(() => {
      alert('シェアありがとうございます！\n\n友だち追加＋無料鑑定完了で割引が増えます。');
    }, 300);
  };
  
  // Canvas画像生成（前回と同じ）
  const generateResultImage = (goddess) => {
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      canvas.width = 1080;
      canvas.height = 1080;
      
      const gradient = ctx.createLinearGradient(0, 0, 0, 1080);
      gradient.addColorStop(0, goddess.color || '#06C755');
      gradient.addColorStop(1, '#06C755');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1080, 1080);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 60px "Noto Sans JP", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌟 女神占い結果 🌟', 540, 120);
      
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 10;
      ctx.fillRect(140, 200, 800, 600);
      ctx.shadowColor = 'transparent';
      
      ctx.font = '120px Arial';
      ctx.fillText(goddess.fruitName, 540, 340);
      
      ctx.fillStyle = goddess.color || '#06C755';
      ctx.font = 'bold 70px "Noto Sans JP", Arial, sans-serif';
      ctx.fillText(goddess.name, 540, 450);
      
      ctx.fillStyle = '#666666';
      ctx.font = '36px "Noto Sans JP", Arial, sans-serif';
      ctx.fillText(goddess.category, 540, 510);
      
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 28px "Noto Sans JP", Arial, sans-serif';
      wrapText(ctx, goddess.catchphrase, 540, 580, 720, 40);
      
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(190, 720);
      ctx.lineTo(890, 720);
      ctx.stroke();
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px "Noto Sans JP", Arial, sans-serif';
      ctx.fillText('あなたも無料で占ってみませんか？', 540, 880);
      
      ctx.font = '32px "Noto Sans JP", Arial, sans-serif';
      ctx.fillText('👉 LINE公式アカウント: @711ifbss', 540, 940);
      
      ctx.font = '28px "Noto Sans JP", Arial, sans-serif';
      ctx.fillText('女神占い - 13柱の女神があなたを導く', 540, 1000);
      
      try {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            setImageUrl(url);
          }
        }, 'image/png');
      } catch (error) {
        console.error('Canvas生成エラー:', error);
      }
    }, 100);
  };
  
  const wrapText = (ctx, text, x, y, maxWidth, lineHeight) => {
    const chars = Array.from(text);
    let line = '';
    let lineY = y;
    
    for (let i = 0; i < chars.length; i++) {
      const testLine = line + chars[i];
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, lineY);
        line = chars[i];
        lineY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, lineY);
  };
  
  // SNSシェア関数（前回と同じ、recordShareのみ追加）
  const handleLINEShare = async () => {
    if (!result || !liff.isLoggedIn()) {
      alert('LINEにログインしてください');
      return;
    }
    
    setSharing(true);

    const refToken = makeIdempotencyKey('ref');
    const shareUrl = `https://liff.line.me/${LIFF_ID}?ref=${encodeURIComponent(user?.userId || '')}&t=${encodeURIComponent(refToken)}`;
    
    try {
      await liff.shareTargetPicker([
        {
          type: 'flex',
          altText: `私の女神は【${result.name}${result.fruitName}】でした！`,
          contents: {
            type: 'bubble',
            size: 'mega',
            header: {
              type: 'box',
              layout: 'vertical',
              contents: [
                {
                  type: 'text',
                  text: '🌟 女神占い結果',
                  color: '#ffffff',
                  align: 'center',
                  size: 'xl',
                  weight: 'bold'
                }
              ],
              backgroundColor: result.color || '#06C755',
              paddingAll: '20px'
            },
            body: {
              type: 'box',
              layout: 'vertical',
              contents: [
                {
                  type: 'text',
                  text: '私の女神は...',
                  size: 'sm',
                  color: '#999999',
                  margin: 'md'
                },
                {
                  type: 'text',
                  text: result.name + result.fruitName,
                  size: 'xxl',
                  weight: 'bold',
                  margin: 'md',
                  wrap: true
                },
                {
                  type: 'text',
                  text: result.category,
                  size: 'xs',
                  color: '#999999',
                  margin: 'md'
                },
                {
                  type: 'separator',
                  margin: 'xl'
                },
                {
                  type: 'box',
                  layout: 'vertical',
                  margin: 'xl',
                  contents: [
                    {
                      type: 'text',
                      text: result.catchphrase,
                      size: 'sm',
                      wrap: true,
                      color: '#666666'
                    }
                  ]
                },
                {
                  type: 'separator',
                  margin: 'xl'
                },
                {
                  type: 'box',
                  layout: 'vertical',
                  margin: 'lg',
                  contents: [
                    {
                      type: 'text',
                      text: '👉 LINE公式アカウント',
                      size: 'xs',
                      color: '#999999',
                      margin: 'sm'
                    },
                    {
                      type: 'text',
                      text: '@711ifbss',
                      size: 'sm',
                      color: '#06C755',
                      weight: 'bold',
                      margin: 'xs'
                    }
                  ]
                }
              ]
            },
            footer: {
              type: 'box',
              layout: 'vertical',
              contents: [
                {
                  type: 'button',
                  style: 'primary',
                  action: {
                    type: 'uri',
                    label: 'あなたも占ってみる',
                    uri: shareUrl
                  },
                  color: result.color || '#06C755'
                }
              ]
            }
          }
        }
      ]);
      
      await recordShare('LINE');
    } catch (error) {
      if (error.code !== 'CANCEL') {
        console.error('LINEシェアエラー:', error);
        alert('シェアに失敗しました');
      }
    } finally {
      setSharing(false);
    }
  };
  
  const handleTwitterShare = async () => {
    const text = `私の女神は【${result.name}${result.fruitName}】でした！\n\n${result.catchphrase}\n\nあなたも無料で占ってみませんか？\n\n👉 LINE公式アカウントを友達追加\n   @711ifbss\n\n#女神占い #占い`;
    const refToken = makeIdempotencyKey('ref');
    const url = `https://liff.line.me/${LIFF_ID}?ref=${encodeURIComponent(user?.userId || '')}&t=${encodeURIComponent(refToken)}`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(twitterUrl, '_blank');
    await recordShare('Twitter');
  };
  
  const handleFacebookShare = async () => {
    const refToken = makeIdempotencyKey('ref');
    const url = `https://liff.line.me/${LIFF_ID}?ref=${encodeURIComponent(user?.userId || '')}&t=${encodeURIComponent(refToken)}`;
    const quote = `私の女神は【${result.name}${result.fruitName}】でした！ ${result.catchphrase}\n\nあなたも無料で占ってみませんか？\n\n👉 LINE公式アカウント: @711ifbss`;
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(quote)}`;
    window.open(facebookUrl, '_blank', 'width=600,height=400');
    await recordShare('Facebook');
  };
  
  const handleInstagramShare = async () => {
    if (!imageUrl) {
      alert('画像を生成中です。少しお待ちください。');
      return;
    }
    
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `goddess-result-${result.name}.png`;
    link.click();
    
    const refToken = makeIdempotencyKey('ref');
    const url = `https://liff.line.me/${LIFF_ID}?ref=${encodeURIComponent(user?.userId || '')}&t=${encodeURIComponent(refToken)}`;

    const text = `私の女神は【${result.name}${result.fruitName}】でした！\n\n${result.catchphrase}\n\nあなたも無料で占ってみませんか？\n\n👉 LINE公式アカウント: @711ifbss\n\n🔗占いはこちら: ${url}\n\n#女神占い #占い`;
    
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        alert('📸 画像をダウンロードしました！\n📝 説明文をコピーしました！\n\nInstagramアプリで画像を投稿してください。');
      }).catch(() => {
        alert('📸 画像をダウンロードしました！\n\n投稿文:\n' + text);
      });
    } else {
      alert('📸 画像をダウンロードしました！\n\n投稿文:\n' + text);
    }
    
    await recordShare('Instagram');
  };
  
  if (!result) {
    return (
      <div className="gradient-bg" style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }
  
  const totalDiscount = shareCount * 100;
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px', paddingTop: '8px', paddingBottom: '60px' }}>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      
      <div style={{ 
        textAlign: 'center', 
        color: 'white', 
        marginBottom: '30px',
        paddingTop: '0px'
      }}>
        <h1 style={{ fontSize: '32px', marginBottom: '10px' }}>
          ✨ あなたの女神が判明！✨
        </h1>
        <p style={{ fontSize: '14px', opacity: 0.9 }}>
          無料簡易鑑定結果
        </p>
      </div>

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <GoddessCard goddess={result} />
        
        {/* シェア達成バナー */}
        {shareCount > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, #ff9800 0%, #ff5722 100%)',
            borderRadius: '20px',
            padding: '24px',
            marginTop: '24px',
            color: 'white',
            textAlign: 'center',
            boxShadow: '0 8px 24px rgba(255, 152, 0, 0.4)'
          }}>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>🎉</div>
            <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '12px' }}>
              シェア {shareCount} 回達成！
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '16px' }}>
              全商品 ¥{totalDiscount.toLocaleString()} 引き
            </div>
            
            <div style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '12px',
              padding: '16px',
              fontSize: '14px',
              lineHeight: '1.8'
            }}>
              <div>本格鑑定: ¥{mainDivination.finalPrice.toLocaleString()}</div>
              <div>サブスク: ¥{subscription.finalPrice.toLocaleString()}/月</div>
              <div>セット割: ¥{setDiscount.finalPrice.toLocaleString()}</div>
            </div>
          </div>
        )}
        
        {/* シェアボタンセクション */}
        <div style={{
          background: 'white',
          borderRadius: '20px',
          padding: '28px',
          marginTop: '24px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
        }}>
          <h3 style={{ 
            fontSize: '20px', 
            fontWeight: 'bold', 
            marginBottom: '12px',
            textAlign: 'center',
            color: '#333'
          }}>
            📢 シェアで全商品¥100引き！
          </h3>
          
          <p style={{ 
            fontSize: '13px', 
            color: '#666', 
            textAlign: 'center',
            marginBottom: '20px',
            lineHeight: '1.6'
          }}>
            1回シェアするごとに全商品¥100ずつお得に！
          </p>
          
          {/* 簡単な進捗表示 */}
          <div style={{
            background: '#f5f5f5',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>
              現在の割引額
            </div>
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#e65100' }}>
              ¥{totalDiscount.toLocaleString()}
            </div>
            <div style={{ fontSize: '12px', color: '#999', marginTop: '8px' }}>
              {shareCount === 0 && 'シェアして割引をGET！'}
              {shareCount > 0 && shareCount < 5 && `あと${5 - shareCount}回で¥500引き`}
              {shareCount >= 5 && shareCount < 10 && `あと${10 - shareCount}回で¥1,000引き`}
              {shareCount >= 10 && '素晴らしい！たくさんシェアありがとう🎉'}
            </div>
          </div>
          
          {/* SNSボタングリッド */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px'
          }}>
            <button
              onClick={handleLINEShare}
              disabled={sharing}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '14px',
                background: '#06C755',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: sharing ? 'not-allowed' : 'pointer',
                opacity: sharing ? 0.6 : 1,
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '20px' }}>💬</span>
              <span>LINE</span>
            </button>
            
            <button
              onClick={handleTwitterShare}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '14px',
                background: '#000000',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '20px' }}>🐦</span>
              <span>Twitter</span>
            </button>
            
            <button
              onClick={handleFacebookShare}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '14px',
                background: '#1877F2',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '20px' }}>📘</span>
              <span>Facebook</span>
            </button>
            
            <button
              onClick={handleInstagramShare}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '14px',
                background: 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '20px' }}>📸</span>
              <span>Instagram</span>
            </button>
          </div>
        </div>
        
        {/* アップセルCTA */}
        <div style={{
          background: 'white',
          borderRadius: '20px',
          padding: '28px',
          marginTop: '24px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          border: shareCount > 0 ? '2px solid #ff9800' : '2px solid #06C755'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div style={{ fontSize: '28px', marginBottom: '12px' }}>✨</div>
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px', color: '#333' }}>
              もっと詳しく知りたい方へ
            </h3>
          </div>
          
          <div style={{
            background: shareCount > 0 ? '#fff3e0' : '#f3f4f6',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
          }}>
            {shareCount > 0 ? (
              <>
                <div style={{ fontSize: '14px', color: '#ff9800', fontWeight: 'bold', marginBottom: '12px', textAlign: 'center' }}>
                  🎉 シェア {shareCount} 回達成！ ¥{totalDiscount.toLocaleString()} 引き適用
                </div>
                <div style={{ fontSize: '16px', color: '#333', fontWeight: 'bold', textAlign: 'center', marginBottom: '16px' }}>
                  本格鑑定 ¥{mainDivination.finalPrice.toLocaleString()}
                </div>
                {!mainDivination.maxReached && (
                  <div style={{ fontSize: '12px', color: '#ff9800', textAlign: 'center' }}>
                    あと{mainDivination.sharesNeeded}回で最大割引！
                  </div>
                )}
              </>
            ) : (
              <div style={{ fontSize: '14px', color: '#666', textAlign: 'center', lineHeight: '1.6' }}>
                シェアすると全商品がお得に！<br/>
                1シェア = ¥100引き
              </div>
            )}
          </div>
          
          <button
            onClick={() => {
              localStorage.setItem('discountAmount', totalDiscount.toString());
              localStorage.setItem('shareCount', shareCount.toString());
              setCurrentScreen('main-divination');
            }}
            style={{
              width: '100%',
              padding: '16px',
              background: '#06C755',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              marginBottom: '12px',
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)'
            }}
          >
            本格鑑定を申し込む（¥{mainDivination.finalPrice.toLocaleString()}）
          </button>
          
          <div style={{
            fontSize: '11px',
            color: '#999',
            textAlign: 'center',
            lineHeight: '1.6'
          }}>
            ✓ 13柱女神の完全分析<br/>
            ✓ AI生成による9章構成レポート<br/>
            ✓ 五行・脳波・人生イベント詳細
          </div>
        </div>
        
        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <button
            onClick={() => setCurrentScreen('home')}
            style={{
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: '1px solid white',
              padding: '12px 32px',
              borderRadius: '24px',
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            ← ホームに戻る
          </button>
        </div>
      </div>
    </div>
  );
}

// 女神カードコンポーネント（viewBox補正あり）

function GoddessCard({ goddess }) {
  const v = (typeof GODDESS_VISUALS !== 'undefined')
    ? GODDESS_VISUALS.find(x => x.name === (goddess && goddess.name))
    : null;

  // イラスト表示（固定フレーム / コードで調整）
  // - ILLUST_ZOOM を変えると拡大縮小（1.00=基準）
  // - ILLUST_ANCHOR_X/Y は GoddessCharacter の translate 基準点（画角内の位置）
  const ILLUST_FRAME_W = 160;
  const ILLUST_FRAME_H = 260;
  const ILLUST_ANCHOR_X = 80;
  const ILLUST_ANCHOR_Y = 60;
  const ILLUST_ZOOM = 2.70;

  const z = (Number.isFinite(ILLUST_ZOOM) && ILLUST_ZOOM > 0) ? ILLUST_ZOOM : 1.00;
  const viewW = ILLUST_FRAME_W / z;
  const viewH = ILLUST_FRAME_H / z;

  // すべての女神を同じviewBox（同じ枠）で表示する
  // ※ window.MEGAMI_zoomViewBox があれば、さらに追加の補正も可能
  const baseViewBox = `${ILLUST_ANCHOR_X - (ILLUST_ANCHOR_X / z)} ${ILLUST_ANCHOR_Y - (ILLUST_ANCHOR_Y / z)} ${viewW} ${viewH}`;
  const computedViewBox = (window.MEGAMI_zoomViewBox && window.MEGAMI_zoomViewBox(baseViewBox)) || baseViewBox;

  // フルーツ名に絵文字が入っていなければ補う（既に含まれる場合はそのまま）
  const fruitEmoji = {
    'キウイ': '🥝',
    'イチゴ': '🍓',
    'オレンジ': '🍊',
    'ブドウ': '🍇',
    'ブルーベリー': '🫐',
    'パイナップル': '🍍',
    'リンゴ': '🍎',
    'メロン': '🍈',
    'マスカット': '🍇',
    '栗': '🌰',
    'プラム': '🍑',
    'レインボーグレープ': '🍇',
    'ドラゴンフルーツ': '🐉'
  };
  const fruitRaw = (goddess && goddess.fruitName) ? String(goddess.fruitName) : '';
  const hasEmoji = /[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(fruitRaw);
  const fruitLabel = hasEmoji ? fruitRaw : (fruitRaw + (fruitEmoji[fruitRaw] || ''));
  const bg = (goddess?.color || v?.color || '#F5F6F7');

  return (
    <div style={{
      background: THEME.card,
      borderRadius: '20px',
      padding: '18px',
      boxShadow: THEME.shadow,
      display: 'flex',
      flexDirection: 'column',
      gap: '14px'
    }}>
      {/* 上段：左テキスト／右イラスト */}
      <div style={{
        display: 'flex',
        gap: '16px',
        alignItems: 'stretch'
      }}>
        <div style={{
          flex: 1,
          minWidth: 0,
          padding: '4px 4px'
        }}>
          <div style={{
            fontSize: '13px',
            color: THEME.muted,
            fontWeight: '800',
            marginBottom: '6px'
          }}>
            {goddess.category}
          </div>

          <div style={{
            fontSize: '32px',
            fontWeight: '900',
            color: THEME.text,
            lineHeight: '1.15',
            marginBottom: '8px'
          }}>
            {goddess.name}
          </div>

          <div style={{
            fontSize: '14px',
            color: THEME.muted,
            fontWeight: '700'
          }}>
            {fruitLabel}
          </div>
        </div>

        {/* イラスト（イラストのみ） */}
        <div style={{
          flex: '0 0 42%',
          maxWidth: '190px',
          borderRadius: '16px',
          padding: '6px',
          background: `linear-gradient(135deg, ${bg} 0%, #FFFFFF 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}>
          {(() => {
            const imageUrl = getGoddessImageUrl(goddess.name);
            const displayConfig = getGoddessDisplayConfig(goddess.name);
            
            // positionYを使って上下移動量を計算
            // positionY: 0 → 上に移動、50 → 中央、100 → 下に移動
            const translateY = (50 - displayConfig.positionY) * 0.5; // -25% ~ +25%
            
            return imageUrl ? (
              <img 
                src={imageUrl}
                alt={goddess.name}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '240px',
                  objectFit: 'contain',
                  transform: `scale(${displayConfig.zoom}) translateY(${translateY}%)`,
                  transformOrigin: 'center',
                  transition: 'transform 0.3s ease',
                  borderRadius: '8px'
                }}
                loading="lazy"
                onError={(e) => {
                  console.error(`画像読込失敗: ${goddess.name}`);
                  e.target.style.display = 'none';
                  const parent = e.target.parentElement;
                  if (parent) {
                    parent.innerHTML = '<div style="color: #999; font-size: 12px; text-align: center; padding: 20px;">画像読込中...</div>';
                  }
                }}
              />
            ) : (
              <div style={{ 
                color: '#999', 
                fontSize: '12px',
                textAlign: 'center',
                padding: '20px'
              }}>
                画像準備中
              </div>
            );
          })()}
                  </div>
      </div>

      {/* キャッチフレーズ */}
      <div style={{
        fontSize: '16px',
        fontWeight: '800',
        color: THEME.text,
        lineHeight: '1.6',
        background: '#F7F8FA',
        borderRadius: '14px',
        padding: '12px'
      }}>
        {goddess.catchphrase}
      </div>

      {/* 説明 */}
      <div style={{
        fontSize: '14px',
        color: THEME.text,
        lineHeight: '1.75'
      }}>
        {goddess.description}
      </div>

      {/* あなたへのメッセージ */}
      <div style={{
        borderTop: `1px solid ${THEME.border}`,
        paddingTop: '12px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '8px',
          fontSize: '14px',
          fontWeight: '800',
          color: THEME.text
        }}>
          <span role="img" aria-label="message">📝</span>
          あなたへのメッセージ
        </div>
        <div style={{ fontSize: '14px', color: THEME.text, lineHeight: '1.75' }}>
          {goddess.shortMessage}
        </div>
      </div>
    </div>
  );
}


// ============================================
// 女神イラスト正本（13柱）
// goddess_complete.jsx から移植
// ============================================

const GoddessCharacter = ({ x, y, color, hairColor, name, fruitName, catchphrase, skinColor, fruitPattern, hairStyle, accessories, pose }) => {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* 首 */}
      <rect x="-6" y="18" width="12" height="6" fill={skinColor} rx="2"/>
      
      {/* 白い小袖（上衣） */}
      <path d="M -18 24 L -18 38 L -12 38 L -12 24 Z" fill="white" stroke={color} strokeWidth="0.8" opacity="0.95"/>
      <path d="M 18 24 L 18 38 L 12 38 L 12 24 Z" fill="white" stroke={color} strokeWidth="0.8" opacity="0.95"/>
      <rect x="-12" y="24" width="24" height="16" fill="white" stroke={color} strokeWidth="0.8" opacity="0.95"/>
      
      {/* 襟元にフルーツカラー */}
      <path d="M -8 24 L 0 28 L 8 24" fill={color} opacity="0.3"/>
      
      {/* 袴（フルーツカラー） */}
      <path d="M -15 40 L -15 62 L -8 62 L -8 40 Z" fill={color} opacity="0.9"/>
      <path d="M 15 40 L 15 62 L 8 62 L 8 40 Z" fill={color} opacity="0.9"/>
      <rect x="-8" y="40" width="16" height="22" fill={color} opacity="0.85"/>
      
      {/* 袴のプリーツ */}
      <line x1="-12" y1="40" x2="-12" y2="62" stroke={color} strokeWidth="1" opacity="0.6"/>
      <line x1="-4" y1="40" x2="-4" y2="62" stroke={color} strokeWidth="1" opacity="0.6"/>
      <line x1="4" y1="40" x2="4" y2="62" stroke={color} strokeWidth="1" opacity="0.6"/>
      <line x1="12" y1="40" x2="12" y2="62" stroke={color} strokeWidth="1" opacity="0.6"/>
      
      {/* 袴紐 */}
      <rect x="-14" y="38" width="28" height="3" fill={color}/>
      
      {/* 腕（袖） */}
      <g>
        <path d="M -18 26 Q -24 30, -26 38" fill="white" stroke={color} strokeWidth="0.8" opacity="0.9"/>
        <ellipse cx="-26" cy="40" rx="3.5" ry="4" fill={skinColor}/>
      </g>
      <g>
        <path d="M 18 26 Q 24 30, 26 38" fill="white" stroke={color} strokeWidth="0.8" opacity="0.9"/>
        <ellipse cx="26" cy="40" rx="3.5" ry="4" fill={skinColor}/>
      </g>
      
      {/* 足袋と草履 */}
      <ellipse cx="-6" cy="63" rx="4" ry="2.5" fill="white"/>
      <ellipse cx="6" cy="63" rx="4" ry="2.5" fill="white"/>
      <ellipse cx="-6" cy="65" rx="5" ry="2" fill="#8D6E63" opacity="0.8"/>
      <ellipse cx="6" cy="65" rx="5" ry="2" fill="#8D6E63" opacity="0.8"/>
      
      {/* 頭（フルーツカラーの肌） */}
      <ellipse cx="0" cy="8" rx="16" ry="18" fill={skinColor}/>
      
      {/* フルーツ模様 */}
      {fruitPattern}
      
      {/* 髪 */}
      {hairStyle}
      
      {/* 耳 */}
      <ellipse cx="-15" cy="8" rx="3" ry="4" fill={skinColor} opacity="0.8"/>
      <ellipse cx="15" cy="8" rx="3" ry="4" fill={skinColor} opacity="0.8"/>
      
      {/* 眉 */}
      <path d="M -10 0 Q -7 -1, -4 0" stroke="#6B4423" strokeWidth="1.2" fill="none"/>
      <path d="M 4 0 Q 7 -1, 10 0" stroke="#6B4423" strokeWidth="1.2" fill="none"/>
      
      {/* 目 */}
      <ellipse cx="-7" cy="4" rx="4" ry="5" fill="white"/>
      <ellipse cx="-7" cy="5" rx="3" ry="4" fill="#2C1810"/>
      <circle cx="-6" cy="4" r="1.8" fill="white"/>
      <ellipse cx="7" cy="4" rx="4" ry="5" fill="white"/>
      <ellipse cx="7" cy="5" rx="3" ry="4" fill="#2C1810"/>
      <circle cx="8" cy="4" r="1.8" fill="white"/>
      
      {/* 鼻 */}
      <ellipse cx="0" cy="9" rx="1.5" ry="1" fill={skinColor} opacity="0.8"/>
      
      {/* 口 */}
      <path d="M -5 13 Q 0 15, 5 13" stroke="#FF6B9D" strokeWidth="1.8" fill="none"/>
      
      {/* 頬の赤み */}
      <ellipse cx="-11" cy="10" rx="4" ry="3" fill={color} opacity="0.3"/>
      <ellipse cx="11" cy="10" rx="4" ry="3" fill={color} opacity="0.3"/>
      
      {/* アクセサリー */}
      {accessories}
      
      {/* ポーズ */}
      {pose}
      

    </g>
  );
};

const GODDESS_VISUALS = [

    // 本質女神（OS）
    {
      name: "ククリヒメ",
      fruitName: "キウイ🥝",
      catchphrase: "アイデアの泉✨無限に湧き出る系女子",
      x: 80, y: 130,
      color: "#A8E6CF",
      skinColor: "#A8E6A0",
      fruitPattern: (
        <>
          <circle cx="-8" cy="2" r="0.8" fill="#2C1810" opacity="0.6"/>
          <circle cx="-5" cy="4" r="0.8" fill="#2C1810" opacity="0.6"/>
          <circle cx="0" cy="3" r="0.8" fill="#2C1810" opacity="0.6"/>
          <circle cx="5" cy="4" r="0.8" fill="#2C1810" opacity="0.6"/>
          <circle cx="8" cy="2" r="0.8" fill="#2C1810" opacity="0.6"/>
          <circle cx="0" cy="10" r="0.8" fill="#2C1810" opacity="0.6"/>
          <circle cx="0" cy="6" r="10" fill="#E8F5C8" opacity="0.3"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -5 Q -18 -12, -12 -16 Q 0 -17, 12 -16 Q 18 -12, 16 -5 Q 12 8, 0 12 Q -12 8, -16 -5" 
              fill="#8D6E3A" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "コノハナサクヤヒメ",
      fruitName: "イチゴ🍓",
      catchphrase: "燃える情熱💖一瞬で世界変える系",
      x: 200, y: 130,
      color: "#FFB3BA",
      skinColor: "#FF6B6B",
      fruitPattern: (
        <>
          <ellipse cx="-9" cy="1" rx="1" ry="0.8" fill="#FFE66D" opacity="0.7"/>
          <ellipse cx="-6" cy="5" rx="1" ry="0.8" fill="#FFE66D" opacity="0.7"/>
          <ellipse cx="0" cy="4" rx="1" ry="0.8" fill="#FFE66D" opacity="0.7"/>
          <ellipse cx="6" cy="5" rx="1" ry="0.8" fill="#FFE66D" opacity="0.7"/>
          <ellipse cx="9" cy="1" rx="1" ry="0.8" fill="#FFE66D" opacity="0.7"/>
          <ellipse cx="0" cy="11" rx="1" ry="0.8" fill="#FFE66D" opacity="0.7"/>
          <ellipse cx="0" cy="8" rx="12" ry="14" fill="#FF4757" opacity="0.3"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -6 Q -20 -14, 0 -19 Q 20 -14, 16 -6 L 14 20 L 0 8 L -14 20 Z" 
              fill="#66BB6A" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "ハニヤスヒメ",
      fruitName: "オレンジ🍊",
      catchphrase: "全部見えてる👀包容力MAX安定系",
      x: 320, y: 130,
      color: "#DEB887",
      skinColor: "#FFA552",
      fruitPattern: (
        <>
          <line x1="0" y1="-8" x2="0" y2="16" stroke="#FF8C42" strokeWidth="1.5" opacity="0.4"/>
          <line x1="-10" y1="-2" x2="10" y2="12" stroke="#FF8C42" strokeWidth="1.5" opacity="0.4"/>
          <line x1="-10" y1="12" x2="10" y2="-2" stroke="#FF8C42" strokeWidth="1.5" opacity="0.4"/>
          <circle cx="0" cy="6" r="12" fill="#FFB366" opacity="0.2"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -6 Q -18 -13, 0 -18 Q 18 -13, 16 -6 Q 14 10, 0 8 L -14 10 Q -16 3, -16 -6" 
              fill="#FF8C42" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "イワナガヒメ",
      fruitName: "ブドウ🍇",
      catchphrase: "時を超えた叡智💎永遠の美しさ系",
      x: 440, y: 130,
      color: "#E1BEE7",
      skinColor: "#9B59B6",
      fruitPattern: (
        <>
          <ellipse cx="-5" cy="0" rx="8" ry="10" fill="#BA68C8" opacity="0.4"/>
          <ellipse cx="-6" cy="-2" rx="4" ry="6" fill="#D7BDE2" opacity="0.5"/>
          <circle cx="-7" cy="-3" r="2" fill="white" opacity="0.6"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -7 Q -19 -15, 0 -20 Q 19 -15, 16 -7 L 12 22 L 0 10 L -12 22 Q -16 18, -16 -7" 
              fill="#6A1B9A" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "ヌナカワヒメ",
      fruitName: "ブルーベリー🫐",
      catchphrase: "流れに乗る🌊浄化ヒーリング系",
      x: 560, y: 130,
      color: "#B3E5FC",
      skinColor: "#5F7BC0",
      fruitPattern: (
        <>
          <circle cx="0" cy="-8" r="1.2" fill="#2C3E50" opacity="0.6"/>
          <ellipse cx="-4" cy="2" rx="6" ry="8" fill="#B8C9E8" opacity="0.4"/>
          <circle cx="-5" cy="1" r="3" fill="white" opacity="0.5"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -6 Q -18 -14, 0 -19 Q 18 -14, 16 -6 Q 14 0, 16 6 Q 10 16, 0 10 L -10 16 Q -14 12, -16 -6" 
              fill="#4A69BD" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    
    // 覚醒女神
    {
      name: "アマノウズメ",
      fruitName: "パイナップル🍍",
      catchphrase: "場の空気変える🎭エンタメ覚醒系",
      x: 140, y: 270,
      color: "#FFD700",
      skinColor: "#FFD93D",
      fruitPattern: (
        <>
          <path d="M -4 -6 L 4 -6" stroke="#E89C00" strokeWidth="1" opacity="0.5"/>
          <path d="M -4 0 L 4 0" stroke="#E89C00" strokeWidth="1" opacity="0.5"/>
          <path d="M -4 6 L 4 6" stroke="#E89C00" strokeWidth="1" opacity="0.5"/>
          <line x1="-5" y1="-8" x2="-5" y2="12" stroke="#E89C00" strokeWidth="1" opacity="0.5"/>
          <line x1="0" y1="-8" x2="0" y2="12" stroke="#E89C00" strokeWidth="1" opacity="0.5"/>
          <line x1="5" y1="-8" x2="5" y2="12" stroke="#E89C00" strokeWidth="1" opacity="0.5"/>
        </>
      ),
      hairStyle: (
        <>
          <circle cx="-14" cy="-5" r="8" fill="#FF69B4" opacity="0.95"/>
          <circle cx="14" cy="-5" r="8" fill="#FF69B4" opacity="0.95"/>
          <path d="M -10 -10 Q 0 -17, 10 -10 L -8 -5 Z" fill="#FF69B4" opacity="0.95"/>
        </>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "カグヤマビメ",
      fruitName: "リンゴ🍎",
      catchphrase: "カリスマ爆発🔥みんなを導く先導型",
      x: 260, y: 270,
      color: "#FF6B6B",
      skinColor: "#EC7063",
      fruitPattern: (
        <>
          <ellipse cx="-2" cy="-2" rx="2.5" ry="3" fill="#F1948A" opacity="0.6"/>
        </>
      ),
      hairStyle: (
        <path d="M -14 -6 Q -16 -13, 0 -18 Q 16 -13, 14 -6 L 12 0 L -12 0 Z" 
              fill="#D32F2F" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "ヤマノカミ",
      fruitName: "メロン🍈",
      catchphrase: "自然体で成長📈グングン伸びる系",
      x: 380, y: 270,
      color: "#8BC34A",
      skinColor: "#B8F5B0",
      fruitPattern: (
        <>
          <path d="M -4 -6 Q 0 -5, 4 -6" stroke="#7CB342" strokeWidth="0.8" fill="none" opacity="0.5"/>
          <path d="M -4 0 Q 0 1, 4 0" stroke="#7CB342" strokeWidth="0.8" fill="none" opacity="0.5"/>
          <path d="M -4 6 Q 0 7, 4 6" stroke="#7CB342" strokeWidth="0.8" fill="none" opacity="0.5"/>
          <line x1="-5" y1="-7" x2="-3" y2="10" stroke="#7CB342" strokeWidth="0.8" opacity="0.5"/>
          <line x1="2" y1="-7" x2="4" y2="10" stroke="#7CB342" strokeWidth="0.8" opacity="0.5"/>
        </>
      ),
      hairStyle: (
        <path d="M -14 -6 Q -16 -12, 0 -17 Q 16 -12, 14 -6 Q 10 6, 0 4 L -10 6 Q -12 0, -14 -6" 
              fill="#7CB342" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "セオリツヒメ",
      fruitName: "マスカット🍇",
      catchphrase: "すべてを浄化✨流れで勝つ系",
      x: 500, y: 270,
      color: "#4A90E2",
      skinColor: "#C5F7A0",
      fruitPattern: (
        <>
          <circle cx="-1" cy="1" r="1.2" fill="white" opacity="0.7"/>
          <circle cx="1" cy="5" r="1.2" fill="white" opacity="0.7"/>
        </>
      ),
      hairStyle: (
        <path d="M -15 -7 Q -18 -14, 0 -19 Q 18 -14, 15 -7 L 10 20 L 0 12 L -10 20 Q -14 16, -15 -7" 
              fill="#1976D2" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    {
      name: "オオゲツヒメ",
      fruitName: "栗🌰",
      catchphrase: "豊かさ引き寄せ🌾みんなで幸せ系",
      x: 80, y: 410,
      color: "#D4A574",
      skinColor: "#A0662F",
      fruitPattern: (
        <>
          <ellipse cx="0" cy="0" rx="4" ry="5" fill="#8D5524" opacity="0.6"/>
          <ellipse cx="-1" cy="-1" rx="1.5" ry="2" fill="#C89860" opacity="0.6"/>
        </>
      ),
      hairStyle: (
        <path d="M -15 -6 Q -17 -13, 0 -18 Q 17 -13, 15 -6 Q 14 6, 8 16 L 0 10 L -8 16 Q -14 6, -15 -6" 
              fill="#A1887F" opacity="0.95"/>
      ),
      accessories: (<></>),
      pose: (<></>)
    },
    
    // 神格女神
    {
      name: "イザナミ",
      fruitName: "プラム🍑",
      catchphrase: "ゼロから生み出す💫破壊と再生の女王",
      x: 230, y: 410,
      color: "#9575CD",
      skinColor: "#6A1B9A",
      fruitPattern: (
        <>
          <ellipse cx="-2" cy="-2" rx="3" ry="4" fill="#8E24AA" opacity="0.6"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -8 Q -20 -16, 0 -21 Q 20 -16, 16 -8 L 12 26 L 0 14 L -12 26 Q -16 20, -16 -8" 
              fill="#4A148C" opacity="0.95"/>
      ),
      accessories: (
        <circle cx="0" cy="-28" r="12" fill="#7E57C2" opacity="0.25"/>
      ),
      pose: (<></>)
    },
    {
      name: "カミムスヒ",
      fruitName: "レインボーグレープ🍇🌈",
      catchphrase: "調和でつなぐ🤝みんなをまとめる系",
      x: 380, y: 410,
      color: "url(#rainbowGradient)",
      skinColor: "url(#rainbowSkin)",
      fruitPattern: (
        <>
          <circle cx="-1" cy="1" r="1" fill="white" opacity="0.7"/>
          <circle cx="1" cy="5" r="1" fill="white" opacity="0.7"/>
        </>
      ),
      hairStyle: (
        <path d="M -16 -7 Q -19 -14, 0 -19 Q 19 -14, 16 -7 L 12 20 L 0 10 L -12 20 Q -16 16, -16 -7" 
              fill="url(#rainbowHair)" opacity="0.95"/>
      ),
      accessories: (
        <path d="M -22 -8 Q 0 -18, 22 -8" stroke="url(#rainbowStroke)" strokeWidth="2.5" fill="none" opacity="0.7"/>
      ),
      pose: (<></>)
    },
    {
      name: "アラハバキ",
      fruitName: "ドラゴンフルーツ🐉",
      catchphrase: "境界を超える🚀次元が違う系",
      x: 530, y: 410,
      color: "#B0BEC5",
      skinColor: "#F06292",
      fruitPattern: (
        <>
          <ellipse cx="0" cy="0" rx="4" ry="5" fill="#FFF9C4" opacity="0.5"/>
          <circle cx="-2" cy="-2" r="0.6" fill="#2C3E50"/>
          <circle cx="1" cy="-1" r="0.6" fill="#2C3E50"/>
          <circle cx="-1" cy="1" r="0.6" fill="#2C3E50"/>
          <circle cx="2" cy="2" r="0.6" fill="#2C3E50"/>
        </>
      ),
      hairStyle: (
        <path d="M -15 -7 Q -18 -15, 0 -20 Q 18 -15, 15 -7 L 10 18 L 0 10 L -10 18 Q -14 14, -15 -7" 
              fill="url(#metalGradient)" opacity="0.95"/>
      ),
      accessories: (
        <>
          <circle cx="0" cy="0" r="28" fill="none" stroke="#FFD700" strokeWidth="1.5" opacity="0.5"/>
          <circle cx="0" cy="0" r="34" fill="none" stroke="#E91E63" strokeWidth="1" opacity="0.4"/>
        </>
      ),
      pose: (<></>)
    }
];

function getGoddessVisual(name) {
  return GODDESS_VISUALS.find(g => g.name === name) || null;
}