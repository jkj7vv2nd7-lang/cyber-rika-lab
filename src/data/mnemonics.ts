export interface MnemonicCard {
  id: string;
  category: 'flame' | 'ionization' | 'amino' | 'aromatic';
  categoryLabel: string;
  title: string;
  mnemonic: string;
  visualSvg: string;
  keyPoints: string[];
  examTip: string;
}

export const MNEMONIC_CARDS: MnemonicCard[] = [
  {
    id: 'mn_flame',
    category: 'flame',
    categoryLabel: '無機化学・炎色反応',
    title: '炎色反応（7元素の呈色）',
    mnemonic: '「リアカー（Li赤）なき（Na黄）K村（K赤紫）、動力（Cu青緑）借りよう（Ca橙赤）とするもくれない（Sr紅）馬力（Ba黄緑）」',
    visualSvg: `<svg viewBox="0 0 320 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="96" fill="#0f172a" rx="8"/>
      <g font-family="sans-serif" font-weight="700" font-size="11" text-anchor="middle">
        <circle cx="28" cy="40" r="16" fill="#ef4444"/><text x="28" y="44" fill="#fff">Li</text><text x="28" y="74" fill="#fca5a5" font-size="10">赤</text>
        <circle cx="72" cy="40" r="16" fill="#facc15"/><text x="72" y="44" fill="#0f172a">Na</text><text x="72" y="74" fill="#fef08a" font-size="10">黄</text>
        <circle cx="116" cy="40" r="16" fill="#c084fc"/><text x="116" y="44" fill="#fff">K</text><text x="116" y="74" fill="#e9d5ff" font-size="10">赤紫</text>
        <circle cx="160" cy="40" r="16" fill="#14b8a6"/><text x="160" y="44" fill="#fff">Cu</text><text x="160" y="74" fill="#99f6e4" font-size="10">青緑</text>
        <circle cx="204" cy="40" r="16" fill="#fb923c"/><text x="204" y="44" fill="#fff">Ca</text><text x="204" y="74" fill="#fed7aa" font-size="10">橙赤</text>
        <circle cx="248" cy="40" r="16" fill="#dc2626"/><text x="248" y="44" fill="#fff">Sr</text><text x="248" y="74" fill="#fecaca" font-size="10">紅</text>
        <circle cx="292" cy="40" r="16" fill="#84cc16"/><text x="292" y="44" fill="#0f172a">Ba</text><text x="292" y="74" fill="#d9f99d" font-size="10">黄緑</text>
      </g>
    </svg>`,
    keyPoints: [
      'Li：赤 ／ Na：黄 ／ K：赤紫（コバルトガラス越しでNaの黄を遮断）',
      'Cu：青緑 ／ Ca：橙赤 ／ Sr：紅（深紅）／ Ba：黄緑',
      '白金線（Pt）は濃塩酸で洗ってから試料をつける',
    ],
    examTip: 'MgやAlは炎色反応を示さない点、KとNaの同時検出に青色コバルトガラスを使う点が超頻出！',
  },
  {
    id: 'mn_ionization',
    category: 'ionization',
    categoryLabel: '理論＆無機・酸化還元',
    title: '金属のイオン化傾向（16元素）',
    mnemonic: '「貸そう（K）か（Ca）な（Na）、ま（Mg）あ（Al）あ（Zn）て（Fe）に（Ni）す（Sn）な（Pb）、ひ（H₂）ど（Cu）す（Hg）ぎる（Ag）借（Pt）金（Au）」',
    visualSvg: `<svg viewBox="0 0 320 96" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="ionG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#2563eb"/><stop offset="68%" stop-color="#0d9488"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs>
      <rect width="320" height="96" fill="#f8fafc" rx="8"/>
      <rect x="12" y="18" width="296" height="22" rx="11" fill="url(#ionG)"/>
      <text x="160" y="33" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">K Ca Na Mg Al Zn Fe Ni Sn Pb (H₂) Cu Hg Ag Pt Au</text>
      <line x1="212" y1="44" x2="212" y2="86" stroke="#dc2626" stroke-width="2" stroke-dasharray="3,2"/>
      <text x="108" y="60" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="700">← 希塩酸・希硫酸に溶けて H₂ 発生</text>
      <text x="264" y="60" text-anchor="middle" fill="#b45309" font-size="10" font-weight="700">酸化力のある酸 →</text>
      <text x="86" y="78" text-anchor="middle" fill="#0f766e" font-size="9.5" font-weight="700">K〜Na: 冷水と反応 ／ Mg: 熱水</text>
      <text x="264" y="78" text-anchor="middle" fill="#dc2626" font-size="9.5" font-weight="700">Pt, Au: 王水のみ</text>
    </svg>`,
    keyPoints: [
      'H₂より左（K〜Pb）：希塩酸・希硫酸に溶けて H₂ を発生',
      'Cu, Hg, Ag：熱濃硫酸・希硝酸・濃硝酸に溶ける（H₂は出ない）',
      'Al, Fe, Ni：濃硝酸には不動態を形成して溶けない！',
    ],
    examTip: '「不動態（Al, Fe, Ni + 濃硝酸）」と「Pbは希硫酸・希塩酸に難溶性塩(PbSO₄, PbCl₂)を作って溶けにくい」が定番のひっかけ！',
  },
  {
    id: 'mn_amino',
    category: 'amino',
    categoryLabel: '高分子・天然有機',
    title: 'α-アミノ酸の分類 ＆ 性質',
    mnemonic: '酸性「アスパラ（Asp）とグルタミン酸（Glu）」 ／ 塩基性「リシン（Lys）・アルギニン（Arg）・ヒスチジン（His）＝リアヒ」',
    visualSvg: `<svg viewBox="0 0 320 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="96" fill="#f8fafc" rx="8"/>
      <rect x="10" y="14" width="94" height="68" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
      <text x="57" y="34" text-anchor="middle" fill="#991b1b" font-size="11" font-weight="700">酸性 (pI ≈ 3)</text>
      <text x="57" y="53" text-anchor="middle" fill="#7f1d1d" font-size="10" font-weight="700">Glu / Asp</text>
      <text x="57" y="70" text-anchor="middle" fill="#b91c1c" font-size="9">-COOHが2つ</text>
      <rect x="113" y="14" width="94" height="68" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
      <text x="160" y="34" text-anchor="middle" fill="#14532d" font-size="11" font-weight="700">中性 (pI ≈ 6)</text>
      <text x="160" y="53" text-anchor="middle" fill="#166534" font-size="10" font-weight="700">Gly / Ala / Cys</text>
      <text x="160" y="70" text-anchor="middle" fill="#15803d" font-size="9">Glyのみ不斉Cなし</text>
      <rect x="216" y="14" width="94" height="68" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
      <text x="263" y="34" text-anchor="middle" fill="#1e3a8a" font-size="11" font-weight="700">塩基性 (pI ≈ 10)</text>
      <text x="263" y="53" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="700">Lys / Arg / His</text>
      <text x="263" y="70" text-anchor="middle" fill="#2563eb" font-size="9">-NH₂が2つ</text>
    </svg>`,
    keyPoints: [
      'グリシン（Gly）だけ不斉炭素原子をもたず光学異性体がない！',
      '等電点 pI では双性イオンが主で、電気泳動で移動しない',
      'システイン（Cys）は -SH をもちジスルフィド結合（-S-S-）を形成',
    ],
    examTip: 'pH < pI では陽イオン（陰極へ移動）、pH > pI では陰イオン（陽極へ移動）！電気泳動の移動方向を即答できるように！',
  },
  {
    id: 'mn_aromatic',
    category: 'aromatic',
    categoryLabel: '有機化学・芳香族',
    title: 'ベンゼン環の置換基配向性（o,p vs m）',
    mnemonic: '「単結合ベース（-OH, -NH₂, -CH₃, -Cl）はオルト・パラ！ 多重結合あり（-NO₂, -COOH, -CHO, -SO₃H）はメタ！」',
    visualSvg: `<svg viewBox="0 0 320 96" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="96" fill="#f8fafc" rx="8"/>
      <g transform="translate(80,50)">
        <polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
        <circle cx="0" cy="0" r="12" fill="none" stroke="#3b82f6" stroke-width="1.5"/>
        <text x="0" y="-29" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="700">-OH / -CH₃</text>
        <circle cx="21" cy="-12" r="4.5" fill="#16a34a"/>
        <circle cx="-21" cy="-12" r="4.5" fill="#16a34a"/>
        <circle cx="0" cy="24" r="4.5" fill="#16a34a"/>
        <text x="0" y="40" text-anchor="middle" fill="#15803d" font-size="10" font-weight="700">o, p 配向性</text>
      </g>
      <g transform="translate(238,50)">
        <polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="#fff7ed" stroke="#ea580c" stroke-width="2.5"/>
        <circle cx="0" cy="0" r="12" fill="none" stroke="#f97316" stroke-width="1.5"/>
        <text x="0" y="-29" text-anchor="middle" fill="#c2410c" font-size="10" font-weight="700">-NO₂ / -COOH</text>
        <circle cx="21" cy="12" r="4.5" fill="#dc2626"/>
        <circle cx="-21" cy="12" r="4.5" fill="#dc2626"/>
        <text x="0" y="40" text-anchor="middle" fill="#b91c1c" font-size="10" font-weight="700">m 配向性</text>
      </g>
    </svg>`,
    keyPoints: [
      'オルト・パラ配向性：-OH, -NH₂, -CH₃, -Cl（電子供与性／非共有電子対）',
      'メタ配向性：-NO₂, -COOH, -CHO, -SO₃H（電子吸引性・二重結合を含む）',
      '例：トルエンのニトロ化 → o- / p-ニトロトルエン → TNT',
    ],
    examTip: 'フェノールやアニリンは臭素水と室温で即座に2,4,6-トリブロモ体（白色沈殿）を作るのもo,p配向性の代表例！',
  },
];
