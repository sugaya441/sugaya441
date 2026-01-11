// ============================================
// 本格鑑定入力フォーム（ナビゲーション改善版）
// ============================================

function MainDivinationScreen() {
  const { user, userData, setCurrentScreen, callGas, makeIdempotencyKey } = useApp();
  const [formData, setFormData] = useState({
    userName: '',
    gender: '',
    birthDate: '',
    birthTime: '',
    birthPlace: '',
    terrain: '',
    userMessage: ''
  });
  const [submitting, setSubmitting] = useState(false);
  
  // シンプル割引計算（1シェア = ¥100引き）
  // shareCount正本：GAS→Firestore（フロントは参照のみ）
  const shareCount = Number.isFinite(userData?.shareCount) ? userData.shareCount : 0;
  const discountAmount = shareCount * 100;
  const basePrice = 1500;
  const maxDiscount = Math.floor(basePrice * 0.5); // 50%
  const finalDiscount = Math.min(discountAmount, maxDiscount);
  const finalPrice = basePrice - finalDiscount;
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  // BASE商品URL設定（要更新）
  const BASE_PRODUCT_URLS = {
    0: 'https://megami-uranai.base.shop/items/MAIN_0', // シェア0回: ¥1,500
    1: 'https://megami-uranai.base.shop/items/MAIN_1', // シェア1回: ¥1,400
    2: 'https://megami-uranai.base.shop/items/MAIN_2', // シェア2回: ¥1,300
    3: 'https://megami-uranai.base.shop/items/MAIN_3', // シェア3回: ¥1,200
    4: 'https://megami-uranai.base.shop/items/MAIN_4', // シェア4回: ¥1,100
    5: 'https://megami-uranai.base.shop/items/MAIN_5', // シェア5回: ¥1,000
    6: 'https://megami-uranai.base.shop/items/MAIN_6', // シェア6回: ¥900
    7: 'https://megami-uranai.base.shop/items/MAIN_7', // シェア7回: ¥800
    max: 'https://megami-uranai.base.shop/items/MAIN_MAX' // シェア8回以上: ¥750
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.userName || !formData.birthDate || !formData.birthTime || !formData.terrain) {
      alert('必須項目を入力してください');
      return;
    }
    
    setSubmitting(true);
    
    try {
      // 1. 購入意図をGASに記録（Firestoreはサーバ専用）
      let intentId = null;
      try {
        const res = await callGas('createPurchaseIntent', {
          userId: user.userId,
          serviceType: 'main',
          shareCount,
          discount: finalDiscount,
          finalPrice,
          formData
        });
        intentId = res?.intentId || res?.id || res?.orderId || null;
      } catch (e) {
        // GAS側未対応でも決済導線は進める（intentIdは一時ID）
        intentId = makeIdempotencyKey('intent');
      }
      
      // 2. BASE商品URLを決定（シェア回数に応じて）
      let productKey;
      if (shareCount >= 8) {
        productKey = 'max';
      } else {
        productKey = shareCount;
      }
      
      const baseUrl = BASE_PRODUCT_URLS[productKey];
      const params = `?intent=${encodeURIComponent(intentId)}&uid=${encodeURIComponent(user.userId)}&shares=${encodeURIComponent(shareCount)}&price=${encodeURIComponent(finalPrice)}`;
      
      // 3. BASE決済ページへ遷移
      liff.openWindow({
        url: baseUrl + params,
        external: true
      });
      
      // 注意: 決済完了後、BASEからリダイレクトでLIFFに戻ってくる
      // Make.com経由でFirebase更新 → GAS処理開始
      
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました。もう一度お試しください。');
      setSubmitting(false);
    }
  };
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        <NavigationHeader 
          title="🌟 本格鑑定"
          subtitle="完全版PDF + AI解析"
        />
        
        {/* 価格表示 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          textAlign: 'center',
          border: finalDiscount > 0 ? '2px solid #ff9800' : 'none'
        }}>
          {finalDiscount > 0 ? (
            <>
              <div style={{ 
                fontSize: '14px', 
                color: '#ff9800', 
                marginBottom: '12px',
                fontWeight: 'bold'
              }}>
                🎉 シェア {shareCount} 回達成！ ¥{finalDiscount.toLocaleString()} 引き
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                gap: '12px', 
                marginBottom: '8px' 
              }}>
                <span style={{ 
                  fontSize: '18px', 
                  textDecoration: 'line-through', 
                  color: '#999' 
                }}>
                  ¥1,500
                </span>
                <span style={{ 
                  fontSize: '36px', 
                  fontWeight: 'bold', 
                  color: '#e65100' 
                }}>
                  ¥{finalPrice.toLocaleString()}
                </span>
              </div>
              <div style={{ 
                fontSize: '12px', 
                color: '#ff9800', 
                fontWeight: 'bold' 
              }}>
                {finalDiscount < maxDiscount && `あと${Math.ceil((maxDiscount - finalDiscount) / 100)}回シェアで最大割引！`}
                {finalDiscount >= maxDiscount && '最大割引達成！ありがとうございます！'}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '12px' }}>
                🎁 LINE友達限定価格
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                gap: '12px', 
                marginBottom: '8px' 
              }}>
                <span style={{ 
                  fontSize: '18px', 
                  textDecoration: 'line-through', 
                  color: '#999' 
                }}>
                  ¥10,000
                </span>
                <span style={{ 
                  fontSize: '36px', 
                  fontWeight: 'bold', 
                  color: '#e65100' 
                }}>
                  ¥1,500
                </span>
              </div>
              <div style={{ 
                fontSize: '12px', 
                color: '#ff9800', 
                fontWeight: 'bold' 
              }}>
                なんと 85%OFF！
              </div>
              <div style={{ 
                fontSize: '11px', 
                color: '#999', 
                marginTop: '8px' 
              }}>
                💡 シェアするとさらにお得！（1シェア = ¥100引き）
              </div>
            </>
          )}
        </div>
        
        {/* フォーム */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '28px 24px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)'
        }}>
          <form onSubmit={handleSubmit}>
            <FormGroup label="お名前 *">
              <input
                type="text"
                name="userName"
                value={formData.userName}
                onChange={handleChange}
                required
                placeholder="山田太郎"
                style={inputStyle}
              />
            </FormGroup>
            
            <FormGroup label="性別">
              <select name="gender" value={formData.gender} onChange={handleChange} style={inputStyle}>
                <option value="">選択してください</option>
                <option value="男性">男性</option>
                <option value="女性">女性</option>
                <option value="無回答">無回答</option>
              </select>
            </FormGroup>
            
            <FormGroup label="生年月日 *">
              <input
                type="date"
                name="birthDate"
                value={formData.birthDate}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </FormGroup>
            
            <FormGroup label="生まれた時刻 *">
              <input
                type="time"
                name="birthTime"
                value={formData.birthTime}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </FormGroup>
            
            <FormGroup label="生まれた場所">
              <input
                type="text"
                name="birthPlace"
                value={formData.birthPlace}
                onChange={handleChange}
                placeholder="東京都"
                style={inputStyle}
              />
            </FormGroup>
            
            <FormGroup label="地形 *">
              <select name="terrain" value={formData.terrain} onChange={handleChange} required style={inputStyle}>
                <option value="">選択してください</option>
                <option value="山">山</option>
                <option value="川・湖・海">川・湖・海</option>
                <option value="森">森</option>
                <option value="平野">平野</option>
              </select>
            </FormGroup>
            
            <FormGroup label="相談内容 *">
              <textarea
                name="userMessage"
                value={formData.userMessage}
                onChange={handleChange}
                placeholder="例：仕事について悩んでいます..."
                required
                rows="5"
                style={{...inputStyle, minHeight: '120px', resize: 'vertical'}}
              />
            </FormGroup>
            
            <button
              type="submit"
              disabled={submitting}
              style={{
                width: '100%',
                padding: '16px',
                background: submitting 
                  ? '#ccc' 
                  : '#06C755',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '18px',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
                marginTop: '8px'
              }}
            >
              {submitting ? '送信中...' : `BASE決済へ進む（¥${finalPrice.toLocaleString()}）`}
            </button>
          </form>
          
          <div style={{
            marginTop: '20px',
            padding: '16px',
            background: '#f8f9fa',
            borderRadius: '12px',
            fontSize: '12px',
            color: '#666',
            lineHeight: '1.7'
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '8px', color: '#333' }}>
              💡 本格鑑定の内容
            </div>
            <ul style={{ paddingLeft: '20px', margin: 0 }}>
              <li>13柱女神の完全分析</li>
              <li>五行バランス詳細</li>
              <li>脳波パターン解析</li>
              <li>人生イベント予測</li>
              <li>AI生成による9章構成レポート</li>
              <li>完全版PDFダウンロード</li>
            </ul>
            <div style={{ marginTop: '12px', fontSize: '11px', color: '#999' }}>
              ※ 鑑定完了後、LINEに通知が届きます<br/>
              ※ 処理には5-10分程度かかります
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// スタイル定義
const inputStyle = {
  width: '100%',
  padding: '14px',
  border: '2px solid #e0e0e0',
  borderRadius: '8px',
  fontSize: '16px',
  backgroundColor: '#fff'
};

// ============================================
// サブスク加入画面（ナビゲーション改善版）
// ============================================

function SubscriptionScreen() {
  const { user, userData, setCurrentScreen, callGas, makeIdempotencyKey } = useApp();
  const [submitting, setSubmitting] = useState(false);
  
  // シェア割引計算（初月のみ）
  // shareCount正本：GAS→Firestore（フロントは参照のみ）
  const shareCount = Number.isFinite(userData?.shareCount) ? userData.shareCount : 0;
  const basePrice = 2000;
  const maxDiscount = Math.floor(basePrice * 0.5); // 50% = ¥1,000
  const firstMonthDiscount = Math.min(shareCount * 100, maxDiscount);
  const firstMonthPrice = basePrice - firstMonthDiscount;
  const monthlyPrice = 2000; // 2ヶ月目以降固定
  
  // BASE商品URL設定（サブスク初月）
  const BASE_SUBSCRIPTION_URLS = {
    0: 'https://megami-uranai.base.shop/items/SUB_INIT_0', // シェア0回: ¥2,000
    3: 'https://megami-uranai.base.shop/items/SUB_INIT_3', // シェア3回: ¥1,700
    5: 'https://megami-uranai.base.shop/items/SUB_INIT_5', // シェア5回: ¥1,500
    7: 'https://megami-uranai.base.shop/items/SUB_INIT_7', // シェア7回: ¥1,300
    max: 'https://megami-uranai.base.shop/items/SUB_INIT_MAX' // シェア10回以上: ¥1,000
  };
  
  const handleSubscribe = async () => {
    setSubmitting(true);
    
    try {
      // 1. サブスク意図をGASに記録（Firestoreはサーバ専用）
      let intentId = null;
      try {
        const res = await callGas('createSubscriptionIntent', {
          userId: user.userId,
          shareCount,
          firstMonthDiscount,
          firstMonthPrice,
          monthlyPrice
        });
        intentId = res?.intentId || res?.id || res?.orderId || null;
      } catch (e) {
        // GAS側未対応でも決済導線は進める（intentIdは一時ID）
        intentId = makeIdempotencyKey('intent');
      }
      
      // 2. BASE商品URLを決定
      let productKey;
      if (shareCount >= 10) {
        productKey = 'max';
      } else if (shareCount >= 7) {
        productKey = 7;
      } else if (shareCount >= 5) {
        productKey = 5;
      } else if (shareCount >= 3) {
        productKey = 3;
      } else {
        productKey = 0;
      }
      
      const baseUrl = BASE_SUBSCRIPTION_URLS[productKey];
      const params = `?intent=${encodeURIComponent(intentId)}&uid=${encodeURIComponent(user.userId)}&shares=${encodeURIComponent(shareCount)}&price=${encodeURIComponent(firstMonthPrice)}`;
      
      // 3. BASE決済ページへ遷移
      liff.openWindow({
        url: baseUrl + params,
        external: true
      });
      
      // 決済完了後、Make.com経由で:
      // - Firebase: subscriptions作成
      // - BASE定期便に自動登録（¥2,000/月）
      // - GAS: 自動配信トリガー設定
      
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました。もう一度お試しください。');
      setSubmitting(false);
    }
  };
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        <NavigationHeader 
          title="📅 小鑑定サブスク"
          subtitle="週2回配信 + 月1回中鑑定"
        />
        
        {/* 価格表示 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          border: firstMonthDiscount > 0 ? '2px solid #ff9800' : 'none'
        }}>
          {firstMonthDiscount > 0 ? (
            <>
              <div style={{ 
                fontSize: '14px', 
                color: '#ff9800', 
                marginBottom: '16px',
                fontWeight: 'bold',
                textAlign: 'center'
              }}>
                🎉 シェア {shareCount} 回達成！
              </div>
              
              <div style={{
                background: '#fff3e0',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '16px'
              }}>
                <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
                  【初月のみ】シェア割引適用
                </div>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '12px',
                  marginBottom: '4px'
                }}>
                  <span style={{ 
                    fontSize: '16px', 
                    textDecoration: 'line-through', 
                    color: '#999' 
                  }}>
                    ¥2,000
                  </span>
                  <span style={{ 
                    fontSize: '32px', 
                    fontWeight: 'bold', 
                    color: '#e65100' 
                  }}>
                    ¥{firstMonthPrice.toLocaleString()}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#ff9800' }}>
                  {firstMonthDiscount < maxDiscount && 
                    `あと${Math.ceil((maxDiscount - firstMonthDiscount) / 100)}回シェアで最大割引！`}
                  {firstMonthDiscount >= maxDiscount && '最大割引達成！'}
                </div>
              </div>
              
              <div style={{
                background: '#f8f9fa',
                borderRadius: '12px',
                padding: '16px',
                borderLeft: '4px solid #06C755'
              }}>
                <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
                  【2ヶ月目以降】
                </div>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#333' }}>
                  ¥2,000/月（固定）
                </div>
              </div>
              
              <div style={{
                marginTop: '16px',
                padding: '12px',
                background: '#e3f2fd',
                borderRadius: '8px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '13px', color: '#1976d2', fontWeight: 'bold' }}>
                  初月 ¥{firstMonthDiscount.toLocaleString()} お得！
                </div>
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: '14px', color: '#666', marginBottom: '12px', textAlign: 'center' }}>
                月額プラン
              </div>
              <div style={{ 
                fontSize: '36px', 
                fontWeight: 'bold', 
                color: '#333',
                textAlign: 'center',
                marginBottom: '16px'
              }}>
                ¥2,000/月
              </div>
              <div style={{
                padding: '12px',
                background: '#f8f9fa',
                borderRadius: '8px',
                textAlign: 'center',
                fontSize: '12px',
                color: '#666'
              }}>
                💡 シェアすると初月割引！<br/>
                （1シェア = ¥100引き、最大¥1,000）
              </div>
            </>
          )}
        </div>
        
        {/* サービス内容 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '16px', color: '#333' }}>
            📦 サービス内容
          </h3>
          
          <div style={{ marginBottom: '16px' }}>
            <div style={{ 
              fontSize: '14px', 
              fontWeight: 'bold', 
              color: '#06C755',
              marginBottom: '8px'
            }}>
              🌟 週2回の自動配信
            </div>
            <div style={{ fontSize: '13px', color: '#666', lineHeight: '1.6', paddingLeft: '16px' }}>
              • 毎週月・木曜日にお届け<br/>
              • あなたが選んだテーマで鑑定<br/>
              • AI生成による詳細アドバイス
            </div>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <div style={{ 
              fontSize: '14px', 
              fontWeight: 'bold', 
              color: '#06C755',
              marginBottom: '8px'
            }}>
              💬 月1回の中鑑定
            </div>
            <div style={{ fontSize: '13px', color: '#666', lineHeight: '1.6', paddingLeft: '16px' }}>
              • 質問 → 回答 → 再質問 → 再回答<br/>
              • テーマごとの深掘り鑑定<br/>
              • 通常¥500が無料
            </div>
          </div>
          
          <div>
            <div style={{ 
              fontSize: '14px', 
              fontWeight: 'bold', 
              color: '#06C755',
              marginBottom: '8px'
            }}>
              📚 全履歴アクセス
            </div>
            <div style={{ fontSize: '13px', color: '#666', lineHeight: '1.6', paddingLeft: '16px' }}>
              • 過去の配信を全て閲覧可能<br/>
              • 本鑑定の結果も含む<br/>
              • いつでも振り返り可能
            </div>
          </div>
        </div>
        
        {/* 注意事項 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <h4 style={{ fontSize: '14px', marginBottom: '12px', color: '#333' }}>
            ⚠️ 重要事項
          </h4>
          <ul style={{ 
            fontSize: '12px', 
            color: '#666', 
            lineHeight: '1.8',
            paddingLeft: '20px',
            margin: 0
          }}>
            <li>本鑑定済みの方のみご利用いただけます</li>
            <li>シェア割引は初月のみ適用されます</li>
            <li>2ヶ月目以降は¥2,000/月（固定）</li>
            <li>いつでも解約可能（違約金なし）</li>
            <li>解約後も過去の配信は閲覧可能</li>
          </ul>
        </div>
        
        {/* 申し込みボタン */}
        <button
          onClick={handleSubscribe}
          disabled={submitting}
          style={{
            width: '100%',
            padding: '16px',
            background: submitting 
              ? '#ccc' 
              : '#06C755',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: submitting ? 'not-allowed' : 'pointer',
            marginBottom: '16px',
            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)'
          }}
        >
          {submitting ? '処理中...' : `BASE決済へ進む（初月 ¥${firstMonthPrice.toLocaleString()}）`}
        </button>
      </div>
    </div>
  );
}