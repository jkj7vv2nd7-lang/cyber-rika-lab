import { audio } from '../audio';
import { SubjectId } from '../types';

interface DimTerm {
  symbol: string;
  unit: string;
  isWrong: boolean;
}

interface DimQuestion {
  id: string;
  subject: SubjectId;
  title: string;
  formulaText: string;
  terms: DimTerm[];
  explanation: string;
}

const DIM_QUESTIONS: DimQuestion[] = [
  {
    id: 'dim1',
    subject: 'physics',
    title: '仕事とエネルギーの単位',
    formulaText: 'W = F · x',
    terms: [
      { symbol: 'W（仕事）', unit: '[W]', isWrong: true },
      { symbol: 'F（力）', unit: '[N]', isWrong: false },
      { symbol: 'x（変位）', unit: '[m]', isWrong: false },
    ],
    explanation: '仕事 W の単位は [J] = [N·m]！ [W]（ワット）は仕事率 [J/s] の単位なので誤り。',
  },
  {
    id: 'dim2',
    subject: 'chemistry',
    title: 'モル濃度の定義式',
    formulaText: 'c = n / V',
    terms: [
      { symbol: 'c（モル濃度）', unit: '[mol/kg]', isWrong: true },
      { symbol: 'n（物質量）', unit: '[mol]', isWrong: false },
      { symbol: 'V（溶液体積）', unit: '[L]', isWrong: false },
    ],
    explanation: 'モル濃度 c は [mol/L]！ [mol/kg] は「質量モル濃度（沸点上昇・凝固点降下）」の単位。',
  },
  {
    id: 'dim3',
    subject: 'physics',
    title: '力積と運動量変化',
    formulaText: 'I = F · Δt',
    terms: [
      { symbol: 'I（力積）', unit: '[N/s]', isWrong: true },
      { symbol: 'F（力）', unit: '[N]', isWrong: false },
      { symbol: 'Δt（時間）', unit: '[s]', isWrong: false },
    ],
    explanation: '力積 I = F·Δt の単位は [N·s]（= [kg·m/s]）！ 割り算の [N/s] は誤り。',
  },
  {
    id: 'dim4',
    subject: 'chemistry',
    title: 'エンタルピー変化（新課程）',
    formulaText: 'Q_p = n · ΔH',
    terms: [
      { symbol: 'Q_p（熱量）', unit: '[kJ]', isWrong: false },
      { symbol: 'n（物質量）', unit: '[mol]', isWrong: false },
      { symbol: 'ΔH（反応エンタルピー）', unit: '[kJ·mol]', isWrong: true },
    ],
    explanation: 'モルあたりのエンタルピー変化 ΔH の単位は [kJ/mol]！ 掛け算の [kJ·mol] では次元が合わない。',
  },
  {
    id: 'dim5',
    subject: 'physics',
    title: '圧力と力の関係',
    formulaText: 'P = F / S',
    terms: [
      { symbol: 'P（圧力）', unit: '[Pa]', isWrong: false },
      { symbol: 'F（力）', unit: '[N]', isWrong: false },
      { symbol: 'S（面積）', unit: '[m]', isWrong: true },
    ],
    explanation: '面積 S の単位は [m²]！ 圧力 1 Pa = 1 N/m² なので [m] では次元が不足する。',
  },
  {
    id: 'dim6',
    subject: 'chemistry',
    title: '理想気体の状態方程式',
    formulaText: 'P V = n R T',
    terms: [
      { symbol: 'P·V', unit: '[Pa·L]', isWrong: false },
      { symbol: 'R（気体定数）', unit: '[Pa·L·mol/K]', isWrong: true },
      { symbol: 'T（絶対温度）', unit: '[K]', isWrong: false },
    ],
    explanation: '気体定数 R の単位は [Pa·L/(mol·K)]（または [J/(mol·K)]）！ mol は分母に来る。',
  },
  {
    id: 'dim7',
    subject: 'physics',
    title: 'コンデンサーの電気容量',
    formulaText: 'Q = C · V',
    terms: [
      { symbol: 'Q（電気量）', unit: '[C]', isWrong: false },
      { symbol: 'C（電気容量）', unit: '[C·V]', isWrong: true },
      { symbol: 'V（電位差）', unit: '[V]', isWrong: false },
    ],
    explanation: '電気容量 C = Q/V の単位は [F] = [C/V]！ [C·V] は静電エネルギー [J] の次元になってしまう。',
  },
  {
    id: 'dim8',
    subject: 'physics',
    title: '波の基本公式',
    formulaText: 'v = f · λ',
    terms: [
      { symbol: 'v（波の速さ）', unit: '[m/s]', isWrong: false },
      { symbol: 'f（振動数）', unit: '[s]', isWrong: true },
      { symbol: 'λ（波長）', unit: '[m]', isWrong: false },
    ],
    explanation: '振動数 f の単位は [Hz] = [1/s]！ [s] は周期 T の単位なので誤り。',
  },
];

export interface DimensionValidatorCallbacks {
  onFinish: (score: number, correct: number, total: number) => void;
  onMistake: (summary: string, subject: SubjectId) => void;
}

export class DimensionValidatorController {
  private container: HTMLElement;
  private cb: DimensionValidatorCallbacks;
  private questions: DimQuestion[] = [];
  private qIdx = 0;
  private score = 0;
  private correctCount = 0;
  private timeLeft = 15.0;
  private timerId: number | null = null;
  private locked = false;
  private feedback = '';
  private finished = false;

  constructor(container: HTMLElement, cb: DimensionValidatorCallbacks) {
    this.container = container;
    this.cb = cb;
    this.startNewRun();
  }

  public startNewRun(): void {
    this.stopTimer();
    this.questions = [...DIM_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 5);
    this.qIdx = 0;
    this.score = 0;
    this.correctCount = 0;
    this.finished = false;
    this.startQuestion();
  }

  private startQuestion(): void {
    this.timeLeft = 15.0;
    this.locked = false;
    this.feedback = '';
    this.render();
    this.stopTimer();
    this.timerId = window.setInterval(() => {
      if (this.locked || this.finished) return;
      this.timeLeft = Math.max(0, this.timeLeft - 0.1);
      const bar = this.container.querySelector<HTMLElement>('#dim-timer-fill');
      const txt = this.container.querySelector<HTMLElement>('#dim-timer-text');
      if (bar) bar.style.width = `${(this.timeLeft / 15) * 100}%`;
      if (txt) txt.textContent = `${this.timeLeft.toFixed(1)} 秒`;
      if (this.timeLeft <= 0) {
        this.handleTimeout();
      }
    }, 100);
  }

  private handleTimeout(): void {
    this.locked = true;
    this.stopTimer();
    const q = this.questions[this.qIdx];
    audio.playQuizWrong();
    this.feedback = `<div class="quiz-feedback wrong">⏱ 時間切れ！ ${q.explanation}</div>`;
    this.cb.onMistake(`次元解析時間切れ（${q.title}）：${q.explanation}`, q.subject);
    this.render();
  }

  private handleSelect(termIdx: number): void {
    if (this.locked || this.finished) return;
    this.locked = true;
    this.stopTimer();
    const q = this.questions[this.qIdx];
    const picked = q.terms[termIdx];
    if (picked.isWrong) {
      const speedBonus = Math.round(this.timeLeft);
      this.score += 15 + speedBonus;
      this.correctCount += 1;
      audio.playQuizCorrect();
      this.feedback = `<div class="quiz-feedback correct">🎯 正解！（+${15 + speedBonus} pt） ${q.explanation}</div>`;
    } else {
      audio.playQuizWrong();
      this.feedback = `<div class="quiz-feedback wrong">❌ 不正解！その項の単位は正しいです。 ${q.explanation}</div>`;
      this.cb.onMistake(`単位・次元ミス（${q.title}）：${q.explanation}`, q.subject);
    }
    this.render();
  }

  private nextStep(): void {
    if (this.qIdx + 1 < this.questions.length) {
      this.qIdx += 1;
      this.startQuestion();
    } else {
      this.finished = true;
      this.stopTimer();
      audio.playStageClear();
      this.cb.onFinish(this.score, this.correctCount, this.questions.length);
      this.render();
    }
  }

  public destroy(): void {
    this.stopTimer();
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private render(): void {
    if (this.finished) {
      this.container.innerHTML = `
        <div class="mini-game-card">
          <span class="pill-badge" style="background:#ea580c;">DIMENSION VALIDATOR COMPLETE</span>
          <h2>📐 単位・次元解析チェック 完了！</h2>
          <div class="stats-grid">
            <div class="stat-card"><div class="label">獲得スコア</div><div class="value">${this.score} pt</div></div>
            <div class="stat-card"><div class="label">正答数</div><div class="value" style="color:#16a34a;">${this.correctCount} / ${this.questions.length}</div></div>
            <div class="stat-card"><div class="label">次元解析ランク</div><div class="value" style="color:#ea580c;">${this.correctCount >= 5 ? 'S' : this.correctCount >= 4 ? 'A' : 'B'}</div></div>
          </div>
          <div class="btn-row" style="justify-content:center;">
            <button class="btn-primary" id="dim-retry">もう一度 5問チャレンジ</button>
          </div>
        </div>
      `;
      this.container.querySelector('#dim-retry')?.addEventListener('click', () => {
        audio.playClick();
        this.startNewRun();
      });
      return;
    }

    const q = this.questions[this.qIdx];
    const isPhys = q.subject === 'physics';
    const pct = (this.timeLeft / 15) * 100;

    const termsHtml = q.terms
      .map((t, idx) => {
        let cls = 'dim-term-btn';
        if (this.locked) {
          if (t.isWrong) cls += ' correct';
        }
        return `
          <button class="${cls}" data-dim-idx="${idx}" ${this.locked ? 'disabled' : ''}>
            <span class="dim-sym">${t.symbol}</span>
            <span class="dim-unit">${t.unit}</span>
          </button>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="mini-game-card">
        <div class="proof-top-bar">
          <span class="pill-badge ${isPhys ? 'phys' : 'chem'}">Q ${this.qIdx + 1} / ${this.questions.length}・${isPhys ? '物理' : '化学'}</span>
          <span class="stat-chip">スコア <b>${this.score} pt</b></span>
          <span class="stat-chip combo">残り <b id="dim-timer-text">${this.timeLeft.toFixed(1)} 秒</b></span>
        </div>

        <div class="dim-timer-track">
          <div class="dim-timer-fill" id="dim-timer-fill" style="width:${pct}%;"></div>
        </div>

        <div class="dim-formula-banner">
          <div class="dim-q-title">${q.title} — 単位が間違っている項を15秒以内にタップせよ！</div>
          <div class="dim-formula-big">${q.formulaText}</div>
        </div>

        <div class="dim-terms-grid">${termsHtml}</div>

        ${this.feedback}

        ${
          this.locked
            ? `<div class="modal-actions"><button class="btn-primary" id="dim-next">${
                this.qIdx + 1 < this.questions.length ? '次の公式へ →' : '結果を見る →'
              }</button></div>`
            : ''
        }
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>('[data-dim-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.handleSelect(Number(btn.dataset.dimIdx)));
    });
    this.container.querySelector('#dim-next')?.addEventListener('click', () => {
      audio.playClick();
      this.nextStep();
    });
  }
}
