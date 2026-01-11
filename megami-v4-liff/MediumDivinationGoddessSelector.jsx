// ============================================
// 中鑑定 - 女神選択画面
// ============================================

function MediumDivinationGoddessSelector() {
  const { setCurrentScreen } = useApp();
  const [selectedGoddess, setSelectedGoddess] = useState(null);
  const [theme, setTheme] = useState(null);
  
  useEffect(() => {
    const savedTheme = sessionStorage.getItem('mediumTheme');
    if (savedTheme) {
      setTheme(JSON.parse(savedTheme));
    } else {
      setCurrentScreen('medium-divination-theme');
    }
  }, []);
  
  const goddesses = [
    {
      name: 'アマノウズメ',
      element: '火',
      icon: '🎭',
      keywords: '転換・舞・共振',
      suitable_for: ['停滞を動かしたい', '新しいリズムが欲しい'],
      message: '私があなたに、新しいリズムをもたらします'
    },
    {
      name: 'セオリツヒメ',
      element: '水',
      icon: '💧',
      keywords: '清流・浄化・祓い',
      suitable_for: ['過去を手放したい', '流れを変えたい'],
      message: '私があなたの心を清め、新しい流れを作ります'
    },
    {
      name: 'ククリヒメ',
      element: '木',
      icon: '🌿',
      keywords: '結び・調停・つなぐ',
      suitable_for: ['関係を修復したい', 'すれ違いを解消したい'],
      message: '私があなたと相手の心を結びます'
    },
    {
      name: 'イワナガヒメ',
      element: '金',
      icon: '🗻',
      keywords: '持続・堅固・耐久',
      suitable_for: ['長く続けたい', '揺るがない基盤が欲しい'],
      message: '私があなたに、変わらない強さを授けます'
    },
    {
      name: 'ハニヤスヒメ',
      element: '土',
      icon: '🌾',
      keywords: '蓄積・受容・育てる',
      suitable_for: ['豊かさを育てたい', '安定した土台が欲しい'],
      message: '私があなたの器を満たし、育てます'
    },
    {
      name: 'コノハナサクヤヒメ',
      element: '火',
      icon: '🌸',
      keywords: '華やか・美・瞬発力',
      suitable_for: ['輝きたい', '魅力を引き出したい'],
      message: '私があなたの輝きを咲かせます'
    },
    {
      name: 'ヌナカワヒメ',
      element: '水',
      icon: '🌊',
      keywords: '循環・癒し・受容',
      suitable_for: ['癒されたい', '柔軟に対応したい'],
      message: '私があなたを癒し、流れを整えます'
    },
    {
      name: 'カグヤマビメ',
      element: '火',
      icon: '🔥',
      keywords: '聖火・継続・情熱',
      suitable_for: ['情熱を保ちたい', '消えない炎が欲しい'],
      message: '私があなたの情熱を灯し続けます'
    },
    {
      name: 'ヤマノカミ',
      element: '木',
      icon: '⛰️',
      keywords: '山・軸・動かない',
      suitable_for: ['軸が欲しい', 'ブレない自分でいたい'],
      message: '私があなたに、動かない軸を授けます'
    },
    {
      name: 'ミズハノメ',
      element: '土',
      icon: '🌱',
      keywords: '受容・境界・変換',
      suitable_for: ['境界を引きたい', '受け止め方を変えたい'],
      message: '私があなたに、健やかな境界を授けます'
    },
    {
      name: 'イザナミ',
      element: '原理',
      icon: '🛡️',
      keywords: '境界設計・秩序・守護',
      suitable_for: ['秩序を作りたい', 'ルールで守りたい'],
      message: '私があなたに、明確な判断基準を授けます'
    },
    {
      name: 'アラハバキ',
      element: '原理',
      icon: '⚙️',
      keywords: '場の設計・調停・運用',
      suitable_for: ['摩擦を減らしたい', 'スムーズな流れが欲しい'],
      message: '私があなたに、衝突しない配線を授けます'
    },
    {
      name: 'カミムスヒ',
      element: '統合',
      icon: '✨',
      keywords: '中心性・統合・均衡',
      suitable_for: ['全体を整えたい', '対立を超えたい'],
      message: '私があなたに、勝てる流れを作る力を授けます'
    }
  ];
  
  const handleSelectGoddess = (goddess) => {
    sessionStorage.setItem('mediumGoddess', JSON.stringify(goddess));
    setCurrentScreen('medium-divination-form');
  };
  
  if (!theme) {
    return <div>Loading...</div>;
  }
  
  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '16px' }}>
      <NavigationHeader
        title="中鑑定 - 女神選択"
        subtitle={`${theme.icon} ${theme.title}`}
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
            🌟 あなたをケアする女神を選んでください
          </h3>
          <p style={{
            fontSize: '14px',
            color: THEME.muted,
            lineHeight: '1.6',
            marginBottom: 0
          }}>
            選んだ女神が、あなたの悩みに寄り添い、女神の視点からメッセージを届けます。<br/>
            直感で選んでも、特性を見て選んでも構いません。
          </p>
        </div>
        
        {/* 女神カード */}
        {goddesses.map((goddess) => (
          <div
            key={goddess.name}
            onClick={() => handleSelectGoddess(goddess)}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '16px',
              boxShadow: THEME.shadow,
              cursor: 'pointer',
              transition: 'all 0.2s',
              border: selectedGoddess?.name === goddess.name ? `3px solid ${THEME.purple}` : '3px solid transparent'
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
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ fontSize: '32px', flexShrink: 0 }}>
                {goddess.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <h3 style={{
                    fontSize: '16px',
                    fontWeight: 'bold',
                    color: THEME.text,
                    margin: 0
                  }}>
                    {goddess.name}
                  </h3>
                  <span style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    background: goddess.element === '火' ? '#fee2e2' :
                               goddess.element === '水' ? '#dbeafe' :
                               goddess.element === '木' ? '#d1fae5' :
                               goddess.element === '金' ? '#fef3c7' :
                               goddess.element === '土' ? '#e7e5e4' : '#f3f4f6',
                    borderRadius: '8px',
                    color: goddess.element === '火' ? '#dc2626' :
                           goddess.element === '水' ? '#2563eb' :
                           goddess.element === '木' ? '#059669' :
                           goddess.element === '金' ? '#d97706' :
                           goddess.element === '土' ? '#78716c' : '#6b7280'
                  }}>
                    {goddess.element}
                  </span>
                </div>
                
                <p style={{
                  fontSize: '12px',
                  color: THEME.muted,
                  marginBottom: '8px'
                }}>
                  {goddess.keywords}
                </p>
                
                <p style={{
                  fontSize: '13px',
                  color: THEME.purple,
                  marginBottom: '8px',
                  fontStyle: 'italic'
                }}>
                  「{goddess.message}」
                </p>
                
                <div style={{
                  fontSize: '12px',
                  color: '#666',
                  lineHeight: '1.5'
                }}>
                  こんな方に：
                  {goddess.suitable_for.map((item, idx) => (
                    <span key={idx}>
                      {idx > 0 && '、'}
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
