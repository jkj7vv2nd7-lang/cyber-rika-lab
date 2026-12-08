/**
 * Step 57: 桁数・概算トレーニング（Estimation Rush）
 * Common Test speed estimation mini-game: pick closest order-of-magnitude / significant-digit option in 10 seconds!
 */

import { audio } from '../audio';
import { SubjectId } from '../types';

export interface EstimationQuestion {
  id: string;
  subject: SubjectId;
  tag: string;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const ESTIMATION_QUESTIONS: EstimationQuestion[] = [
  {
    id: 'est1',
    subject: 'chemistry',
    tag: '気体定数 R × T の概算',
    prompt: '気体状態方程式で頻出の「8.31 × 300」に最も近い概算値はどれ？（10秒以内！）',
    choices: ['2.5 × 10²', '2.5 × 10³', '2.5 × 10⁴', '8.3 × 10³'],
    correctIndex: 1,
    explanation: '8.31 × 300 ≈ 8.3 × 3 × 10² ≈ 24.9 × 10² = 2.5 × 10³！共通テスト定番の超頻出概算。',
  },
  {
    id: 'est2',
    subject: 'chemistry',
    tag: '常用対数 log₁₀(2) = 0.30 と pH',
    prompt: '[H⁺] = 2.0 × 10⁻⁴ mol/L の水溶液の pH はいくつ？（log₁₀2 = 0.30）',
    choices: ['3.3', '3.7', '4.3', '4.7'],
    correctIndex: 1,
    explanation: 'pH = -log₁₀(2.0×10⁻⁴) = 4 - log₁₀2 = 4 - 0.30 = 3.7！「4より少し小さい」と即判別！',
  },
  {
    id: 'est3',
    subject: 'physics',
    tag: 'アボガドロ定数 ÷ ファラデー定数',
    prompt: '6.02 × 10²³ ÷ (9.65 × 10⁴)（= 1/e に相当）の桁数と概算値に最も近いものは？',
    choices: ['6.2 × 10¹⁸', '6.2 × 10¹⁹', '6.2 × 10²⁷', '1.6 × 10¹⁹'],
    correctIndex: 0,
    explanation: '6/9.65 ≈ 0.62、指数は 23 - 4 = 19 ⇒ 0.62 × 10¹⁹ = 6.2 × 10¹⁸！',
  },
  {
    id: 'est4',
    subject: 'chemistry',
    tag: '電気分解の電気量 Q = F·n',
    prompt: '電子 0.020 mol が流れたときの電気量 Q = 9.65 × 10⁴ × 0.020 [C] に最も近い値は？',
    choices: ['1.9 × 10² C', '1.9 × 10³ C', '1.9 × 10⁴ C', '4.8 × 10³ C'],
    correctIndex: 1,
    explanation: '約 10⁵ × 2×10⁻² = 2×10³ ⇒ 9.65×2 = 19.3 より約 1.9 × 10³ C！',
  },
  {
    id: 'est5',
    subject: 'physics',
    tag: '光子のエネルギー E = hc / λ',
    prompt: '波長 5.0 × 10⁻⁷ m の光子1個のエネルギー (6.63×10⁻³⁴ × 3.0×10⁸) ÷ (5.0×10⁻⁷) [J] の概算は？',
    choices: ['4.0 × 10⁻¹⁹ J', '4.0 × 10⁻²⁰ J', '4.0 × 10⁻¹⁸ J', '4.0 × 10⁻³³ J'],
    correctIndex: 0,
    explanation: '分子 ≈ 20×10⁻²⁶ = 2.0×10⁻²⁵、分母 5×10⁻⁷ ⇒ (2/5)×10⁻¹⁸ = 4.0 × 10⁻¹⁹ J！可視光の標準オーダー！',
  },
  {
    id: 'est6',
    subject: 'physics',
    tag: 'log₁₀(5) の変換と桁数',
    prompt: 'log₁₀(2) = 0.30 のとき、log₁₀(5) の値として正しいものは？',
    choices: ['0.50', '0.60', '0.70', '0.80'],
    correctIndex: 2,
    explanation: 'log₁₀(5) = log₁₀(10/2) = 1 - log₁₀(2) = 1 - 0.30 = 0.70！化学平衡・pH計算の必須テク！',
  },
];

export interface EstimationCallbacks {
  onFinish: (score: number, correct: number, total: number) => void;
  onMistake: (summary: string, subject: SubjectId) => void;
  onExplain?: (text: string) => void;
}

const TIME_LIMIT_SEC = 10.0;

export class EstimationRushController {
  private container: HTMLElement;
  private cb: EstimationCallbacks;
  private qIdx = 0;
  private score = 0;
  private correctCount = 0;
  private combo = 0;
  private timeLeft = TIME_LIMIT_SEC;
  private timerId: number | null = null;
  private answered = false;
  private feedback = '';
  private finished = false;

  constructor(container: HTMLElement, cb: EstimationCallbacks) {
    this.container = container;
    this.cb = cb;
    this.render();
    this.startTimer();
  }

  public destroy(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startTimer(): void {
    this.destroy();
    this.timeLeft = TIME_LIMIT_SEC;
    this.timerId = window.setInterval(() => {
      if (this.answered || this.finished) return;
      this.timeLeft = Math.max(0, Number((this.timeLeft - 0.1).toFixed(1)));
      const fill = this.container.querySelector<HTMLElement>('#est-timer-fill');
      const txt = this.container.querySelector<HTMLElement>('#est-timer-txt');
      if (fill) fill.style.width = `${(this.timeLeft / TIME_LIMIT_SEC) * 100}%`;
      if (txt) txt.textContent = `${this.timeLeft.toFixed(1)}s`;
      if (this.timeLeft <= 0) {
        this.handleTimeout();
      }
    }, 100);
  }

  private handleTimeout(): void {
    if (this.answered || this.finished) return;
    this.answered = true;
    this.combo = 0;
    this.destroy();
    const q = ESTIMATION_QUESTIONS[this.qIdx];
    audio.playQuizWrong();
    this.feedback = `<div class="quiz-feedback wrong">⏰ 時間切れ！ ${q.explanation}</div>`;
    this.cb.onMistake(`概算タイムアウト（${q.tag}）：${q.explanation}`, q.subject);
    this.cb.onExplain?.(q.explanation);
    this.render();
  }

  private reset(): void {
    this.qIdx = 0;
    this.score = 0;
    this.correctCount = 0;
    this.combo = 0;
    this.answered = false;
    this.feedback = '';
    this.finished = false;
    this.render();
    this.startTimer();
  }

  private answer(idx: number): void {
    if (this.answered || this.finished) return;
    this.answered = true;
    this.destroy();
    const q = ESTIMATION_QUESTIONS[this.qIdx];
    if (idx === q.correctIndex) {
      this.combo += 1;
      this.correctCount += 1;
      const speedBonus = Math.round(this.timeLeft * 1.2);
      const pts = 12 + speedBonus + this.combo * 2;
      this.score += pts;
      audio.playTargetHit();
      this.feedback = `<div class="quiz-feedback correct">⚡ 概算ヒット！（+${pts} pt / 残り ${this.timeLeft.toFixed(1)}s） ${q.explanation}</div>`;
    } else {
      this.combo = 0;
      audio.playQuizWrong();
      this.feedback = `<div class="quiz-feedback wrong">❌ 桁・概算ミス！ ${q.explanation}</div>`;
      this.cb.onMistake(`桁数・概算ミス（${q.tag}）：${q.explanation}`, q.subject);
    }
    this.cb.onExplain?.(q.explanation);
    this.render();
  }

  private render(): void {
    if (this.finished) {
      const rank = this.score >= 100 ? 'S' : this.score >= 80 ? 'A' : this.score >= 55 ? 'B' : 'C';
      this.container.innerHTML = `
        <div class="mini-game-card">
          <span class="pill-badge" style="background:#ea580c;">ESTIMATION RUSH COMPLETE</span>
          <h2>⚡ 桁数・概算トレーニング 完走！</h2>
          <div class="stats-grid">
            <div class="stat-card"><div class="label">総合スコア</div><div class="value">${this.score} pt</div></div>
            <div class="stat-card"><div class="label">正答数</div><div class="value" style="color:#16a34a;">${this.correctCount} / ${ESTIMATION_QUESTIONS.length}</div></div>
            <div class="stat-card"><div class="label">共通テスト概算ランク</div><div class="value" style="color:#ea580c;">${rank}</div></div>
          </div>
          <div class="btn-row" style="justify-content:center;">
            <button class="btn-primary" id="est-retry" style="background:#ea580c;">もう一度10秒概算に挑戦</button>
          </div>
        </div>
      `;
      this.container.querySelector('#est-retry')?.addEventListener('click', () => {
        audio.playClick();
        this.reset();
      });
      return;
    }

    const q = ESTIMATION_QUESTIONS[this.qIdx];
    const pct = Math.round((this.timeLeft / TIME_LIMIT_SEC) * 100);

    this.container.innerHTML = `
      <div class="mini-game-card">
        <div class="proof-top-bar">
          <span class="pill-badge ${q.subject === 'physics' ? 'phys' : 'chem'}">Q${this.qIdx + 1}/${ESTIMATION_QUESTIONS.length}・${q.tag}</span>
          <div class="btn-row">
            <span class="stat-chip">スコア <b>${this.score} pt</b></span>
            <span class="stat-chip combo">残り <b id="est-timer-txt">${this.timeLeft.toFixed(1)}s</b></span>
          </div>
        </div>

        <div class="dim-timer-track">
          <div class="dim-timer-fill" id="est-timer-fill" style="width:${pct}%;"></div>
        </div>

        <div class="quiz-question">${q.prompt}</div>

        <div class="sprint-choices-grid">
          ${q.choices
            .map((c, idx) => {
              let cls = 'quiz-choice-btn';
              if (this.answered && idx === q.correctIndex) cls += ' correct';
              return `<button class="${cls}" data-est-idx="${idx}" ${this.answered ? 'disabled' : ''}>${c}</button>`;
            })
            .join('')}
        </div>

        ${this.feedback}

        ${
          this.answered
            ? `<div class="modal-actions"><button class="btn-primary" id="est-next" style="background:#ea580c;">${
                this.qIdx + 1 < ESTIMATION_QUESTIONS.length ? '次の概算へ →' : '結果を見る →'
              }</button></div>`
            : ''
        }
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>('[data-est-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.answer(Number(btn.dataset.estIdx)));
    });

    this.container.querySelector('#est-next')?.addEventListener('click', () => {
      audio.playClick();
      if (this.qIdx + 1 < ESTIMATION_QUESTIONS.length) {
        this.qIdx += 1;
        this.answered = false;
        this.feedback = '';
        this.render();
        this.startTimer();
      } else {
        this.finished = true;
        this.destroy();
        audio.playStageClear();
        this.cb.onFinish(this.score, this.correctCount, ESTIMATION_QUESTIONS.length);
        this.render();
      }
    });
  }
}
