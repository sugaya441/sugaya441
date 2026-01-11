// ============================================
// サブスク加入画面（BASE決済統合、初月割引）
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
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '16px' }}>
      {/* ヘッダー */}
      <div style={{ 
        textAlign: 'center', 
        color: 'white', 
        marginBottom: '24px',
        paddingTop: '20px'
      }}>
        <h1 style={{ fontSize: '28px', marginBottom: '8px' }}>
          📅 小鑑定サブスク
        </h1>
        <p style={{ fontSize: '14px', opacity: 0.9 }}>
          週2回配信 + 月1回中鑑定
        </p>
      </div>
      
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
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
        
        {/* 戻るボタン */}
        <div style={{ textAlign: 'center' }}>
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
