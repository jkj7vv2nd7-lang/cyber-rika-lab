import { SubjectId } from '../types';

export interface CodexEntry {
  stageId: string;
  code: string;
  subject: SubjectId;
  area: string;
  title: string;
  keyFormula: string;
  subFormula: string;
  examTraps: string[];
  svgDiagram: string;
}

export const CODEX_ENTRIES: CodexEntry[] = [
  // ===== PHYSICS 1–12 =====
  {
    stageId: 'physics_1',
    code: 'LAW-P01',
    subject: 'physics',
    area: '力学',
    title: '斜方投射と放物運動',
    keyFormula: 'x = (v₀ cosθ)t  ／  y = (v₀ sinθ)t - ½gt²',
    subFormula: '最高点到達時間 t₁ = (v₀ sinθ)/g ，水平到達距離 R = (v₀² sin2θ)/g',
    examTraps: [
      '水平方向は「等速直線運動」、鉛直方向は「鉛直投げ上げ」と独立に分解する。',
      '最高点でも速度は 0 ではない！鉛直成分 vy = 0 だが水平成分 vx = v₀ cosθ が残る。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <line x1="16" y1="80" x2="206" y2="80" stroke="#1e293b" stroke-width="2"/>
      <rect x="98" y="42" width="14" height="38" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/>
      <path d="M 24 78 Q 106 4 186 48" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="5 3"/>
      <circle cx="186" cy="48" r="9" fill="#fff7ed" stroke="#ea580c" stroke-width="2"/>
      <circle cx="186" cy="48" r="3" fill="#ea580c"/>
      <line x1="24" y1="78" x2="54" y2="54" stroke="#dc2626" stroke-width="2"/>
      <text x="56" y="54" font-size="10" font-weight="700" fill="#dc2626">v₀</text>
      <text x="42" y="75" font-size="10" font-weight="700" fill="#1d4ed8">θ</text>
      <text x="96" y="37" font-size="9" font-weight="700" fill="#475569">壁</text>
    </svg>`,
  },
  {
    stageId: 'physics_2',
    code: 'LAW-P02',
    subject: 'physics',
    area: '力学',
    title: '剛体のつり合い・モーメント',
    keyFormula: 'M = F × L（力 × 腕の長さ） ／ ΣM = 0',
    subFormula: '並進のつり合い ΣFx = 0, ΣFy = 0 と回転のつり合い ΣM = 0 を併用',
    examTraps: [
      '「腕の長さ L」は支点から力の作用線へ下ろした垂線の距離（斜めなら L sinθ）。',
      'モーメントの支点は「未知の力（垂直抗力や摩擦力）が働く点」に選ぶと式が激減する！',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <polygon points="110,56 96,82 124,82" fill="#cbd5e1" stroke="#1e293b" stroke-width="2"/>
      <line x1="28" y1="54" x2="192" y2="54" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>
      <rect x="40" y="34" width="24" height="18" rx="3" fill="#2563eb"/>
      <rect x="158" y="38" width="20" height="14" rx="3" fill="#0d9488"/>
      <text x="52" y="28" font-size="10" font-weight="700" text-anchor="middle" fill="#1d4ed8">F₁</text>
      <text x="168" y="32" font-size="10" font-weight="700" text-anchor="middle" fill="#0f766e">F₂</text>
      <text x="76" y="70" font-size="10" font-weight="700" fill="#334155">L₁</text>
      <text x="142" y="70" font-size="10" font-weight="700" fill="#334155">L₂</text>
    </svg>`,
  },
  {
    stageId: 'physics_3',
    code: 'LAW-P03',
    subject: 'physics',
    area: '力学',
    title: '運動量保存則と反発係数',
    keyFormula: "m₁v₁ + m₂v₂ = m₁v₁' + m₂v₂'",
    subFormula: "e = -(v₁' - v₂') / (v₁ - v₂)（完全弾性衝突 e=1，完全非弾性 e=0）",
    examTraps: [
      '速度の向きを必ず「正の向き」を決めて符号付きで代入する（逆向きはマイナス）。',
      'e < 1 の非弾性衝突では運動量は保存されるが、運動エネルギーは必ず減少する！',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <line x1="16" y1="74" x2="204" y2="74" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="62" cy="54" r="18" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
      <text x="62" y="58" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">m₁</text>
      <line x1="84" y1="54" x2="112" y2="54" stroke="#ea580c" stroke-width="2.5"/>
      <polygon points="116,54 108,49 108,59" fill="#ea580c"/>
      <circle cx="150" cy="58" r="14" fill="#0d9488" stroke="#0f172a" stroke-width="2"/>
      <text x="150" y="62" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">m₂</text>
      <text x="110" y="24" font-size="11" font-weight="700" text-anchor="middle" fill="#1e293b">衝突前後で Σmv 一定</text>
    </svg>`,
  },
  {
    stageId: 'physics_4',
    code: 'LAW-P04',
    subject: 'physics',
    area: '力学',
    title: '円運動・万有引力・単振動',
    keyFormula: 'm(v²/r) = G(Mm/r²)  ／  T = 2π√(m/k)',
    subFormula: '第一宇宙速度 v₁ = √(GM/R) ，単振動の復元力 F = -kx',
    examTraps: [
      '単振動の周期 T = 2π√(m/k) は「振幅 A」にも「重力加速度 g」にもよらない！',
      '鉛直ばね振り子でも、つり合い位置を原点にとれば周期は水平ばねと全く同じ。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <circle cx="62" cy="48" r="32" fill="none" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="4 3"/>
      <circle cx="62" cy="48" r="11" fill="#ea580c"/>
      <circle cx="94" cy="48" r="5" fill="#2563eb"/>
      <path d="M 128 48 L 138 38 L 146 58 L 154 38 L 162 58 L 170 48" fill="none" stroke="#334155" stroke-width="2"/>
      <rect x="170" y="38" width="24" height="20" rx="4" fill="#0d9488"/>
      <text x="182" y="52" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">m</text>
      <text x="160" y="80" font-size="10" font-weight="700" text-anchor="middle" fill="#1e293b">T=2π√(m/k)</text>
    </svg>`,
  },
  {
    stageId: 'physics_5',
    code: 'LAW-P05',
    subject: 'physics',
    area: '熱',
    title: '気体の状態変化と熱効率',
    keyFormula: 'Q = ΔU + W_out  ／  PV = nRT',
    subFormula: '単原子分子理想気体：ΔU = (3/2)nRΔT ，熱効率 e = W_net / Q_in',
    examTraps: [
      '熱効率の分母 Q_in は「吸熱した過程だけの和」！（放熱を引いた正味の熱ではない）',
      'P-Vグラフの時計回り1サイクルでは ΔU = 0、囲まれた面積が正味の仕事 W_net になる。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <line x1="34" y1="14" x2="34" y2="78" stroke="#1e293b" stroke-width="2"/>
      <line x1="34" y1="78" x2="196" y2="78" stroke="#1e293b" stroke-width="2"/>
      <rect x="64" y="26" width="96" height="36" fill="rgba(37,99,235,0.16)" stroke="#2563eb" stroke-width="2.2"/>
      <text x="112" y="48" font-size="11" font-weight="700" text-anchor="middle" fill="#1d4ed8">W = 面積</text>
      <text x="20" y="22" font-size="11" font-weight="700" fill="#1e293b">P</text>
      <text x="194" y="90" font-size="11" font-weight="700" fill="#1e293b">V</text>
    </svg>`,
  },
  {
    stageId: 'physics_6',
    code: 'LAW-P06',
    subject: 'physics',
    area: '波動',
    title: '波の干渉とドップラー効果',
    keyFormula: '|r₁ - r₂| = mλ（同位相・強め合い）',
    subFormula: "ドップラー効果：f' = {(V - v_o) / (V - v_s)} f",
    examTraps: [
      '2波源が「逆位相」のときは条件が反転し、|r₁ - r₂| = (m + 1/2)λ が強め合い（腹）になる！',
      'ドップラー効果の正の向きは必ず「音源 S → 観測者 O」の向きにとる。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <circle cx="62" cy="30" r="4" fill="#2563eb"/>
      <circle cx="62" cy="66" r="4" fill="#2563eb"/>
      <circle cx="62" cy="30" r="18" fill="none" stroke="#93c5fd" stroke-width="1.5"/>
      <circle cx="62" cy="30" r="34" fill="none" stroke="#93c5fd" stroke-width="1.5"/>
      <circle cx="62" cy="66" r="18" fill="none" stroke="#93c5fd" stroke-width="1.5"/>
      <circle cx="62" cy="66" r="34" fill="none" stroke="#93c5fd" stroke-width="1.5"/>
      <circle cx="164" cy="48" r="6" fill="#ea580c"/>
      <line x1="62" y1="30" x2="164" y2="48" stroke="#334155" stroke-width="1.2" stroke-dasharray="3 2"/>
      <line x1="62" y1="66" x2="164" y2="48" stroke="#334155" stroke-width="1.2" stroke-dasharray="3 2"/>
      <text x="44" y="34" font-size="10" font-weight="700" fill="#1d4ed8">S₁</text>
      <text x="44" y="70" font-size="10" font-weight="700" fill="#1d4ed8">S₂</text>
      <text x="176" y="52" font-size="10" font-weight="700" fill="#c2410c">腹</text>
    </svg>`,
  },
  {
    stageId: 'physics_7',
    code: 'LAW-P07',
    subject: 'physics',
    area: '波動',
    title: '光波：レンズとヤングの干渉実験',
    keyFormula: '1/a + 1/b = 1/f  ／  d sinθ = mλ',
    subFormula: '明線間隔 Δx = Lλ / d ，倍率 m = |b / a|',
    examTraps: [
      'レンズの公式では虚像のとき b < 0、凹レンズでは焦点距離 f < 0 と符号に注意！',
      'ヤングの実験でスリット前に屈折率 n・厚さ t の薄膜を置くと、光路長が (n - 1)t 伸びて縞がずれる。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <line x1="64" y1="12" x2="64" y2="38" stroke="#1e293b" stroke-width="3"/>
      <line x1="64" y1="45" x2="64" y2="51" stroke="#1e293b" stroke-width="3"/>
      <line x1="64" y1="58" x2="64" y2="84" stroke="#1e293b" stroke-width="3"/>
      <line x1="186" y1="12" x2="186" y2="84" stroke="#334155" stroke-width="2.5"/>
      <line x1="64" y1="41" x2="186" y2="30" stroke="#2563eb" stroke-width="1.6"/>
      <line x1="64" y1="55" x2="186" y2="30" stroke="#2563eb" stroke-width="1.6"/>
      <circle cx="186" cy="30" r="4" fill="#ea580c"/>
      <circle cx="186" cy="48" r="4" fill="#ea580c"/>
      <circle cx="186" cy="66" r="4" fill="#ea580c"/>
      <text x="52" y="51" font-size="10" font-weight="700" fill="#1e293b">d</text>
      <text x="124" y="84" font-size="10" font-weight="700" fill="#475569">L</text>
    </svg>`,
  },
  {
    stageId: 'physics_8',
    code: 'LAW-P08',
    subject: 'physics',
    area: '電磁気',
    title: 'コンデンサー回路パズル',
    keyFormula: 'Q = CV  ／  C = εr ε₀ (S/d)  ／  U = ½CV²',
    subFormula: '並列：C = C₁ + C₂ ，直列：1/C = 1/C₁ + 1/C₂',
    examTraps: [
      '「電池をつないだまま」誘電体挿入 → V 一定（Q が εr 倍）、「電池を外して」挿入 → Q 一定（V が 1/εr 倍）！',
      '合成容量の直列・並列の式は、抵抗の合成式とちょうど逆になるので混同厳禁。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <rect x="34" y="20" width="152" height="56" fill="none" stroke="#1e293b" stroke-width="2"/>
      <rect x="92" y="13" width="36" height="14" fill="#f8fbff"/>
      <line x1="102" y1="10" x2="102" y2="30" stroke="#2563eb" stroke-width="3.5"/>
      <line x1="118" y1="10" x2="118" y2="30" stroke="#2563eb" stroke-width="3.5"/>
      <rect x="105" y="12" width="10" height="16" fill="#fde047" stroke="#d97706" stroke-width="1"/>
      <text x="110" y="54" font-size="11" font-weight="700" text-anchor="middle" fill="#1d4ed8">C = εr C₀</text>
    </svg>`,
  },
  {
    stageId: 'physics_9',
    code: 'LAW-P09',
    subject: 'physics',
    area: '電磁気',
    title: '直流回路とキルヒホッフの法則',
    keyFormula: 'R₁ Rx = R₂ R₃（ホイートストンブリッジ平衡）',
    subFormula: '第1法則：ΣI_in = ΣI_out ，第2法則：ΣE = ΣRI',
    examTraps: [
      'ブリッジ平衡（検流計 G = 0）のときは中央の抵抗に電流が流れないので、外して合成抵抗を計算できる！',
      '非線形抵抗（電球など）は I-V 特性曲線と「負荷直線 V = E - rI」の交点で動作点を求める。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <polygon points="110,12 168,48 110,84 52,48" fill="none" stroke="#2563eb" stroke-width="2.2"/>
      <line x1="52" y1="48" x2="168" y2="48" stroke="#ea580c" stroke-width="2"/>
      <circle cx="110" cy="48" r="11" fill="#0f172a" stroke="#22c55e" stroke-width="2"/>
      <text x="110" y="52" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">G</text>
      <text x="72" y="28" font-size="10" font-weight="700" fill="#1e293b">R₁</text>
      <text x="148" y="28" font-size="10" font-weight="700" fill="#1e293b">R₃</text>
      <text x="72" y="76" font-size="10" font-weight="700" fill="#1e293b">R₂</text>
      <text x="148" y="76" font-size="10" font-weight="700" fill="#1d4ed8">Rx</text>
    </svg>`,
  },
  {
    stageId: 'physics_10',
    code: 'LAW-P10',
    subject: 'physics',
    area: '電磁気',
    title: 'ローレンツ力と電磁誘導',
    keyFormula: 'F = qvB  ／  V = -N (ΔΦ / Δt)',
    subFormula: '一様磁場中の円運動半径 r = mv / (qB) ，導体棒の起電力 V = vBl',
    examTraps: [
      'ローレンツ力は常に速度と垂直なので「仕事をしない」（速さ v は変化しない）！',
      '負電荷（電子など）の電流の向きは「運動方向と逆向き」にしてフレミングの左手を適用する。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <circle cx="58" cy="48" r="24" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="58" cy="24" r="5" fill="#ea580c"/>
      <text x="58" y="52" font-size="10" font-weight="700" text-anchor="middle" fill="#1d4ed8">⊗ B</text>
      <rect x="136" y="26" width="54" height="44" rx="6" fill="none" stroke="#0d9488" stroke-width="2.5"/>
      <line x1="120" y1="48" x2="154" y2="48" stroke="#dc2626" stroke-width="3"/>
      <text x="163" y="52" font-size="10" font-weight="700" text-anchor="middle" fill="#0f766e">ΔΦ/Δt</text>
    </svg>`,
  },
  {
    stageId: 'physics_11',
    code: 'LAW-P11',
    subject: 'physics',
    area: '電磁気',
    title: '交流回路とRLC共振',
    keyFormula: 'Z = √(R² + (ωL - 1/ωC)²)  ／  f₀ = 1/(2π√LC)',
    subFormula: 'コイルは電流が π/2 遅れ、コンデンサーは電流が π/2 進む',
    examTraps: [
      '共振周波数 f₀ = 1/(2π√LC) に抵抗 R は含まれない！共振時は Z = R で電流が最大になる。',
      '交流の実効値 Ie = I₀/√2、Ve = V₀/√2 を最大値と取り違えないこと。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <line x1="28" y1="78" x2="196" y2="78" stroke="#1e293b" stroke-width="1.8"/>
      <line x1="28" y1="14" x2="28" y2="78" stroke="#1e293b" stroke-width="1.8"/>
      <path d="M 32 74 Q 82 70 110 20 Q 138 70 190 74" fill="none" stroke="#2563eb" stroke-width="2.5"/>
      <line x1="110" y1="20" x2="110" y2="78" stroke="#ea580c" stroke-width="1.5" stroke-dasharray="3 2"/>
      <circle cx="110" cy="20" r="4" fill="#ea580c"/>
      <text x="110" y="90" font-size="10" font-weight="700" text-anchor="middle" fill="#c2410c">f₀ 共振</text>
    </svg>`,
  },
  {
    stageId: 'physics_12',
    code: 'LAW-P12',
    subject: 'physics',
    area: '原子',
    title: '原子：光電効果とボーア模型',
    keyFormula: 'K_max = hν - W = eV₀  ／  hν = E_n - E_m',
    subFormula: '量子条件 2πr = n(h/mv) ，水素エネルギー準位 E_n = -13.6/n² [eV]',
    examTraps: [
      '光の強さ（光量）を強くしても限界振動数 ν₀ は越えられない！飛び出す電子の「個数」が増えるだけ。',
      '電子が「高い準位 n → 低い準位 m」へ落ちるときに光子を放出（逆は吸収）。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f8fbff"/>
      <line x1="32" y1="22" x2="188" y2="22" stroke="#94a3b8" stroke-width="1.8"/>
      <line x1="32" y1="46" x2="188" y2="46" stroke="#2563eb" stroke-width="2"/>
      <line x1="32" y1="76" x2="188" y2="76" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="108" y1="24" x2="108" y2="72" stroke="#ea580c" stroke-width="2.5"/>
      <polygon points="108,75 103,66 113,66" fill="#ea580c"/>
      <text x="120" y="54" font-size="10" font-weight="700" fill="#c2410c">hν 放出</text>
      <text x="18" y="25" font-size="9" font-weight="700" fill="#475569">n=3</text>
      <text x="18" y="49" font-size="9" font-weight="700" fill="#1d4ed8">n=2</text>
      <text x="18" y="79" font-size="9" font-weight="700" fill="#0f172a">n=1</text>
    </svg>`,
  },

  // ===== CHEMISTRY 1–9 =====
  {
    stageId: 'chem_1',
    code: 'LAW-C01',
    subject: 'chemistry',
    area: '理論',
    title: '中和滴定と指示薬の選択',
    keyFormula: "a c V = b c' V'  ／  HCl + NaOH → NaCl + H₂O",
    subFormula: '強酸＋強塩基：ΔH = -56.5 kJ/mol（中和エンタルピー）',
    examTraps: [
      '弱酸＋強塩基（酢酸＋NaOH）の中和点は塩基性側 → フェノールフタレインを使用！',
      'ホールピペット・ビュレットは「共洗い」必須、コニカルビーカーは純水濡れOK（共洗いNG）。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <line x1="34" y1="14" x2="34" y2="78" stroke="#1e293b" stroke-width="1.8"/>
      <line x1="34" y1="78" x2="196" y2="78" stroke="#1e293b" stroke-width="1.8"/>
      <rect x="35" y="28" width="160" height="14" fill="rgba(244,114,182,0.22)"/>
      <path d="M 38 72 L 106 68 Q 114 66 116 44 Q 118 22 126 20 L 190 18" fill="none" stroke="#0d9488" stroke-width="2.5"/>
      <circle cx="116" cy="44" r="4" fill="#ec4899"/>
      <text x="132" y="48" font-size="10" font-weight="700" fill="#be185d">中和点 pH7</text>
      <text x="16" y="22" font-size="10" font-weight="700" fill="#1e293b">pH</text>
    </svg>`,
  },
  {
    stageId: 'chem_2',
    code: 'LAW-C02',
    subject: 'chemistry',
    area: '理論',
    title: '物質量(mol)と結晶格子',
    keyFormula: 'n = N / N_A = w / M  (N_A = 6.0×10²³ /mol)',
    subFormula: 'BCC：Z=2, 配位数8, 充填率68% ／ FCC：Z=4, 配位数12, 充填率74%',
    examTraps: [
      'BCCの最近接距離は「体対角線の半分 (√3/2)a」、FCCは「面対角線の半分 (√2/2)a」！',
      '密度計算 d = (Z × M) / (N_A × a³) では、a の単位を必ず cm に換算する。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <rect x="36" y="26" width="44" height="44" fill="none" stroke="#0f766e" stroke-width="1.8"/>
      <rect x="52" y="14" width="44" height="44" fill="none" stroke="#0f766e" stroke-width="1.5" stroke-dasharray="3 2"/>
      <circle cx="66" cy="42" r="7" fill="#0d9488"/>
      <text x="66" y="84" font-size="10" font-weight="700" text-anchor="middle" fill="#0f766e">BCC (Z=2)</text>
      <rect x="130" y="26" width="44" height="44" fill="none" stroke="#2563eb" stroke-width="1.8"/>
      <circle cx="152" cy="48" r="5" fill="#2563eb"/>
      <circle cx="130" cy="26" r="4" fill="#38bdf8"/>
      <circle cx="174" cy="26" r="4" fill="#38bdf8"/>
      <circle cx="130" cy="70" r="4" fill="#38bdf8"/>
      <circle cx="174" cy="70" r="4" fill="#38bdf8"/>
      <text x="152" y="84" font-size="10" font-weight="700" text-anchor="middle" fill="#1d4ed8">FCC (Z=4)</text>
    </svg>`,
  },
  {
    stageId: 'chem_3',
    code: 'LAW-C03',
    subject: 'chemistry',
    area: '理論',
    title: '反応エンタルピー(ΔH)とヘスの法則',
    keyFormula: 'ΔH = ΣΔH(生成物) - ΣΔH(反応物) [kJ/mol]',
    subFormula: '発熱反応：ΔH < 0（下向き矢印） ／ 吸熱反応：ΔH > 0（上向き矢印）',
    examTraps: [
      '新課程の ΔH 表記は「発熱がマイナス（ΔH < 0）」！旧課程の反応熱(+Q)と符号が逆なので要注意。',
      '結合エネルギーで求める場合は「切れる結合(反応物) − できる結合(生成物)」と引き算の順序が逆になる！',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <line x1="28" y1="22" x2="108" y2="22" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="116" y1="46" x2="192" y2="46" stroke="#0d9488" stroke-width="2.5"/>
      <line x1="68" y1="76" x2="192" y2="76" stroke="#2563eb" stroke-width="2.5"/>
      <line x1="88" y1="24" x2="88" y2="72" stroke="#ea580c" stroke-width="2.2"/>
      <polygon points="88,75 84,67 92,67" fill="#ea580c"/>
      <line x1="150" y1="48" x2="150" y2="72" stroke="#0d9488" stroke-width="2.2"/>
      <text x="30" y="17" font-size="9" font-weight="700" fill="#0f172a">C + O₂</text>
      <text x="120" y="41" font-size="9" font-weight="700" fill="#0f766e">CO + ½O₂</text>
      <text x="148" y="88" font-size="9" font-weight="700" fill="#1d4ed8">CO₂ (ΔH &lt; 0)</text>
    </svg>`,
  },
  {
    stageId: 'chem_4',
    code: 'LAW-C04',
    subject: 'chemistry',
    area: '理論',
    title: '化学平衡と電池・電気分解',
    keyFormula: 'N₂ + 3H₂ ⇌ 2NH₃  ΔH = -92 kJ/mol',
    subFormula: 'ダニエル電池：(-) Zn → Zn²⁺ + 2e⁻ ／ (+) Cu²⁺ + 2e⁻ → Cu',
    examTraps: [
      '触媒を加えても「平衡は移動しない」（反応速度が上がり平衡到達時間が短くなるだけ）。',
      '電気分解で陽極に Cu や Ag を使うと、水より先に電極金属自身が溶け出す！',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <rect x="28" y="34" width="60" height="46" rx="4" fill="#e0f2fe" stroke="#1e293b" stroke-width="1.8"/>
      <rect x="132" y="34" width="60" height="46" rx="4" fill="#dbeafe" stroke="#1e293b" stroke-width="1.8"/>
      <rect x="46" y="24" width="12" height="44" fill="#64748b"/>
      <rect x="162" y="24" width="12" height="44" fill="#ea580c"/>
      <path d="M 52 24 L 52 12 L 168 12 L 168 24" fill="none" stroke="#0d9488" stroke-width="2.2"/>
      <text x="110" y="10" font-size="9" font-weight="700" text-anchor="middle" fill="#0f766e">e⁻ →</text>
      <text x="52" y="90" font-size="9" font-weight="700" text-anchor="middle" fill="#334155">Zn(-)</text>
      <text x="168" y="90" font-size="9" font-weight="700" text-anchor="middle" fill="#c2410c">Cu(+)</text>
    </svg>`,
  },
  {
    stageId: 'chem_5',
    code: 'LAW-C05',
    subject: 'chemistry',
    area: '無機',
    title: '金属イオン系統分離・2族・貴ガス',
    keyFormula: 'AgCl↓(白) / CuS↓(黒) / Fe(OH)₃↓(赤褐) / [Zn(NH₃)₄]²⁺',
    subFormula: '新課程用語：18族＝貴ガス（閉殻で安定），2族アルカリ土類金属(Ca, Sr, Ba)',
    examTraps: [
      'Zn²⁺ と Al³⁺ はどちらも両性金属で過剰 NaOH に溶けるが、過剰 NH₃ 水に溶けるのは Zn²⁺ だけ（Al³⁺ は溶けない）！',
      '新課程では18族元素を「希ガス」ではなく「貴ガス」と表記する。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <rect x="18" y="18" width="52" height="24" rx="5" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      <text x="44" y="34" font-size="9" font-weight="700" text-anchor="middle" fill="#0f172a">+HCl</text>
      <rect x="86" y="18" width="54" height="24" rx="5" fill="#0f172a"/>
      <text x="113" y="34" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">CuS↓黒</text>
      <rect x="154" y="18" width="52" height="24" rx="5" fill="#fef2f2" stroke="#dc2626" stroke-width="1.6"/>
      <text x="180" y="34" font-size="9" font-weight="700" text-anchor="middle" fill="#b91c1c">Fe(OH)₃</text>
      <rect x="34" y="58" width="152" height="24" rx="5" fill="#ccfbf1" stroke="#0d9488" stroke-width="1.6"/>
      <text x="110" y="74" font-size="10" font-weight="700" text-anchor="middle" fill="#0f766e">錯イオン再溶解：[Ag(NH₃)₂]⁺ / [Zn(NH₃)₄]²⁺</text>
    </svg>`,
  },
  {
    stageId: 'chem_6',
    code: 'LAW-C06',
    subject: 'chemistry',
    area: '無機',
    title: '気体の製法・乾燥剤・捕集法',
    keyFormula: '2NH₄Cl + Ca(OH)₂ → CaCl₂ + 2H₂O + 2NH₃↑',
    subFormula: 'NH₃：上方置換＋ソーダ石灰 ／ NO₂・Cl₂・SO₂：下方置換＋濃硫酸',
    examTraps: [
      '塩基性の NH₃ を酸性の濃硫酸で乾燥すると中和反応してしまう！必ずソーダ石灰（塩基性）を使う。',
      'H₂S（還元性）は酸化作用のある濃硫酸で乾燥できない（十酸化四リン P₄O₁₀ や CaCl₂ を使用）。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <rect x="26" y="20" width="44" height="50" rx="4" fill="#e0f2fe" stroke="#0d9488" stroke-width="2"/>
      <text x="48" y="48" font-size="9" font-weight="700" text-anchor="middle" fill="#0f766e">上方置換</text>
      <text x="48" y="84" font-size="9" font-weight="700" text-anchor="middle" fill="#334155">NH₃</text>
      <rect x="88" y="20" width="44" height="50" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="110" y="48" font-size="9" font-weight="700" text-anchor="middle" fill="#b45309">下方置換</text>
      <text x="110" y="84" font-size="9" font-weight="700" text-anchor="middle" fill="#334155">Cl₂/CO₂</text>
      <rect x="150" y="20" width="44" height="50" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="172" y="48" font-size="9" font-weight="700" text-anchor="middle" fill="#1d4ed8">水上置換</text>
      <text x="172" y="84" font-size="9" font-weight="700" text-anchor="middle" fill="#334155">H₂/O₂/NO</text>
    </svg>`,
  },
  {
    stageId: 'chem_7',
    code: 'LAW-C07',
    subject: 'chemistry',
    area: '有機',
    title: '有機化合物クラフト＆構造決定',
    keyFormula: '-CHO(銀鏡) ／ CH₃-CO-(ヨードホルム) ／ Ar-OH(FeCl₃呈色)',
    subFormula: '不飽和度 = (2C + 2 - H) / 2（ベンゼン環は不飽和度 4）',
    examTraps: [
      'ギ酸 HCOOH はカルボン酸だが -CHO 構造をもつため、銀鏡反応・フェーリング反応に陽性！',
      'ヨードホルム反応は CH₃-CO- だけでなく、酸化されてそれになる CH₃-CH(OH)-（エタノール等）も陽性。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <polygon points="62,22 84,34 84,58 62,70 40,58 40,34" fill="#ffffff" stroke="#0f766e" stroke-width="2.2"/>
      <circle cx="62" cy="46" r="12" fill="none" stroke="#0d9488" stroke-width="1.6"/>
      <line x1="84" y1="34" x2="108" y2="26" stroke="#0f766e" stroke-width="2"/>
      <text x="112" y="30" font-size="11" font-weight="700" fill="#7e22ce">-OH (FeCl₃紫)</text>
      <text x="112" y="54" font-size="10" font-weight="700" fill="#0f766e">-CHO (銀鏡+)</text>
      <text x="112" y="74" font-size="10" font-weight="700" fill="#b45309">CH₃CO- (CHI₃黄)</text>
    </svg>`,
  },
  {
    stageId: 'chem_8',
    code: 'LAW-C08',
    subject: 'chemistry',
    area: '有機',
    title: '芳香族化合物の系統分離フロー',
    keyFormula: '酸の強さ：カルボン酸 ＞ 炭酸(H₂CO₃) ＞ フェノール',
    subFormula: '分離順：① HCl(アニリン) → ② NaHCO₃(安息香酸) → ③ NaOH(フェノール)',
    examTraps: [
      '②で NaHCO₃ の代わりに NaOH を先に加えると、安息香酸とフェノールが両方水層に移ってしまう！',
      'フェノールナトリウム水溶液に CO₂ を通じると弱酸遊離でフェノールが再び遊離する。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <polygon points="34,14 82,14 64,62 52,62" fill="#e0f2fe" stroke="#1e293b" stroke-width="2"/>
      <polygon points="41,34 75,34 64,62 52,62" fill="#fde68a"/>
      <line x1="58" y1="62" x2="58" y2="82" stroke="#1e293b" stroke-width="2.5"/>
      <text x="98" y="28" font-size="10" font-weight="700" fill="#1d4ed8">① HCl → アニリン</text>
      <text x="98" y="50" font-size="10" font-weight="700" fill="#0f766e">② NaHCO₃ → 安息香酸</text>
      <text x="98" y="72" font-size="10" font-weight="700" fill="#c2410c">③ NaOH → フェノール</text>
    </svg>`,
  },
  {
    stageId: 'chem_9',
    code: 'LAW-C09',
    subject: 'chemistry',
    area: '高分子',
    title: '合成高分子・アミノ酸の等電点',
    keyFormula: '縮合重合(-CONH-/-COO-)  ／  pH = pI で双性イオン停止',
    subFormula: 'pH < pI：陽イオン(+) → 陰極へ ／ pH > pI：陰イオン(-) → 陽極へ',
    examTraps: [
      'ナイロン6,6（ポリアミド）と PET（ポリエステル）は水分子 H₂O が抜ける「縮合重合」。',
      '電気泳動で陽イオン(+)が向かうのは反対符号の「陰極(−)」！符号の取り違えに注意。',
    ],
    svgDiagram: `<svg viewBox="0 0 220 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="96" rx="8" fill="#f0fdfa"/>
      <rect x="20" y="28" width="28" height="40" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
      <text x="34" y="52" font-size="11" font-weight="700" text-anchor="middle" fill="#1d4ed8">陰極-</text>
      <rect x="172" y="28" width="28" height="40" rx="4" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
      <text x="186" y="52" font-size="11" font-weight="700" text-anchor="middle" fill="#b91c1c">陽極+</text>
      <circle cx="110" cy="48" r="14" fill="#0d9488"/>
      <text x="110" y="52" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">±0</text>
      <text x="110" y="84" font-size="10" font-weight="700" text-anchor="middle" fill="#0f766e">pH = 等電点(pI) で静止</text>
    </svg>`,
  },
];

export function getCodexByStageId(stageId: string): CodexEntry | undefined {
  return CODEX_ENTRIES.find((c) => c.stageId === stageId);
}
