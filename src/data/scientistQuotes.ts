/**
 * Step 65: 今日の合格おみくじ＆科学者名言ガチャ（Daily Scientist Quote）
 */

export interface ScientistQuoteCard {
  id: string;
  scientist: string;
  era: string;
  field: '物理' | '化学' | '物理×化学';
  icon: string;
  quote: string;
  studyTip: string;
}

export type OmikujiRank = '大吉' | '中吉' | '吉';

export const SCIENTIST_QUOTES: ScientistQuoteCard[] = [
  {
    id: 'faraday',
    scientist: 'マイケル・ファラデー',
    era: '1791–1867 / 電磁気学・電気化学',
    field: '物理×化学',
    icon: '⚡',
    quote: '「自然の法則と一致するならば、どんなに驚くべきことでも真実ではないとは言えない。」',
    studyTip: '電磁誘導と電気分解はどちらもファラデーの法則！物理と化学をつなげて覚えると得点力が倍増するよ。',
  },
  {
    id: 'curie',
    scientist: 'マリー・キュリー',
    era: '1867–1934 / 放射能・物理化学',
    field: '物理×化学',
    icon: '☢️',
    quote: '「人生において恐れるべきものは何もない。ただ理解すべきものがあるだけだ。」',
    studyTip: '苦手単元も「なぜそうなるか」を1行で言語化すれば怖くない！ミスノートを見返す習慣が合格の鍵。',
  },
  {
    id: 'yukawa',
    scientist: '湯川秀樹',
    era: '1907–1981 / 中間子論（日本人初ノーベル物理学賞）',
    field: '物理',
    icon: '🌌',
    quote: '「一日生きることは、一歩進むことでありたい。」',
    studyTip: '毎日5分の朝練チャレンジを継続するだけで、入試本番までに圧倒的な基礎力と自信が積み上がるよ！',
  },
  {
    id: 'einstein',
    scientist: 'アルベルト・アインシュタイン',
    era: '1879–1955 / 光量子仮説・相対性理論',
    field: '物理',
    icon: '💡',
    quote: '「大切なのは、疑問を持ち続けることだ。神聖な好奇心を失ってはならない。」',
    studyTip: '公式を丸暗記せず「単位（次元）」と「極端な条件（0や∞）」をチェックすると、ひっかけ問題を見抜けるよ！',
  },
  {
    id: 'bohr',
    scientist: 'ニールス・ボーア',
    era: '1885–1962 / 原子模型・量子論',
    field: '物理×化学',
    icon: '⚛️',
    quote: '「専門家とは、狭い分野でありとあらゆる間違いを犯した人のことである。」',
    studyTip: '今の間違いは本番での失点を防ぐ貴重なデータ！演習でたくさん間違えて、本番でノーミスを決めよう。',
  },
  {
    id: 'lavoisier',
    scientist: 'アントワーヌ・ラボアジエ',
    era: '1743–1794 / 質量保存の法則・近代化学の父',
    field: '化学',
    icon: '⚗️',
    quote: '「自然においては何ものも創造されず、何ものも消滅しない。すべては変化するだけである。」',
    studyTip: '化学反応式では「左辺と右辺の原子数と電荷の合計」が必ず一致！計算前にまず係数をチェックしよう。',
  },
  {
    id: 'tomonaga',
    scientist: '朝永振一郎',
    era: '1906–1979 / 量子電磁力学（ノーベル物理学賞）',
    field: '物理',
    icon: '🔭',
    quote: '「ふしぎだと思うこと、これが科学の芽です。」',
    studyTip: '実験グラフ問題では「傾き」と「切片」がどの物理量を表すかを最初に確認すると一発で解けるよ！',
  },
  {
    id: 'fukui',
    scientist: '福井謙一',
    era: '1918–1998 / フロンティア軌道理論（ノーベル化学賞）',
    field: '化学',
    icon: '🧬',
    quote: '「時間と空間を共有する多くの現象の中に、必ず美しい法則が潜んでいる。」',
    studyTip: '有機化学の構造決定はパズルと同じ！不飽和度と官能基の検出反応を表に整理すれば必ず解けるよ。',
  },
  {
    id: 'galileo',
    scientist: 'ガリレオ・ガリレイ',
    era: '1564–1642 / 落体の法則・近代科学の父',
    field: '物理',
    icon: '🚀',
    quote: '「自然という書物は、数学という言語で書かれている。」',
    studyTip: '力学はまず「物体にはたらく力をすべて図示する」ことから！図が正しく描ければ8割解けたも同然。',
  },
  {
    id: 'noyori',
    scientist: '野依良治',
    era: '1938– / 不斉触媒反応（ノーベル化学賞）',
    field: '化学',
    icon: '🧪',
    quote: '「化学は物質を創り出し、未来を切り拓く中心科学である。」',
    studyTip: '新課程の「反応エンタルピー ΔH（発熱は負・吸熱は正）」と「貴ガス（18族）」の用語を完璧にしておこう！',
  },
];

export function drawDailyOmikuji(unlockedIds: string[]): {
  rank: OmikujiRank;
  card: ScientistQuoteCard;
  isNew: boolean;
} {
  const roll = Math.random();
  const rank: OmikujiRank = roll < 0.45 ? '大吉' : roll < 0.8 ? '中吉' : '吉';
  const uncollected = SCIENTIST_QUOTES.filter((q) => !unlockedIds.includes(q.id));
  const pool = uncollected.length > 0 ? uncollected : SCIENTIST_QUOTES;
  const card = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !unlockedIds.includes(card.id);
  return { rank, card, isNew };
}

export function getQuoteById(id: string): ScientistQuoteCard | undefined {
  return SCIENTIST_QUOTES.find((q) => q.id === id);
}
