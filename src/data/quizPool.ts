import { DifficultyTier, QuizQuestion, StageMeta } from '../types';

/**
 * Question 2 (Exam Traps & Experimental Reasoning) for all 21 stages (12 Physics + 9 Chemistry).
 * Combined with StageMeta.quiz (Question 1: standard calculations), this forms a 42-question pool.
 */
export const STAGE_QUIZ_TRAP_POOL: Record<string, QuizQuestion> = {
  physics_1: {
    title: '入試ひっかけ・実験考察クイズ：斜方投射の最高点',
    question: '斜方投射した物体が「最高点」に達した瞬間、物体の「速度の大きさ」と「加速度の大きさ」の正しい組は？',
    choices: [
      'A: 速度は v₀cosθ（0ではない） ／ 加速度は鉛直下向きに g',
      'B: 速度は 0 ／ 加速度も 0',
      'C: 速度は 0 ／ 加速度は鉛直上向きに g',
    ],
    correctIndex: 0,
    correctExplanation: '最高点では鉛直速度 v_y = 0 だが水平速度 v₀cosθ が残り、重力加速度 g は常に鉛直下向きに働き続けます！',
    wrongExplanation: '最高点で 0 になるのは「鉛直方向の速度成分 v_y」だけ！水平成分 v₀cosθ と下向きの重力加速度 g は 0 になりません。',
    formulaHint: '最高点: v_x = v₀cosθ, v_y = 0, a_y = -g',
  },
  physics_2: {
    title: '入試ひっかけ・実験考察クイズ：剛体のつり合いと支点',
    question: '壁に立てかけたはしごのつり合いを考えるとき、力のモーメントの支点（回転軸）はどこに選ぶのが最も計算しやすい？',
    choices: [
      'A: 未知の力（垂直抗力や摩擦力など）が集中して作用する点',
      'B: 必ずはしごの重心（中央）に固定しなければならない',
      'C: 重力 mg の作用線上以外の空間上の点でないと成立しない',
    ],
    correctIndex: 0,
    correctExplanation: '静止している剛体はどの点を軸にしてもモーメントの和は 0！未知の力が多い点を軸に選べば腕の長さが 0 になり式が激減します。',
    wrongExplanation: '剛体がつり合っていれば「任意の点」を回転軸に選べます。未知力が通る点を軸にするとその力のモーメントが 0 になり超時短！',
    formulaHint: '任意の点のまわりの ΣM = 0',
  },
  physics_3: {
    title: '入試ひっかけ・実験考察クイズ：完全弾性衝突と質量等価',
    question: 'なめらかな水平面上で、静止している球Bに同じ質量の球Aが速さ v で正面衝突した。反発係数 e = 1（弾性衝突）のとき衝突後はどうなる？',
    choices: [
      'A: 球Aは静止し、球Bが速さ v で動き出す（速度交換）',
      'B: 球Aと球Bは一体となって速さ v/2 で動き出す',
      'C: 球Aは速さ v で跳ね返り、球Bは静止したまま',
    ],
    correctIndex: 0,
    correctExplanation: '同じ質量・e = 1 の正面衝突では速度がそっくり入れ替わり、Aは静止・Bが速さ v で飛び出します！',
    wrongExplanation: '一体となって v/2 になるのは完全非弾性衝突（e = 0）！e = 1 かつ m₁ = m₂ では運動量とエネルギー保存から速度交換が起きます。',
    formulaHint: 'm₁=m₂, e=1 ⇒ v₁\' = v₂, v₂\' = v₁',
  },
  physics_4: {
    title: '入試ひっかけ・実験考察クイズ：単振動の速度と加速度',
    question: '水平ばね振り子の単振動で、「速さが最大になる位置」と「加速度の大きさが最大になる位置」の正しい組み合わせは？',
    choices: [
      'A: 振動中心で速さ最大（加速度 0） ／ 両端で加速度最大（速さ 0）',
      'B: 両端で速さ最大 ／ 振動中心で加速度最大',
      'C: 振動中心で速さも加速度も両方最大',
    ],
    correctIndex: 0,
    correctExplanation: '振動中心（x=0）では復元力 kx = 0 なので加速度 0・速さ最大！両端（x=±A）では折り返し点で速さ 0・加速度最大です。',
    wrongExplanation: 'a = -ω²x より、変位 x = 0（振動中心）で加速度 0・速さ最大、端 x = ±A で速さ 0・加速度最大になります。',
    formulaHint: '中心: |v|=Aω(最大), a=0 ／ 端: v=0, |a|=Aω²(最大)',
  },
  physics_5: {
    title: '入試ひっかけ・実験考察クイズ：断熱自由膨張',
    question: '断熱容器の仕切りを外して理想気体を真空側へ「断熱自由膨張」させたとき、気体の温度 T と内部エネルギー U はどうなる？',
    choices: [
      'A: Q = 0 かつ W = 0 より ΔU = 0 なので、温度 T は変化しない',
      'B: 断熱膨張なので外部に仕事をして温度 T が必ず下がる',
      'C: 体積が増えた分だけ内部エネルギー U が 2 倍になる',
    ],
    correctIndex: 0,
    correctExplanation: '真空への膨張は押しのける相手がないため仕事 W = 0！断熱で Q = 0 なので ΔU = 0 ⇒ 理想気体の温度 T は変わりません！',
    wrongExplanation: 'ピストンを押す通常の断熱膨張（T低下）と違い、真空への「自由膨張」では W = 0, Q = 0 より ΔU = 0（温度不変）です！',
    formulaHint: '断熱自由膨張: Q=0, W=0 ⇒ ΔU=0 ⇒ ΔT=0',
  },
  physics_6: {
    title: '入試ひっかけ・実験考察クイズ：固定端反射と自由端反射',
    question: '波が「固定端」で反射するとき、入射波と反射波の位相関係として正しいものは？',
    choices: [
      'A: 位相が π ずれる（山が谷になって返る）',
      'B: 位相は変わらない（山が山のまま返る）',
      'C: 振動数が半分になって返る',
    ],
    correctIndex: 0,
    correctExplanation: '固定端では媒質が動けないため変位が常に 0 となるよう位相が π 反転（山→谷）して反射します！',
    wrongExplanation: '山が山のまま返るのは「自由端反射」！固定端反射では位相が π（半波長分）ずれて山と谷が反転します。',
    formulaHint: '固定端: 位相π反転 ／ 自由端: 位相変化なし',
  },
  physics_7: {
    title: '入試ひっかけ・実験考察クイズ：ヤングの実験を水中で行うと？',
    question: 'ヤングの実験装置全体を屈折率 n (> 1) の水中に沈めると、スクリーン上の明線間隔 Δx はどう変化する？',
    choices: [
      'A: 光の波長が λ/n に縮むため、明線間隔 Δx も 1/n 倍に狭くなる',
      'B: 振動数が n 倍になるため、明線間隔 Δx も n 倍に広がる',
      'C: スリット間隔 d が変わらないので、明線間隔 Δx は変化しない',
    ],
    correctIndex: 0,
    correctExplanation: '媒質中でも光の振動数 f は不変ですが、光速が c/n、波長が λ/n に縮むため、Δx = Lλ/d も 1/n 倍に狭くなります！',
    wrongExplanation: '屈折率 n の媒質中では波長が λ\' = λ/n に縮みます。明線間隔 Δx = Lλ\'/d も 1/n 倍に狭まるのが入試超頻出！',
    formulaHint: '水中: λ\' = λ/n ⇒ Δx\' = Δx / n',
  },
  physics_8: {
    title: '入試ひっかけ・実験考察クイズ：電池接続中 vs 切り離し後の極板間隔変更',
    question: '電池から切り離して充電済みのコンデンサーの極板間隔 d を 2 倍に広げたとき、「電気量 Q」と「静電エネルギー U」はどうなる？',
    choices: [
      'A: Q は一定のまま、静電エネルギー U は 2 倍になる（外力の仕事分）',
      'B: V が一定のまま、静電エネルギー U は 1/2 倍になる',
      'C: Q も U もまったく変化しない',
    ],
    correctIndex: 0,
    correctExplanation: '電池から切り離すと電荷 Q は逃げ場がなく一定！d が 2 倍で C が 1/2 になるため、U = Q²/(2C) は 2 倍（引き離す外力の仕事分）に増えます！',
    wrongExplanation: '「電池切り離し＝Q一定」「電池接続中＝V一定」の区別が命！Q一定でCが半分になると U = Q²/(2C) は 2 倍になります。',
    formulaHint: '孤立(Q一定): C→C/2 ⇒ U=Q²/(2C) は 2倍',
  },
  physics_9: {
    title: '入試ひっかけ・実験考察クイズ：電流計と電圧計の接続と内部抵抗',
    question: '回路の電流・電圧を正確に測るため、理想的な「電流計」と「電圧計」のつなぎ方・内部抵抗の正しい組は？',
    choices: [
      'A: 電流計は直列（内部抵抗は極小）／ 電圧計は並列（内部抵抗は極大）',
      'B: 電流計は並列（内部抵抗は極大）／ 電圧計は直列（内部抵抗は極小）',
      'C: どちらも直列につなぎ、内部抵抗は同じ値にする',
    ],
    correctIndex: 0,
    correctExplanation: '電流計は測る電流を妨げないよう直列・低抵抗、電圧計は分流しないよう並列・高抵抗にするのが実験の基本！',
    wrongExplanation: '電流計を並列につなぐと大電流が流れて破損します！電流計＝直列・小抵抗、電圧計＝並列・大抵抗と覚えよう。',
    formulaHint: '電流計: 直列(r≈0) ／ 電圧計: 並列(R≈∞)',
  },
  physics_10: {
    title: '入試ひっかけ・実験考察クイズ：ローレンツ力の仕事',
    question: '一様な磁場中で等速円運動している荷電粒子に対し、ローレンツ力が 1 周する間にする仕事 W はいくら？',
    choices: [
      'A: 0 J（常に速度と垂直なので仕事をしない）',
      'B: 2πr · qvB',
      'C: ½mv²',
    ],
    correctIndex: 0,
    correctExplanation: 'ローレンツ力は常に移動方向（速度ベクトル）と 90° 垂直に働くため、仕事は常に 0 J！粒子の速さは変わりません。',
    wrongExplanation: '力と変位が垂直（cos90° = 0）なので、ローレンツ力は一切仕事をせず、粒子の運動エネルギーは一定に保たれます！',
    formulaHint: 'F ⊥ v ⇒ W = F·v·cos90° = 0',
  },
  physics_11: {
    title: '入試ひっかけ・実験考察クイズ：コイルとコンデンサーの位相のずれ',
    question: '交流回路において、電流に対する電圧の位相の進み・遅れとして正しいものは？',
    choices: [
      'A: コイルは電圧が π/2 進み、コンデンサーは電圧が π/2 遅れる',
      'B: コイルは電圧が π/2 遅れ、コンデンサーは電圧が π/2 進む',
      'C: コイルもコンデンサーも抵抗と同じく同位相である',
    ],
    correctIndex: 0,
    correctExplanation: 'コイルは電流変化を妨げるため電圧が先行（+π/2）、コンデンサーは電荷が溜まってから電圧が上がるため遅れます（-π/2）！',
    wrongExplanation: 'コイル＝電圧が π/2 進み、コンデンサー＝電圧が π/2 遅れ！さらに平均消費電力はどちらも 0 W です。',
    formulaHint: 'L: Vが+π/2進み ／ C: Vが-π/2遅れ',
  },
  physics_12: {
    title: '入試ひっかけ・実験考察クイズ：阻止電圧と光の強さ',
    question: '光電効果の実験で、振動数 ν（> ν₀）を変えずに「光の強さ（明るさ）」だけを 2 倍にしたとき、阻止電圧 V₀ と飽和光電流 I はどうなる？',
    choices: [
      'A: 阻止電圧 V₀ は変わらず、飽和光電流 I が 2 倍になる',
      'B: 阻止電圧 V₀ が 2 倍になり、飽和光電流 I は変わらない',
      'C: 阻止電圧 V₀ も飽和光電流 I も両方 2 倍になる',
    ],
    correctIndex: 0,
    correctExplanation: '阻止電圧 eV₀ = hν − W は振動数 ν のみで決まるため不変！光の強さを 2 倍にすると光子数が 2 倍になり飽和光電流が 2 倍になります。',
    wrongExplanation: '「光の強さ＝光子数（電流に比例）」「振動数 ν＝光子1個のエネルギー（阻止電圧を決める）」を切り分けて考えよう！',
    formulaHint: 'eV₀ = hν - W（光量に無関係）',
  },
  chem_1: {
    title: '入試ひっかけ・実験考察クイズ：弱酸と強塩基の中和点と指示薬',
    question: '弱酸（酢酸 CH₃COOH）を強塩基（NaOH）で滴定するとき、中和点の液性と適切な指示薬の組は？',
    choices: [
      'A: 塩基性（pH > 7） ／ フェノールフタレイン（変色域 pH 8.0〜9.8）',
      'B: 酸性（pH < 7） ／ メチルオレンジ（変色域 pH 3.1〜4.4）',
      'C: 必ず中性（pH = 7） ／ どちらの指示薬でも正確に測れる',
    ],
    correctIndex: 0,
    correctExplanation: '生成する酢酸ナトリウム（CH₃COONa）が加水分解して塩基性を示すため、pHジャンプが塩基性側に寄るフェノールフタレインを使います！',
    wrongExplanation: '弱酸＋強塩基の塩は塩基性！メチルオレンジは酸性側（pH 3〜4）で変色してしまうため中和点を捉えられません。',
    formulaHint: '弱酸+強塩基 → 塩基性塩 ⇒ フェノールフタレイン',
  },
  chem_2: {
    title: '入試ひっかけ・実験考察クイズ：配位数と充填率の比較',
    question: '体心立方格子（BCC）と面心立方格子（FCC）の「配位数」の正しい組み合わせはどれ？',
    choices: [
      'A: BCC = 8 ／ FCC = 12（最密構造）',
      'B: BCC = 12 ／ FCC = 8',
      'C: BCC = 6 ／ FCC = 8',
    ],
    correctIndex: 0,
    correctExplanation: 'BCCは中心原子の周囲に8頂点（配位数8・充填率68%）、FCCは最密構造で配位数12（充填率74%）です！',
    wrongExplanation: '配位数は「最も近い隣り合う原子の数」。BCC＝8（充填率68%）、FCC＝12（充填率74%）をセットで暗記！',
    formulaHint: 'BCC: Z=2, 配位数8 ／ FCC: Z=4, 配位数12',
  },
  chem_3: {
    title: '入試ひっかけ・実験考察クイズ：結合エネルギーと ΔH の符号',
    question: '反応エンタルピー ΔH を「結合エネルギー」を用いて計算する際の正しい関係式はどれ？（新課程表記）',
    choices: [
      'A: ΔH = (反応物の結合エネルギーの和) − (生成物の結合エネルギーの和)',
      'B: ΔH = (生成物の結合エネルギーの和) − (反応物の結合エネルギーの和)',
      'C: ΔH = (反応物の結合エネルギーの和) + (生成物の結合エネルギーの和)',
    ],
    correctIndex: 0,
    correctExplanation: '結合を切るのにエネルギーを吸収（+）、新しい結合ができると放出（−）するため、ΔH = Σ(反応物の結合E) − Σ(生成物の結合E) となります！',
    wrongExplanation: '生成エンタルピーは「生成物 − 反応物」ですが、結合エネルギーと燃焼エンタルピーは「反応物 − 生成物」なので符号の取り違えに注意！',
    formulaHint: 'ΔH = Σ(反応物 結合E) - Σ(生成物 結合E)',
  },
  chem_4: {
    title: '入試ひっかけ・実験考察クイズ：ファラデーの電気分解と希ガス・電極',
    question: '希硫酸（H₂SO₄水溶液）を白金電極（Pt）で電気分解し、2.0 F（ファラデー）の電気量を流したとき、陰極と陽極で発生する気体の物質量比（陰極：陽極）は？',
    choices: [
      'A: H₂ 1.0 mol ： O₂ 0.50 mol（体積比 2 : 1）',
      'B: H₂ 2.0 mol ： O₂ 2.0 mol（体積比 1 : 1）',
      'C: O₂ 1.0 mol ： H₂ 0.50 mol（体積比 2 : 1）',
    ],
    correctIndex: 0,
    correctExplanation: '陰極は 2H⁺ + 2e⁻ → H₂（2Fで1mol）、陽極は 2H₂O → O₂ + 4H⁺ + 4e⁻（2Fで0.5mol）なので、H₂ : O₂ = 2 : 1 です！',
    wrongExplanation: 'H₂ 1mol には 2mol の e⁻、O₂ 1mol には 4mol の e⁻ が必要！同じ電気量なら H₂ は O₂ の 2 倍の体積が発生します。',
    formulaHint: '陰極(2e⁻→H₂) : 陽極(4e⁻→O₂) = 2 : 1',
  },
  chem_5: {
    title: '入試ひっかけ・実験考察クイズ：両性水酸化物と過剰アンモニア',
    question: '少量の NaOH 水で白色沈殿を生じ、過剰の NaOH 水には溶けるが「過剰のアンモニア水（NH₃水）には溶けない」金属イオンはどれ？',
    choices: [
      'A: Al³⁺（アルミニウムイオン）',
      'B: Zn²⁺（亜鉛イオン）',
      'C: Cu²⁺（銅(II)イオン）',
    ],
    correctIndex: 0,
    correctExplanation: 'Al(OH)₃ は両性なので過剰 NaOH には [Al(OH)₄]⁻ として溶けますが、NH₃ とは錯イオンを作らないため過剰 NH₃ には溶けません！',
    wrongExplanation: 'Zn²⁺ は過剰 NaOH にも過剰 NH₃ にも溶けます！Al³⁺ は「過剰 NaOH は溶けるが、過剰 NH₃ は溶けない」が超頻出ポイント！',
    formulaHint: 'Al³⁺: 過剰NaOH(○) / 過剰NH₃(×) , Zn²⁺: 両方(○)',
  },
  chem_6: {
    title: '入試ひっかけ・実験考察クイズ：塩素の製法と洗気びんの順番',
    question: 'MnO₂ と濃塩酸を加熱して Cl₂ を発生させたとき、不純物の HCl と H₂O を取り除く「洗気びんを通す正しい順番」は？',
    choices: [
      'A: ① 水（HClを吸収） → ② 濃硫酸（H₂Oを吸収）',
      'B: ① 濃硫酸（H₂Oを吸収） → ② 水（HClを吸収）',
      'C: ① ソーダ石灰 → ② 水酸化ナトリウム水溶液',
    ],
    correctIndex: 0,
    correctExplanation: '先に水で HCl を除いてから、最後に濃硫酸で水分を除きます！逆順にすると乾燥させた後にまた水蒸気を含んでしまいます。',
    wrongExplanation: '乾燥（濃硫酸）を先にして後で水を通すと、再び湿った気体になってしまいます！「①水でHCl除去 → ②濃硫酸で乾燥」が鉄則！',
    formulaHint: 'Cl₂精製: 水(HCl除去) → 濃H₂SO₄(乾燥) → 下方置換',
  },
  chem_7: {
    title: '入試ひっかけ・実験考察クイズ：ヨードホルム反応の盲点',
    question: '次のアルコールのうち、ヨードホルム反応（I₂ + NaOH 加熱で黄色沈殿 CHI₃）に陽性を示すものはどれ？',
    choices: [
      'A: エタノール（CH₃-CH₂-OH）',
      'B: メタノール（CH₃-OH）',
      'C: 1-プロパノール（CH₃-CH₂-CH₂-OH）',
    ],
    correctIndex: 0,
    correctExplanation: 'エタノールは CH₃-CH(OH)-H 構造をもつ唯一の第一級アルコールで、ヨードホルム反応に陽性を示します！',
    wrongExplanation: 'ヨードホルム反応は CH₃-CO-R または CH₃-CH(OH)-R 構造が必要！第一級アルコールではエタノール（R=H）だけが陽性です。',
    formulaHint: 'CH₃-CH(OH)-R（R=HでもOK ⇒ エタノール陽性）',
  },
  chem_8: {
    title: '入試ひっかけ・実験考察クイズ：フェノールの弱酸性と二酸化炭素',
    question: 'ナトリウムフェノキシド（C₆H₅ONa）の水溶液に二酸化炭素（CO₂）を吹き込むと何が起きる？',
    choices: [
      'A: 炭酸の方がフェノールより強い酸なので、フェノールが遊離して白濁する',
      'B: フェノールの方が炭酸より強い酸なので、反応は全く起きない',
      'C: ベンゼン環が分解して爆発的に CO ガスが発生する',
    ],
    correctIndex: 0,
    correctExplanation: '弱酸の遊離反応！酸の強さが「炭酸(H₂CO₃) > フェノール」なので、CO₂ と H₂O によりフェノール（水に難溶・白濁）が遊離します！',
    wrongExplanation: '酸の強さ「カルボン酸 > 炭酸 > フェノール」を思い出そう！強い酸(炭酸)が弱い酸(フェノール)を塩から追い出します。',
    formulaHint: 'C₆H₅ONa + H₂O + CO₂ → C₆H₅OH↓ + NaHCO₃',
  },
  chem_9: {
    title: '入試ひっかけ・実験考察クイズ：タンパク質の呈色反応',
    question: 'ペプチド結合（-CONH-）を 2 個以上もつポリペプチド（タンパク質）が、NaOH 水と CuSO₄ 水で赤紫色に呈色する反応はどれ？',
    choices: [
      'A: ビウレット反応',
      'B: キサントプロテイン反応',
      'C: ニンヒドリン反応',
    ],
    correctIndex: 0,
    correctExplanation: 'ビウレット反応はトリペプチド以上（ペプチド結合2個以上）の検出反応！キサントプロテインはベンゼン環、ニンヒドリンはアミノ基です。',
    wrongExplanation: 'ビウレット＝ペプチド結合2個以上（赤紫）、キサントプロテイン＝ベンゼン環（黄→橙）、ニンヒドリン＝α-アミノ酸（青紫）！',
    formulaHint: 'ビウレット: ペプチド結合2個以上（赤紫）',
  },
};

export function pickQuizForStage(
  meta: StageMeta,
  tier: DifficultyTier,
  stagePlayCount: number
): { quiz: QuizQuestion; poolIndex: 1 | 2 } | null {
  if (!meta.quiz) return null;
  const trapQuiz = STAGE_QUIZ_TRAP_POOL[meta.id];
  // Cycle cleanly between Q1 (standard calculation) and Q2 (exam trap / reasoning);
  // on harder difficulty tiers (kokkoritsu / med), favor Q2 first!
  const useTrap = trapQuiz
    ? tier === 'kyotsu'
      ? stagePlayCount % 2 === 1
      : stagePlayCount % 2 === 0
    : false;
  const base = useTrap && trapQuiz ? trapQuiz : meta.quiz;
  return {
    quiz: base,
    poolIndex: useTrap ? 2 : 1,
  };
}
