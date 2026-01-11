// ============================================
// 無料鑑定入力フォーム（ナビゲーション改善版）
// ============================================

function FreeDivinationScreen() {
  const { user, setCurrentScreen, callGas } = useApp();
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.userName || !formData.birthDate || !formData.birthTime || !formData.terrain) {
      alert('必須項目を入力してください');
      return;
    }

    setSubmitting(true);

    try {
      const userId = user?.userId;
      if (!userId) throw new Error('userId is missing');

      // 紹介パラメータ（紹介成立条件はGAS側で判定）
      const referrerUserId = sessionStorage.getItem('referrerUserId') || null;
      const refToken = sessionStorage.getItem('refToken') || null;

      // 友だち追加フラグ（取れない場合はnull）
      let friendAdded = null;
      try {
        if (typeof liff !== 'undefined' && liff.getFriendship) {
          const fr = await liff.getFriendship();
          if (fr && typeof fr.friendFlag === 'boolean') friendAdded = fr.friendFlag;
        }
      } catch (e) {}

      // GASに送信してフル算定実行（保存もGAS側で実施：Firestoreはサーバ専用）
      const result = await callGas('freeDivination', {
        ...formData,
        userId: userId,
        friendAdded: friendAdded,
        referrerUserId: referrerUserId,
        refToken: refToken,
        serviceType: 'free',  // 旧互換
        generatePdf: false,   // 旧互換
        saveToFirestore: true // 新仕様：サーバ専用正本に保存
      });

      // GASで確定した最上位女神名を優先（フロントの判定ゆらぎ防止）
      const goddessResult = determineGoddessFromCalc(
        result?.calcJson,
        result?.topGoddessName,
        result?.topLayer,
        result?.topLayerKey
      );

      // 結果画面へ遷移（goddessResultをlocalStorageに一時保存）
      localStorage.setItem('freeReadingResult', JSON.stringify(goddessResult));
      setCurrentScreen('free-result');

    } catch (error) {
      console.error('無料鑑定エラー:', error);
      alert('エラーが発生しました。もう一度お試しください。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="gradient-bg" style={{ minHeight: '100vh', padding: '20px' }}>
      <NavigationHeader 
        title="🎁 無料簡易占い"
        subtitle="あなたの女神を無料で鑑定します"
      />

      <div className="page-shell">
        <div className="container">
          <div className="page-title">✨ 女神占い 鑑定フォーム ✨</div>

          <form onSubmit={handleSubmit}>
            <FormGroup label="お名前 *">
              <input
                type="text"
                name="userName"
                value={formData.userName}
                onChange={handleChange}
                required
                autoComplete="off"
                placeholder="山田太郎"
              />
            </FormGroup>

            <FormGroup label="性別">
              <select name="gender" value={formData.gender} onChange={handleChange}>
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
              />
            </FormGroup>

            <FormGroup label="生まれた時刻 *">
              <input
                type="time"
                name="birthTime"
                value={formData.birthTime}
                onChange={handleChange}
                required
              />
            </FormGroup>

            <FormGroup label="生まれた場所">
              <input
                type="text"
                name="birthPlace"
                value={formData.birthPlace}
                onChange={handleChange}
                autoComplete="off"
                placeholder="東京都"
              />
            </FormGroup>

            <FormGroup label="地形 *">
              <select name="terrain" value={formData.terrain} onChange={handleChange} required>
                <option value="">選択してください</option>
                <option value="山">山</option>
                <option value="川・湖・海">川・湖・海</option>
                <option value="森">森</option>
                <option value="平野">平野</option>
              </select>
            </FormGroup>

            <FormGroup label="相談内容（任意）">
              <textarea
                name="userMessage"
                value={formData.userMessage}
                onChange={handleChange}
                placeholder="例：仕事について悩んでいます..."
              />
            </FormGroup>

            <button type="submit" className="btn-submit" disabled={submitting}>
              {submitting ? '鑑定中...' : '無料で鑑定する'}
            </button>

            {submitting && (
              <div className="inline-loading">鑑定中です…</div>
            )}
          </form>

          <div className="note-box">
            <div className="note-title">💡 無料鑑定について</div>
            <ul>
              <li>13柱の女神からあなたの本質女神を判定</li>
              <li>簡易メッセージをお届け</li>
              <li>もっと詳しく知りたい方は本格鑑定へ</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// フォームグループコンポーネント
// ============================================

function FormGroup({ label, children }) {
  return (
    <div className="form-group">
      <label>{label}</label>
      {children}
    </div>
  );
}

// ============================================
// 女神判定ロジック（修正版）
// ============================================

function determineGoddessFromCalc(calcJson, topGoddessName, topLayerKey, topGoddessCode) {
  // 1) 可能なら上位から渡された女神名/レイヤー/コードを使う（互換維持）
  const rawTopName = topGoddessName || '';
  const rawTopCode = topGoddessCode || '';

  // 括弧（全角/半角）を含む表記ゆれを吸収（例: 'イザナミ（創造・破壊の女神）' → 'イザナミ'）
  const normalizeKey = (s) => String(s || '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 2) フォールバック：calcJson から最上位レイヤーを推定して女神名/コードを取得
  const layers = (calcJson && calcJson.goddess_layers) ? calcJson.goddess_layers : null;
  const userOsKey = (layers && layers.user_os) ? String(layers.user_os) : '';

  // 優先レイヤー推定（正本：essence+awakening+godhood / など）
  let layerName = '';
  if (topLayerKey) {
    // 互換：従来の topLayerKey を尊重
    layerName = String(topLayerKey);
  } else if (userOsKey.includes('taikaku')) {
    layerName = 'taikaku';
  } else if (userOsKey.includes('godhood')) {
    layerName = 'divine';
  } else if (userOsKey.includes('awakening')) {
    layerName = 'awakening';
  } else {
    layerName = 'essence';
  }

  // layers から code/name を拾う（存在しない場合は空）
  const pickedLayer = (layers && layers[layerName]) ? layers[layerName] : null;
  const pickedNameRaw = rawTopName || (pickedLayer && pickedLayer.name) || '';
  const pickedCodeRaw = rawTopCode || (pickedLayer && pickedLayer.code) || '';

  const pickedName = normalizeKey(pickedNameRaw);

  // 3) 正本13柱（UI表示用のミニ辞書）
  const goddessData = {
    'ククリヒメ': {
      code: 'ESSENCE_木',
      name: 'ククリヒメ',
      fruitName: 'キウイ🥝',
      category: '本質女神（OS）',
      element: '木',
      catchphrase: 'アイデアの泉✨無限に湧き出る系女子',
      color: '#A8E6CF',
      description: '史上初の夫婦喧嘩を仲裁したアイデア溢れる女神！アイデアの中身？ヒ・ミ・ツ',
      shortMessage: 'あなたは無限のアイデアを持つククリヒメの特性を持っています。困難な状況でも創造的な解決策を見出す力があります。今は新しい発想を信じて、一歩踏み出す時です。'
    },
    'コノハナサクヤヒメ': {
      code: 'ESSENCE_火',
      name: 'コノハナサクヤヒメ',
      fruitName: 'イチゴ🍓',
      category: '本質女神（OS）',
      element: '火',
      catchphrase: '燃える情熱💖一瞬で世界変える系',
      color: '#FFB6C1',
      description: '桜のように美しく咲き誇る女神！燃えるような情熱と華やかさで、周りを明るく照らします。',
      shortMessage: 'あなたはコノハナサクヤヒメのように情熱的で魅力的な存在です。今は自分の魅力を信じて、思い切って行動する時。あなたの情熱が周りを巻き込みます。'
    },
    'ハニヤスヒメ': {
      code: 'ESSENCE_土',
      name: 'ハニヤスヒメ',
      fruitName: 'オレンジ🍊',
      category: '本質女神（OS）',
      element: '土',
      catchphrase: '全部見えてる👀包容力MAX安定系',
      color: '#D4A574',
      description: '土の力で物事を育て、整える女神。受け止める力と積み上げる力で、周囲を支えます。',
      shortMessage: 'あなたはハニヤスヒメのように、じっくりと物事を育てる力があります。焦らず積み上げるほど、確かな成果に。いまは土台作りに集中するときです。'
    },
    'イワナガヒメ': {
      code: 'ESSENCE_金',
      name: 'イワナガヒメ',
      fruitName: 'ブドウ🍇',
      category: '本質女神（OS）',
      element: '金',
      catchphrase: '時を超えた叡智💎永遠の美しさ系',
      color: '#C0C0C0',
      description: '岩のように揺るがない意志と、磨き上げる力の女神。精密さと鍛錬で、完成度を高めていきます。',
      shortMessage: 'あなたはイワナガヒメのように、物事を磨き上げる力があります。妥協せず整えるほど、信頼が積み上がるタイプ。いまは一点に集中して仕上げる時です。'
    },
    'ヌナカワヒメ': {
      code: 'ESSENCE_水',
      name: 'ヌナカワヒメ',
      fruitName: 'ブルーベリー🫐',
      category: '本質女神（OS）',
      element: '水',
      catchphrase: '流れに乗る🌊浄化ヒーリング系',
      color: '#87CEEB',
      description: '水のように柔らかく、深く、広くつながる女神。共感と直感で人を癒し、道を開きます。',
      shortMessage: 'あなたはヌナカワヒメのように、共感と直感で人を支える力があります。いまは「感じたこと」を大切に。流れに乗るほど、運が開けます。'
    },

    'ヤマノカミ': {
      code: 'AWAKENING_木',
      name: 'ヤマノカミ',
      fruitName: 'メロン🍈',
      category: '覚醒女神（スイッチ）',
      element: '木',
      catchphrase: '自然体で成長📈グングン伸びる系',
      color: '#98FB98',
      description: '山の力で成長を促す女神。限界を超えて伸びる、上昇のスイッチを入れます。',
      shortMessage: 'あなたの覚醒スイッチは「成長」。環境を変える、学ぶ、挑む。伸びる方向に一歩踏み出すほど、運が味方します。'
    },
    'カグヤマビメ': {
      code: 'AWAKENING_火',
      name: 'カグヤマビメ',
      fruitName: 'リンゴ🍎',
      category: '覚醒女神（スイッチ）',
      element: '火',
      catchphrase: 'カリスマ爆発🔥みんなを導く先導型',
      color: '#FF69B4',
      description: '火のひらめきで状況を一気に動かす女神。情熱と直感で、流れを変えます。',
      shortMessage: 'あなたの覚醒スイッチは「ひらめき」。迷ったら動く。火を点けるほど、周りが追いついてきます。'
    },
    'オオゲツヒメ': {
      code: 'AWAKENING_土',
      name: 'オオゲツヒメ',
      fruitName: '栗🌰',
      category: '覚醒女神（スイッチ）',
      element: '土',
      catchphrase: '豊かさ引き寄せ🌾みんなで幸せ系',
      color: '#DEB887',
      description: '育て、満たし、支える土の女神。人を助けることで、自分も整っていきます。',
      shortMessage: 'あなたの覚醒スイッチは「支える」。誰かの役に立つほど、自分の軸も安定します。'
    },
    'アマノウズメ': {
      code: 'AWAKENING_金',
      name: 'アマノウズメ',
      fruitName: 'パイナップル🍍',
      category: '覚醒女神（スイッチ）',
      element: '金',
      catchphrase: '場の空気変える🎭エンタメ覚醒系',
      color: '#FFD700',
      description: '金の「切り替え」で場を開く女神。笑いと突破で停滞をほどき、流れを作ります。',
      shortMessage: 'あなたの覚醒スイッチは「切り替え」。空気を変える一手を打つと、道が開けます。'
    },
    'セオリツヒメ': {
      code: 'AWAKENING_水',
      name: 'セオリツヒメ',
      fruitName: 'マスカット🍇',
      category: '覚醒女神（スイッチ）',
      element: '水',
      catchphrase: 'すべてを浄化✨流れで勝つ系',
      color: '#4169E1',
      description: '水の祓いで不要を流す女神。気配・違和感を感じ取って整えます。',
      shortMessage: 'あなたの覚醒スイッチは「浄化」。要らないものを手放すほど、軽くなり運が整います。'
    },

    'イザナミ': {
      code: 'GODHOOD_IZANAMI',
      name: 'イザナミ',
      fruitName: 'プラム🍑',
      category: '神格女神（人生テーマ）',
      element: '原理',
      catchphrase: 'ゼロから生み出す💫破壊と再生の女王',
      color: '#111827',
      description: 'あなたの魂は「創る」と「壊す」を同時に扱える設計。終わらせる力は、次を生むためにある。',
      shortMessage: 'あなたはイザナミの系譜。古い形を終わらせ、新しい秩序を立て直す役割があります。今は「終わらせる勇気」が次の扉になります。'
    },
    'アラハバキ': {
      code: 'GODHOOD_ARABAHAKI',
      name: 'アラハバキ',
      fruitName: 'ドラゴンフルーツ🐉',
      category: '神格女神（人生テーマ）',
      element: '原理',
      catchphrase: '境界を超える🚀次元が違う系',
      color: '#0F172A',
      description: 'あなたの魂は「境界の運用者」。入り口と出口を管理し、場と流れを守る。',
      shortMessage: 'あなたはアラハバキの系譜。人や情報の「入れ方・出し方」を整えるほど運が上がります。今は境界線を一本引いてください。'
    },

    'カミムスヒ': {
      code: 'TAIKAKU_KAMIMUSUBI',
      name: 'カミムスヒ',
      fruitName: 'レインボーグレープ🍇🌈',
      category: '太格女神（統合の到達点）',
      element: '統合',
      catchphrase: '調和でつなぐ🤝みんなをまとめる系',
      color: '#F59E0B',
      description: 'あなたの統合点は「結び直し」。壊れたものをつなぎ、再編して新しい形にする。',
      shortMessage: 'あなたの到達点はカミムスヒ。人・情報・価値を結び直すほど、人生が統合されていきます。'
    }
  };

  // code → goddess の索引（GAS側の code と正確に一致させる）
  const goddessByCode = {};
  Object.keys(goddessData).forEach((k) => {
    const g = goddessData[k];
    if (g && g.code) goddessByCode[String(g.code)] = g;
  });

  const pickedCode = String(pickedCodeRaw || '').trim();

  // 4) 照合優先順位：code一致 → 正規化したname一致 → 既定フォールバック
  const goddess =
    (pickedCode && goddessByCode[pickedCode]) ||
    goddessData[pickedName] ||
    goddessData['ククリヒメ'];

  return goddess;
}


// ============================================
// Firebase保存処理
// ============================================

async function saveFreeReading(data) {
  // Firestoreはサーバ専用（GAS→Firestore）へ移行済み。
  // フロントでは保存しない（互換用に関数のみ残置）。
  console.log('saveFreeReading: フロント保存は無効化（GAS側で保存）');
}