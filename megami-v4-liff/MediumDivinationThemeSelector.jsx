// ============================================
// 中鑑定 - テーマ選択画面
// ============================================

function MediumDivinationThemeSelector() {
  const { setCurrentScreen } = useApp();
  const [selectedTheme, setSelectedTheme] = useState(null);
  
  const themes = [
    {
      id: 'love',
      title: '恋愛・パートナーシップ',
      icon: '💕',
      description: '恋愛関係、パートナーとの絆、出会いのタイミング',
      keywords: ['恋愛傾向', 'パートナーシップ', '出会い', '関係性']
    },
    {
      id: 'career',
      title: '仕事・キャリア',
      icon: '💼',
      description: '天職診断、転職のタイミング、キャリアの方向性',
      keywords: ['仕事の強み', 'キャリア', '転職', '職場環境']
    },
    {
      id: 'relationship',
      title: '人間関係',
      icon: '👥',
      description: 'コミュニケーション、人間関係の悩み、境界線',
      keywords: ['コミュニケーション', '人間関係', '境界線', '苦手な人']
    },
    {
      id: 'money',
      title: '金運・財運',
      icon: '💰',
      description: 'お金の使い方、収入アップ、豊かさとの関係',
      keywords: ['金運', '収入', '豊かさ', '財運']
    },
    {
      id: 'health',
      title: '健康・ライフバランス',
      icon: '🌿',
      description: '心身の健康、ストレス対処、ライフスタイル',
      keywords: ['健康', 'ストレス', 'ライフバランス', '心身']
    },
    {
      id: 'mission',
      title: '自己実現・使命',
      icon: '✨',
      description: '人生の使命、魂の目的、才能の開花',
      keywords: ['使命', '自己実現', '才能', 'ビジョン']
    }
  ];
  
  const handleSelectTheme = (theme) => {
    sessionStorage.setItem('mediumTheme', JSON.stringify(theme));
    setCurrentScreen('medium-divination-goddess');
  };
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '16px' }}>
      <NavigationHeader
        title="中鑑定 - テーマ選択"
        subtitle="ケアのコンパスを選んでください"
        showBack={true}
        showHome={true}
      />
      
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        {/* 説明カード */}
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
            marginBottom: '12px',
            color: THEME.text
          }}>
            📍 テーマは「ケアのためのコンパス」
          </h3>
          <p style={{
            fontSize: '14px',
            color: THEME.muted,
            lineHeight: '1.6',
            marginBottom: 0
          }}>
            テーマは大まかな方向性を示すものです。<br/>
            次の画面で、あなたの具体的な悩みや知りたいことを自由に書いてください。
          </p>
        </div>
        
        {/* テーマカード */}
        {themes.map((theme) => (
          <div
            key={theme.id}
            onClick={() => handleSelectTheme(theme)}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '16px',
              boxShadow: THEME.shadow,
              cursor: 'pointer',
              transition: 'all 0.2s',
              border: selectedTheme?.id === theme.id ? `3px solid ${THEME.purple}` : '3px solid transparent'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = THEME.shadow;
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <div style={{ fontSize: '40px', flexShrink: 0 }}>
                {theme.icon}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{
                  fontSize: '18px',
                  fontWeight: 'bold',
                  marginBottom: '8px',
                  color: THEME.text
                }}>
                  {theme.title}
                </h3>
                <p style={{
                  fontSize: '13px',
                  color: THEME.muted,
                  marginBottom: '12px',
                  lineHeight: '1.5'
                }}>
                  {theme.description}
                </p>
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px'
                }}>
                  {theme.keywords.map((keyword, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '11px',
                        padding: '4px 8px',
                        background: '#f1f5f9',
                        borderRadius: '12px',
                        color: '#64748b'
                      }}
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ fontSize: '20px', color: THEME.muted }}>
                →
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
