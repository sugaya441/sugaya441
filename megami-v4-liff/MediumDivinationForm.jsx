// ============================================
// 中鑑定 - 入力・決済フォーム
// ============================================

function MediumDivinationForm() {
  const { user, userData, setCurrentScreen, callGas } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [userMessage, setUserMessage] = useState('');
  const [theme, setTheme] = useState(null);
  const [goddess, setGoddess] = useState(null);
  
  useEffect(() => {
    const savedTheme = sessionStorage.getItem('mediumTheme');
    const savedGoddess = sessionStorage.getItem('mediumGoddess');
    
    if (savedTheme && savedGoddess) {
      setTheme(JSON.parse(savedTheme));
      setGoddess(JSON.parse(savedGoddess));
    } else {
      setCurrentScreen('medium-divination-theme');
    }
  }, []);
  
  // シェア割引計算
  const shareCount = Number.isFinite(userData?.shareCount) ? userData.shareCount : 0;
  const basePrice = 600;
  const maxDiscount = Math.floor(basePrice * 0.5); // 50% = ¥300
  const discount = Math.min(shareCount * 100, maxDiscount);
  const finalPrice = basePrice - discount;
  
  const handlePurchase = async () => {
    // 自由記載欄のチェック
    if (!userMessage.trim()) {
      alert('今悩んでいることや知りたいことを入力してください。');
      return;
    }
    
    setSubmitting(true);
    
    try {
      const result = await callGas('startPayment', {
        userId: user.userId,
        divinationType: 'medium',
        userName: user.displayName,
        birthDate: userData.birthDate || '',
        userMessage: userMessage.trim(),
        themeType: theme.id,
        selectedGoddess: goddess.name
      });
      
      if (result.sessionUrl) {
        // Stripe Checkoutページへ遷移
        liff.openWindow({
          url: result.sessionUrl,
          external: true
        });
      } else {
        throw new Error('Session URL not found');
      }
      
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました。もう一度お試しください。');
      setSubmitting(false);
    }
  };
  
  if (!theme || !goddess) {
    return <div>Loading...</div>;
  }
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '16px' }}>
      <NavigationHeader
        title="中鑑定（¥600）"
        subtitle="女神への相談内容を入力"
        showBack={true}
        showHome={true}
      />
      
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        {/* 選択内容確認 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: THEME.shadow
        }}>
          <h3 style={{
            fontSize: '16px',
            fontWeight: 'bold',
            marginBottom: '16px',
            color: THEME.text
          }}>
            📋 選択内容
          </h3>
          
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px',
              background: '#f8f9fa',
              borderRadius: '8px'
            }}>
              <span style={{ fontSize: '20px' }}>{theme.icon}</span>
              <div>
                <div style={{ fontSize: '12px', color: THEME.muted }}>テーマ</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{theme.title}</div>
              </div>
            </div>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px',
              background: '#f8f9fa',
              borderRadius: '8px'
            }}>
              <span style={{ fontSize: '20px' }}>{goddess.icon}</span>
              <div>
                <div style={{ fontSize: '12px', color: THEME.muted }}>女神</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{goddess.name}</div>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => setCurrentScreen('medium-divination-theme')}
            style={{
              marginTop: '12px',
              fontSize: '13px',
              color: THEME.purple,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            選び直す
          </button>
        </div>
        
        {/* 自由記載欄 */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: THEME.shadow
        }}>
          <label style={{
            display: 'block',
            fontSize: '16px',
            fontWeight: 'bold',
            marginBottom: '12px',
            color: THEME.text
          }}>
            📝 {goddess.name}に相談したいこと
            <span style={{ color: '#e53e3e', marginLeft: '4px' }}>*</span>
          </label>
          
          <p style={{
            fontSize: '14px',
            color: THEME.muted,
            marginBottom: '16px',
            lineHeight: '1.6'
          }}>
            {goddess.name}が、あなたの悩みに寄り添います。<br/>
            今感じていることを、できるだけ具体的に書いてください。
          </p>
          
          <textarea
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            placeholder={`例：
最近、職場で板挟みになることが多く、疲れています。どちらの意見も理解できるので調整役をしていますが、自分の意見が言えません。このままでいいのでしょうか？

テーマ（${theme.title}）は参考程度で構いません。
あなたの本当の悩みを教えてください。`}
            maxLength={1000}
            style={{
              width: '100%',
              minHeight: '180px',
              padding: '12px',
              fontSize: '14px',
              border: '2px solid #e2e8f0',
              borderRadius: '8px',
              resize: 'vertical',
              fontFamily: 'inherit',
              lineHeight: '1.6',
              outline: 'none'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = THEME.purple;
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#e2e8f0';
            }}
          />
          
          <div style={{
            fontSize: '12px',
            color: THEME.muted,
            marginTop: '8px',
            textAlign: 'right'
          }}>
            {userMessage.length} / 1,000文字
          </div>
          
          <div style={{
            fontSize: '13px',
            color: THEME.muted,
            marginTop: '12px',
            padding: '12px',
            background: '#f0f9ff',
            borderRadius: '8px',
            lineHeight: '1.6'
          }}>
            💡 <strong>ヒント：</strong><br/>
            ・「いつから」「どんなとき」「なぜそう感じるか」を書くと、女神からの言葉が深くなります<br/>
            ・テーマにとらわれず、本当に悩んでいることを書いてください
          </div>
        </div>
        
        {/* 価格カード */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: THEME.shadow,
          border: discount > 0 ? '2px solid #ff9800' : 'none'
        }}>
          {discount > 0 ? (
            <>
              <div style={{
                fontSize: '14px',
                color: '#ff9800',
                marginBottom: '12px',
                fontWeight: 'bold',
                textAlign: 'center'
              }}>
                🎉 シェア {shareCount} 回達成！
              </div>
              
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                marginBottom: '8px'
              }}>
                <span style={{
                  fontSize: '16px',
                  textDecoration: 'line-through',
                  color: '#999'
                }}>
                  ¥{basePrice}
                </span>
                <span style={{
                  fontSize: '32px',
                  fontWeight: 'bold',
                  color: '#e65100'
                }}>
                  ¥{finalPrice}
                </span>
              </div>
              
              <div style={{
                fontSize: '12px',
                color: '#666',
                textAlign: 'center'
              }}>
                ¥{discount}円 OFF
              </div>
            </>
          ) : (
            <div style={{
              fontSize: '32px',
              fontWeight: 'bold',
              color: THEME.green,
              textAlign: 'center'
            }}>
              ¥{finalPrice}
            </div>
          )}
        </div>
        
        {/* 購入ボタン */}
        <button
          onClick={handlePurchase}
          disabled={submitting}
          style={{
            width: '100%',
            padding: '16px',
            background: submitting ? '#ccc' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: submitting ? 'not-allowed' : 'pointer',
            boxShadow: THEME.shadow,
            marginBottom: '20px'
          }}
        >
          {submitting ? '処理中...' : '購入する'}
        </button>
        
        {/* 注意事項 */}
        <div style={{
          fontSize: '12px',
          color: THEME.muted,
          textAlign: 'center',
          lineHeight: '1.6'
        }}>
          ※決済完了後、鑑定結果が自動的に生成されます<br/>
          ※鑑定結果はLINEで通知されます<br/>
          ※文量目安：4,000〜7,000文字
        </div>
      </div>
    </div>
  );
}
