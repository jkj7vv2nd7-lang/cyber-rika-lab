/**
 * Step 61: 共通テスト・マークシート入力切替（Mark-Sheet Mode）
 * Calculation problems formatted into Japanese Common Test ア・イ・ウ mark bubbles.
 */

export interface MarkSheetSlot {
  label: string; // 'ア', 'イ', 'ウ', 'エ'
  expected: string; // '+', '-', '0'..'9'
  allowSign?: boolean;
}

export interface MarkSheetQuestion {
  stageId: string;
  prompt: string;
  templateDisplay: string; // e.g. '[ア][イ] N'
  slots: MarkSheetSlot[];
  explanation: string;
  unitHint: string;
}

export const MARK_SHEET_QUESTIONS: Record<string, MarkSheetQuestion> = {
  physics_1: {
    stageId: 'physics_1',
    prompt: '初速度 20 m/s、仰角 30°（sin30°=0.50）で斜方投射した物体の鉛直初速度 vy0 = [ア][イ] m/s をマークせよ。',
    templateDisplay: 'vy0 = [ア][イ] m/s',
    slots: [
      { label: 'ア', expected: '1' },
      { label: 'イ', expected: '0' },
    ],
    explanation: 'vy0 = v0 sin30° = 20 × 0.50 = 10 m/s ⇒ ア=1, イ=0！',
    unitHint: 'm/s',
  },
  physics_2: {
    stageId: 'physics_2',
    prompt: '支点から左へ 3.0 m の位置に 40 N、右へ 4.0 m の位置に力 F でつり合うとき、F = [ア][イ] N をマークせよ。',
    templateDisplay: 'F = [ア][イ] N',
    slots: [
      { label: 'ア', expected: '3' },
      { label: 'イ', expected: '0' },
    ],
    explanation: '40 × 3.0 = F × 4.0 ⇒ F = 30 N（ア=3, イ=0）！',
    unitHint: 'N',
  },
  physics_3: {
    stageId: 'physics_3',
    prompt: '質量 2.0 kg の球が速さ 6.0 m/s で静止する質量 1.0 kg の球と完全非弾性衝突(e=0)して一体となった。合体後の速さ v = [ア].[イ] m/s をマークせよ。',
    templateDisplay: 'v = [ア].[イ] m/s',
    slots: [
      { label: 'ア', expected: '4' },
      { label: 'イ', expected: '0' },
    ],
    explanation: '運動量保存 2.0×6.0 = (2.0+1.0)v ⇒ v = 4.0 m/s（ア=4, イ=0）！',
    unitHint: 'm/s',
  },
  physics_4: {
    stageId: 'physics_4',
    prompt: 'ばね定数 k を 4 倍にしたときの単振動の周期 T は元の [ア] / [イ] 倍になる。整数比でマークせよ。',
    templateDisplay: '周期比 = [ア] / [イ] 倍',
    slots: [
      { label: 'ア', expected: '1' },
      { label: 'イ', expected: '2' },
    ],
    explanation: 'T = 2π√(m/k) より k が 4 倍 ⇒ 1/√4 = 1/2 倍（ア=1, イ=2）！',
    unitHint: '倍',
  },
  physics_5: {
    stageId: 'physics_5',
    prompt: '気体が 50 J の熱を吸収し、外部へ 30 J の仕事をしたとき、内部エネルギー変化 ΔU = [ア][イ][ウ] J を符号付きでマークせよ。',
    templateDisplay: 'ΔU = [ア][イ][ウ] J',
    slots: [
      { label: 'ア', expected: '+', allowSign: true },
      { label: 'イ', expected: '2' },
      { label: 'ウ', expected: '0' },
    ],
    explanation: '熱力学第一法則 Q = ΔU + W より ΔU = 50 - 30 = +20 J（ア=+, イ=2, ウ=0）！',
    unitHint: 'J',
  },
  physics_8: {
    stageId: 'physics_8',
    prompt: '電気容量 6.0 μF と 3.0 μF のコンデンサーを直列接続したときの合成容量 C = [ア].[イ] μF をマークせよ。',
    templateDisplay: 'C = [ア].[イ] μF',
    slots: [
      { label: 'ア', expected: '2' },
      { label: 'イ', expected: '0' },
    ],
    explanation: '1/C = 1/6 + 1/3 = 3/6 ⇒ C = 2.0 μF（ア=2, イ=0）！',
    unitHint: 'μF',
  },
  physics_9: {
    stageId: 'physics_9',
    prompt: 'ホイートストンブリッジで R1=10 Ω, R2=20 Ω, R3=15 Ω のとき平衡する Rx = [ア][イ] Ω をマークせよ。',
    templateDisplay: 'Rx = [ア][イ] Ω',
    slots: [
      { label: 'ア', expected: '3' },
      { label: 'イ', expected: '0' },
    ],
    explanation: 'R1 Rx = R2 R3 ⇒ 10 Rx = 20 × 15 = 300 ⇒ Rx = 30 Ω（ア=3, イ=0）！',
    unitHint: 'Ω',
  },
  chem_1: {
    stageId: 'chem_1',
    prompt: '0.10 mol/L の NaOH 10.0 mL で未知の HCl 10.0 mL が中和した。HCl のモル濃度 c = 0.[ア][イ] mol/L をマークせよ。',
    templateDisplay: 'c = 0.[ア][イ] mol/L',
    slots: [
      { label: 'ア', expected: '1' },
      { label: 'イ', expected: '0' },
    ],
    explanation: '1 × c × 10.0 = 1 × 0.10 × 10.0 ⇒ c = 0.10 mol/L（ア=1, イ=0）！',
    unitHint: 'mol/L',
  },
  chem_2: {
    stageId: 'chem_2',
    prompt: '面心立方格子(FCC)の単位格子に含まれる原子数 Z = [ア] 個、0.50 mol の原子数は [イ].[ウ] × 10²³ 個（N_A=6.0×10²³）をマークせよ。',
    templateDisplay: 'Z=[ア], N=[イ].[ウ]×10²³',
    slots: [
      { label: 'ア', expected: '4' },
      { label: 'イ', expected: '3' },
      { label: 'ウ', expected: '0' },
    ],
    explanation: 'FCCは 8×1/8 + 6×1/2 = 4 個、0.50 × 6.0×10²³ = 3.0×10²³ 個（ア=4, イ=3, ウ=0）！',
    unitHint: '個',
  },
  chem_3: {
    stageId: 'chem_3',
    prompt: 'ΔH1 = -394 kJ/mol, ΔH2 = -283 kJ/mol より、C + ½O₂ → CO の反応エンタルピー ΔH = [ア][イ][ウ][エ] kJ/mol を符号付きでマークせよ。',
    templateDisplay: 'ΔH = [ア][イ][ウ][エ] kJ/mol',
    slots: [
      { label: 'ア', expected: '-', allowSign: true },
      { label: 'イ', expected: '1' },
      { label: 'ウ', expected: '1' },
      { label: 'エ', expected: '1' },
    ],
    explanation: 'ΔH = (-394) - (-283) = -111 kJ/mol（発熱反応なので符号はマイナス！ア=-, イ=1, ウ=1, エ=1）',
    unitHint: 'kJ/mol',
  },
  chem_4: {
    stageId: 'chem_4',
    prompt: 'N₂ + 3H₂ ⇌ 2NH₃ の反応で左辺の気体分子の合計係数 [ア] と右辺の合計係数 [イ] をマークせよ。',
    templateDisplay: '左辺 [ア] 分子 → 右辺 [イ] 分子',
    slots: [
      { label: 'ア', expected: '4' },
      { label: 'イ', expected: '2' },
    ],
    explanation: '左辺 1 + 3 = 4 分子、右辺 2 分子（分子数減少 ⇒ 高圧で右へ移動）。ア=4, イ=2！',
    unitHint: '分子',
  },
  chem_9: {
    stageId: 'chem_9',
    prompt: '等電点 pI = 6.0 のアラニンを pH = 2.0 の強酸性溶液に入れたときのイオンの電荷 [ア][イ] を符号付きでマークせよ。',
    templateDisplay: 'イオンの電荷 = [ア][イ]',
    slots: [
      { label: 'ア', expected: '+', allowSign: true },
      { label: 'イ', expected: '1' },
    ],
    explanation: 'pH < pI の強酸性では -COO⁻ が -COOH になり全体で +1 価の陽イオン（ア=+, イ=1）！',
    unitHint: '価',
  },
};

export function getMarkSheetForStage(stageId: string): MarkSheetQuestion {
  if (MARK_SHEET_QUESTIONS[stageId]) {
    return MARK_SHEET_QUESTIONS[stageId];
  }
  // Fallback calculation mark-sheet question for non-calculation stages
  if (stageId.startsWith('chem_')) {
    return {
      stageId,
      prompt: '標準状態の理想気体 0.50 mol の体積 V = [ア][イ].[ウ] L（モル体積 22.4 L/mol）をマークせよ。',
      templateDisplay: 'V = [ア][イ].[ウ] L',
      slots: [
        { label: 'ア', expected: '1' },
        { label: 'イ', expected: '1' },
        { label: 'ウ', expected: '2' },
      ],
      explanation: 'V = 0.50 × 22.4 = 11.2 L（ア=1, イ=1, ウ=2）！',
      unitHint: 'L',
    };
  }
  return {
    stageId,
    prompt: '質量 2.0 kg の物体に 10 N の合力が働くときの加速度 a = [ア].[イ] m/s² をマークせよ。',
    templateDisplay: 'a = [ア].[イ] m/s²',
    slots: [
      { label: 'ア', expected: '5' },
      { label: 'イ', expected: '0' },
    ],
    explanation: '運動方程式 ma = F より a = 10 / 2.0 = 5.0 m/s²（ア=5, イ=0）！',
    unitHint: 'm/s²',
  };
}

export function diagnoseMarkSheetMistake(slots: MarkSheetSlot[], answers: string[]): string {
  for (let i = 0; i < slots.length; i++) {
    if (slots[i].allowSign && answers[i] !== slots[i].expected) {
      return `符号ミス注意！「${slots[i].label}」の符号は「${slots[i].expected}」です（発熱・変位の向きを再確認）。`;
    }
  }
  // Check for column shift (same digits shifted by 1 position)
  const expectedDigits = slots.map((s) => s.expected).join('');
  const givenDigits = answers.join('');
  if (
    expectedDigits.length >= 2 &&
    (givenDigits.includes(expectedDigits.slice(0, -1)) || expectedDigits.includes(givenDigits.slice(1)))
  ) {
    return '桁ズレ（マーク欄ズレ）の可能性あり！ア・イ・ウの対応する位を1つずつ確認しよう。';
  }
  return `正答マークは「${slots.map((s) => `${s.label}=${s.expected}`).join(' / ')}」です。`;
}
