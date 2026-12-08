export interface SafetyCheckQuestion {
  id: string;
  stageHints: string[];
  title: string;
  prompt: string;
  choices: [string, string, string];
  correctIndex: number;
  passMsg: string;
  failMsg: string;
}

export const LAB_SAFETY_QUESTIONS: SafetyCheckQuestion[] = [
  {
    id: 'safe_rinse',
    stageHints: ['chem_1'],
    title: 'ガラス器具の洗浄（共洗い vs 純水）',
    prompt:
      '中和滴定の準備中！滴定に使う「ビュレット」と「コニカルビーカー」の正しい洗浄方法はどれ？',
    choices: [
      'ビュレットは使用する溶液で「共洗い」、コニカルビーカーは「純水で濡れたまま」でOK',
      'ビュレットもコニカルビーカーも、両方必ず「共洗い」する',
      'ビュレットは「純水で濡れたまま」、コニカルビーカーは「共洗い」する',
    ],
    correctIndex: 0,
    passMsg: '完璧！ビュレット・ホールピペットは濃度変化を防ぐため共洗い、コニカルビーカー・メスフラスコは純水でOK！',
    failMsg: '💥 実験失敗！コニカルビーカーを共洗いすると内部の溶質molが増え、ビュレットを純水で濡らすと滴定液が薄まります！',
  },
  {
    id: 'safe_h2so4',
    stageHints: ['chem_5', 'chem_3'],
    title: '濃硫酸の希釈手順',
    prompt:
      '濃硫酸（H₂SO₄）を水で薄めて希硫酸を作りたい。安全な混合手順はどれ？',
    choices: [
      '濃硫酸の入ったビーカーに、水を勢いよく注ぐ',
      '水の入ったビーカーに、濃硫酸をガラス棒を伝わらせて少しずつ加えながらかき混ぜる',
      '水と濃硫酸を同時に別の試験管から一気に流し込む',
    ],
    correctIndex: 1,
    passMsg: '安全確認OK！必ず「水に濃硫酸を少しずつ」加えるのが鉄則（溶解熱による突沸防止）！',
    failMsg: '💥 突沸警報！濃硫酸に水を加えると、密度の小さい水が表面で急激に発熱・沸騰して濃硫酸が飛び散り極めて危険です！',
  },
  {
    id: 'safe_boiling',
    stageHints: ['chem_7', 'chem_8', 'chem_9'],
    title: '加熱・蒸留時の沸騰石',
    prompt:
      '有機化合物の蒸留でフラスコを加熱する。沸騰石（沸石）を入れる正しいタイミングは？',
    choices: [
      '加熱を始める「前」に投入する（入れ忘れたら一度冷ましてから入れる）',
      '沸騰し始めた瞬間に急いで投入する',
      '温度計の球部が液面に浸かる位置まで入れてから、沸騰後に投入する',
    ],
    correctIndex: 0,
    passMsg: '安全確認OK！沸騰石は必ず加熱前に入れ、蒸留時の温度計球部は枝の高さに合わせよう！',
    failMsg: '💥 突沸ラボ事故！加熱中や過熱状態の液体に沸騰石を入れると一気に突沸して噴き出します！',
  },
];

export const CHEM_BOSS_STAGE_IDS = new Set(['chem_1', 'chem_5', 'chem_7', 'chem_9']);

export function getSafetyQuestionForStage(stageId: string): SafetyCheckQuestion {
  const matched = LAB_SAFETY_QUESTIONS.find((q) => q.stageHints.includes(stageId));
  return matched ?? LAB_SAFETY_QUESTIONS[0];
}
