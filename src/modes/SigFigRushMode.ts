import { audio } from '../audio';
import { SubjectId } from '../types';

interface SigFigQuestion {
  id: string;
  subject: SubjectId;
  tag: string;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const SIGFIG_QUESTIONS: SigFigQuestion[] = [
  {
    id: 'sf1',
    subject: 'physics',
    tag: '有効数字の乗算',
    prompt: '2.5 m/s × 3.14 s の計算結果を、適切な有効数字で答えよ。',
    choices: ['7.85 m', '7.9 m', '7.8 m', '8 m'],
    correctIndex: 1,
    explanation: '2.5（2桁）× 3.14（3桁）= 7.85。最小の有効数字2桁に丸めると 7.9 m！',
  },
  {
    id: 'sf2',
    subject: 'physics',
    tag: '二項近似 (1+x)^n ≈ 1+nx',
    prompt: '|x| ≪ 1 のとき、√(1 + x) の一次近似式として正しいものは？',
    choices: ['1 + x', '1 + x/2', '1 - x/2', '1 + 2x'],
    correctIndex: 1,
    explanation: '√(1 + x) = (1 + x)^(1/2) ≈ 1 + (1/2)x！ヤングの実験や万有引力の近似で超頻出。',
  },
  {
    id: 'sf3',
    subject: 'chemistry',
    tag: '有効数字の桁数判定',
    prompt: '測定値 0.0450 mol の有効数字は何桁か？',
    choices: ['2桁', '3桁', '4桁', '5桁'],
    correctIndex: 1,
    explanation: '左側の「0.0」は位取りのゼロで含めないが、末尾の「0」は有効！よって 4, 5, 0 の3桁（4.50×10⁻²）。',
  },
  {
    id: 'sf4',
    subject: 'physics',
    tag: '微小角近似',
    prompt: 'θ ≪ 1 [rad] のとき、単振り子や光の干渉で用いる近似として正しい組み合わせは？',
    choices: ['sinθ ≈ θ , tanθ ≈ θ', 'sinθ ≈ 1 , cosθ ≈ θ', 'sinθ ≈ θ² , cosθ ≈ 1-θ', 'tanθ ≈ 1/θ , sinθ ≈ θ'],
    correctIndex: 0,
    explanation: '微小角（ラジアン）では sinθ ≈ tanθ ≈ θ、cosθ ≈ 1 − θ²/2 が成り立つ！',
  },
  {
    id: 'sf5',
    subject: 'chemistry',
    tag: '有効数字の加減算',
    prompt: '12.4 g + 0.35 g の計算結果を有効数字を考慮して表すと？',
    choices: ['12.75 g', '12.8 g', '13 g', '12.7 g'],
    correctIndex: 1,
    explanation: '足し算・引き算は「末位（小数点以下の桁数）が最も大きい位」に揃える！12.4（小数第1位）に合わせ 12.75 → 12.8 g。',
  },
  {
    id: 'sf6',
    subject: 'physics',
    tag: '逆数の一次近似',
    prompt: '|x| ≪ 1 のとき、ドップラー効果などで使う 1 / (1 - x) の一次近似は？',
    choices: ['1 - x', '1 + x', '1 + 2x', '1 - x²'],
    correctIndex: 1,
    explanation: '1 / (1 - x) = (1 - x)⁻¹ ≈ 1 - (-1)x = 1 + x！',
  },
];

export interface SigFigCallbacks {
  onFinish: (score: number, correct: number, total: number) => void;
  onMistake: (summary: string, subject: SubjectId) => void;
}

export class SigFigRushController {
  private container: HTMLElement;
  private cb: SigFigCallbacks;
  private qIdx = 0;
  private score = 0;
  private correctCount = 0;
  private combo = 0;
  private answered = false;
  private feedback = '';
  private finished = false;

  constructor(container: HTMLElement, cb: SigFigCallbacks) {
    this.container = container;
    this.cb = cb;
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
  }

  private answer(idx: number): void {
    if (this.answered || this.finished) return;
    this.answered = true;
    const q = SIGFIG_QUESTIONS[this.qIdx];
    if (idx === q.correctIndex) {
      this.combo += 1;
      this.correctCount += 1;
      const pts = 15 + this.combo * 3;
      this.score += pts;
      audio.playTargetHit();
      this.feedback = `<div class="quiz-feedback correct">💥 バリア破壊！（+${pts} pt / ${this.combo}コンボ） ${q.explanation}</div>`;
    } else {
      this.combo = 0;
      audio.playQuizWrong();
      this.feedback = `<div class="quiz-feedback wrong">🛡 バリア弾かれた！ ${q.explanation}</div>`;
      this.cb.onMistake(`有効数字・近似ミス（${q.tag}）：${q.explanation}`, q.subject);
    }
    this.render();
  }

  private render(): void {
    if (this.finished) {
      this.container.innerHTML = `
        <div class="mini-game-card">
          <span class="pill-badge phys">SIG-FIG & APPROX RUSH COMPLETE</span>
          <h2>🔢 有効数字・近似計算ラッシュ 突破！</h2>
          <div class="stats-grid">
            <div class="stat-card"><div class="label">総合スコア</div><div class="value">${this.score} pt</div></div>
            <div class="stat-card"><div class="label">バリア破壊数</div><div class="value" style="color:#16a34a;">${this.correctCount} / ${SIGFIG_QUESTIONS.length}</div></div>
            <div class="stat-card"><div class="label">評価</div><div class="value" style="color:#2563eb;">${this.score >= 95 ? 'S' : this.score >= 70 ? 'A' : 'B'}</div></div>
          </div>
          <div class="btn-row" style="justify-content:center;">
            <button class="btn-primary" id="sf-retry">もう一度ラッシュに挑戦</button>
          </div>
        </div>
      `;
      this.container.querySelector('#sf-retry')?.addEventListener('click', () => {
        audio.playClick();
        this.reset();
      });
      return;
    }

    const q = SIGFIG_QUESTIONS[this.qIdx];
    const barriersHtml = SIGFIG_QUESTIONS.map((_, i) => {
      const cls = i < this.qIdx ? 'broken' : i === this.qIdx ? 'current' : 'locked';
      return `<div class="sf-barrier ${cls}">B${i + 1}</div>`;
    }).join('');

    this.container.innerHTML = `
      <div class="mini-game-card">
        <div class="proof-top-bar">
          <span class="pill-badge ${q.subject === 'physics' ? 'phys' : 'chem'}">BARRIER ${this.qIdx + 1}/${SIGFIG_QUESTIONS.length}・${q.tag}</span>
          <span class="stat-chip">スコア <b>${this.score} pt</b></span>
          <span class="stat-chip combo">連続破壊 <b>${this.combo}</b></span>
        </div>

        <div class="sf-barrier-row">${barriersHtml}</div>

        <div class="quiz-question">${q.prompt}</div>

        <div class="sprint-choices-grid">
          ${q.choices
            .map((c, idx) => {
              let cls = 'quiz-choice-btn';
              if (this.answered && idx === q.correctIndex) cls += ' correct';
              return `<button class="${cls}" data-sf-idx="${idx}" ${this.answered ? 'disabled' : ''}>${c}</button>`;
            })
            .join('')}
        </div>

        ${this.feedback}

        ${
          this.answered
            ? `<div class="modal-actions"><button class="btn-primary" id="sf-next">${
                this.qIdx + 1 < SIGFIG_QUESTIONS.length ? '次のバリアへ →' : '結果を見る →'
              }</button></div>`
            : ''
        }
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>('[data-sf-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.answer(Number(btn.dataset.sfIdx)));
    });
    this.container.querySelector('#sf-next')?.addEventListener('click', () => {
      audio.playClick();
      if (this.qIdx + 1 < SIGFIG_QUESTIONS.length) {
        this.qIdx += 1;
        this.answered = false;
        this.feedback = '';
        this.render();
      } else {
        this.finished = true;
        audio.playStageClear();
        this.cb.onFinish(this.score, this.correctCount, SIGFIG_QUESTIONS.length);
        this.render();
      }
    });
  }
}
