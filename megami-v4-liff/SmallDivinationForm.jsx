// ============================================
// 小鑑定購入フォーム（女神視点鑑定）
// ============================================

function SmallDivinationScreen() {
  const { user, userData, setCurrentScreen, callGas, navigateBack, canGoBack } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [userMessage, setUserMessage] = useState('');
  
  // シェア割引計算
  const shareCount = Number.isFinite(userData?.shareCount) ? userData.shareCount : 0;
  const basePrice = 200;
  const maxDiscount = Math.floor(basePrice * 0.5); // 50% = ¥100
  const discount = Math.min(shareCount * 100, maxDiscount);
  const finalPrice = basePrice - discount;
  
  const handlePurchase = async () => {
    // 自由記載欄のチェック
    if (!userMessage.trim()) {
      alert('今悩んでいることや知りたいことを入力してください。');
      return;
    }
    
    // 無料鑑定未実施の場合、警告
    if (!userData.hasFreeDivination) {
      const confirmed = confirm(
        '無料鑑定をまだ受けていません。\n' +
        '無料鑑定を先に受けることをおすすめしますが、\n' +
        'このまま小鑑定を購入しますか？'
      );
      if (!confirmed) {
        return;
      }
    }
    
    setSubmitting(true);
    
    try {
      const result = await callGas('startPayment', {
        userId: user.userId,
        divinationType: 'small',
        userName: user.displayName,
        birthDate: userData.birthDate || '',
        userMessage: userMessage.trim()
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
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '16px' }}>
      {/* ナビゲーションヘッダー */}
      <NavigationHeader 
        title="小鑑定（¥200）"
        subtitle="あなたの女神からのメッセージ"
        showBack={canGoBack}
        showHome={true}
      />
      
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        {/* 説明カード */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: THEME.shadow
        }}>
          <h2 style={{
            fontSize: '20px',
            fontWeight: 'bold',
            marginBottom: '16px',
            color: THEME.text
          }}>
            あなたの女神が、今のあなたに必要な言葉を届けます
          </h2>
          
          <div style={{
            fontSize: '14px',
            color: THEME.muted,
            lineHeight: '1.6',
            marginBottom: '20px'
          }}>
            <p style={{ marginBottom: '12px' }}>
              小鑑定は、あなたの本質女神が<strong>直接語りかける</strong>特別な鑑定です。
            </p>
            <p style={{ marginBottom: '12px' }}>
              鑑定師ではなく、<strong>女神自身</strong>があなたに必要なメッセージを届けます。
            </p>
            <p>
              章立ても形式も決まっていません。女神が今のあなたに最も必要だと感じたことを、自由に語ります。
            </p>
          </div>
          
          {/* 特徴 */}
          <div style={{
            background: '#f8f9fa',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '16px'
          }}>
            <div style={{
              fontSize: '14px',
              fontWeight: 'bold',
              marginBottom: '8px',
              color: THEME.text
            }}>
              📝 小鑑定の特徴
            </div>
            <ul style={{
              fontSize: '13px',
              color: THEME.muted,
              paddingLeft: '20px',
              margin: 0
            }}>
              <li>文量: 2,000〜4,000文字</li>
              <li>視点: 女神からあなたへ（一人称「私」）</li>
              <li>内容: AIが自由に判断</li>
              <li>配信: LINE PUSH通知</li>
            </ul>
          </div>
          
          {/* 例 */}
          <div style={{
            background: '#e3f2fd',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '16px'
          }}>
            <div style={{
              fontSize: '13px',
              color: '#1976d2',
              fontStyle: 'italic',
              lineHeight: '1.6'
            }}>
              「私はセオリツヒメ。あなたの本質女神です。<br/>
              最近、疲れていませんか？<br/>
              流れに逆らって、無理に進もうとしていませんか？<br/>
              <br/>
              私は水の女神。流れることで、道を作ります。<br/>
              あなたも、そう。焦らなくていい。<br/>
              今は、静かに力を蓄える時です...」
            </div>
          </div>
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
            📝 今、悩んでいることや知りたいこと
            <span style={{ color: '#e53e3e', marginLeft: '4px' }}>*</span>
          </label>
          
          <textarea
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            placeholder="例：最近、仕事での人間関係に疲れています。どうしたら楽になれるでしょうか？"
            maxLength={500}
            style={{
              width: '100%',
              minHeight: '120px',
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
            {userMessage.length} / 500文字
          </div>
          
          <div style={{
            fontSize: '13px',
            color: THEME.muted,
            marginTop: '12px',
            lineHeight: '1.6'
          }}>
            💡 ヒント：<br/>
            ・具体的に書くほど、女神からの言葉が深くなります<br/>
            ・「なぜそう感じるのか」も書いてみてください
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
          ※鑑定結果はLINEで通知されます
        </div>
      </div>
    </div>
  );
}
