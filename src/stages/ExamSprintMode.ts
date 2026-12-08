import { audio } from '../audio';
import { RunSummaryData } from '../types';
import { PhysicsStage, StageCallbacks, drawCyberGrid } from './StageBase';

interface SprintQuestion {
  id: string;
  subject: 'physics' | 'chemistry';
  unit: string;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: number;
  drawVisual: (ctx: CanvasRenderingContext2D, w: number, h: number, pulse: number) => void;
}

const SPRINT_POOL: SprintQuestion[] = [
  {
    id: 'sp_vt',
    subject: 'physics',
    unit: '物理・力学',
    prompt: 'v-tグラフで t=0(v=4 m/s) から t=4 s(v=14 m/s) まで等加速度運動した。加速度 a と移動距離 x は？',
    choices: ['a = 2.5 m/s² , x = 36 m', 'a = 4.0 m/s² , x = 28 m', 'a = 2.5 m/s² , x = 20 m', 'a = 3.5 m/s² , x = 36 m'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const x0 = w * 0.16, y0 = h * 0.78, x1 = w * 0.84, y1 = h * 0.22;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      const px0 = x0, py0 = y0 - (y0 - y1) * 0.25;
      const px1 = x0 + (x1 - x0) * 0.72, py1 = y0 - (y0 - y1) * 0.82;
      ctx.fillStyle = 'rgba(37, 99, 235, 0.15)';
      ctx.beginPath(); ctx.moveTo(px0, y0); ctx.lineTo(px0, py0); ctx.lineTo(px1, py1); ctx.lineTo(px1, y0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '700 13px "Chakra Petch", sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('14', x0 - 8, py1 + 4); ctx.fillText('4', x0 - 8, py0 + 4); ctx.fillText('v[m/s]', x0 - 6, y1 - 6);
      ctx.textAlign = 'center'; ctx.fillText('0', x0, y0 + 18); ctx.fillText('4 s', px1, y0 + 18);
      ctx.fillStyle = '#1d4ed8'; ctx.fillText('面積 = 移動距離 x', (px0 + px1) / 2, y0 - 22);
    },
  },
  {
    id: 'sp_pv',
    subject: 'physics',
    unit: '物理・熱力学',
    prompt: 'P-Vグラフの長方形サイクル（P: 1.5〜3.5×10⁵ Pa，V: 1.0〜4.0 m³）で気体が外部にする正味の仕事 W は？',
    choices: ['6.0 × 10⁵ J', '3.0 × 10⁵ J', '10.5 × 10⁵ J', '4.5 × 10⁵ J'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const x0 = w * 0.18, y0 = h * 0.8, x1 = w * 0.82, y1 = h * 0.2;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      const rx = x0 + (x1 - x0) * 0.2, ry = y1 + (y0 - y1) * 0.18;
      const rw = (x1 - x0) * 0.56, rh = (y0 - y1) * 0.48;
      ctx.fillStyle = 'rgba(234, 88, 12, 0.16)'; ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 3;
      ctx.fillRect(rx, ry, rw, rh); ctx.strokeRect(rx, ry, rw, rh);
      ctx.fillStyle = '#0f172a'; ctx.font = '700 12px "Chakra Petch", sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('3.5', x0 - 8, ry + 4); ctx.fillText('1.5', x0 - 8, ry + rh + 4);
      ctx.textAlign = 'center'; ctx.fillText('1.0 m³', rx, y0 + 18); ctx.fillText('4.0 m³', rx + rw, y0 + 18);
      ctx.fillStyle = '#c2410c'; ctx.font = '700 14px "Chakra Petch", sans-serif';
      ctx.fillText('時計回り ↻  W = ΔP×ΔV', rx + rw / 2, ry + rh / 2 + 5);
    },
  },
  {
    id: 'sp_bridge',
    subject: 'physics',
    unit: '物理・電磁気',
    prompt: 'ホイートストンブリッジで R1=10Ω, R2=20Ω, R3=15Ω のとき、検流計 G=0 になる平衡抵抗 Rx は？',
    choices: ['30 Ω', '7.5 Ω', '25 Ω', '45 Ω'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const cx = w * 0.5, cy = h * 0.52, dx = Math.min(w * 0.22, 130), dy = h * 0.3;
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy - dy); ctx.lineTo(cx - dx, cy); ctx.lineTo(cx, cy + dy); ctx.lineTo(cx + dx, cy); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - dx, cy); ctx.lineTo(cx + dx, cy); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4ade80'; ctx.font = '700 13px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('G=0', cx, cy + 5);
      ctx.fillStyle = '#0f172a'; ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.fillText('R1=10Ω', cx - dx * 0.62, cy - dy * 0.58);
      ctx.fillText('R3=15Ω', cx + dx * 0.62, cy - dy * 0.58);
      ctx.fillText('R2=20Ω', cx - dx * 0.62, cy + dy * 0.68);
      ctx.fillStyle = '#2563eb'; ctx.fillText('Rx = ? Ω', cx + dx * 0.62, cy + dy * 0.68);
    },
  },
  {
    id: 'sp_rlc',
    subject: 'physics',
    unit: '物理・電磁気',
    prompt: 'RLC直列交流回路の I-f 共振曲線でピークが 50 Hz にある。共振時のインピーダンス Z はどうなる？',
    choices: ['最小になり Z = R', '最大になり Z = ∞', 'リアクタンス ωL = 0 になる', 'コンデンサー電圧が 0 になる'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const x0 = w * 0.16, y0 = h * 0.8, x1 = w * 0.84, y1 = h * 0.2;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const f = (i / 80) * 100;
        const val = 1 / Math.sqrt(1 + Math.pow((f - 50) / 11, 2));
        const px = x0 + (i / 80) * (x1 - x0);
        const py = y0 - val * (y0 - y1) * 0.9;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      const peakX = (x0 + x1) / 2;
      ctx.strokeStyle = '#ea580c'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(peakX, y1 + 10); ctx.lineTo(peakX, y0); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#c2410c'; ctx.font = '700 13px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('共振点 f0 = 50 Hz', peakX, y0 + 18);
    },
  },
  {
    id: 'sp_young',
    subject: 'physics',
    unit: '物理・波動',
    prompt: 'ヤングの実験（明線間隔 Δx = Lλ/d）で、スリット間隔 d を半分にすると明線間隔 Δx は何倍になる？',
    choices: ['2倍に広がる', '1/2倍に狭まる', '4倍に広がる', '変化しない'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const sx = w * 0.28, scX = w * 0.76;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx, h * 0.18); ctx.lineTo(sx, h * 0.42); ctx.moveTo(sx, h * 0.48); ctx.lineTo(sx, h * 0.52); ctx.moveTo(sx, h * 0.58); ctx.lineTo(sx, h * 0.82); ctx.stroke();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(scX, h * 0.16); ctx.lineTo(scX, h * 0.84); ctx.stroke();
      for (const dy of [-48, -24, 0, 24, 48]) {
        ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.arc(scX, h * 0.5 + dy, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#1d4ed8'; ctx.font = '700 14px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Δx = Lλ / d  （d → ½d のとき？）', w * 0.52, h * 0.88);
    },
  },
  {
    id: 'sp_ph',
    subject: 'chemistry',
    unit: '化学・理論',
    prompt: '未知の HCl 10.0 mL に 0.10 mol/L NaOH を滴下し、12.0 mL でpHジャンプが起きた。HCl の濃度は？',
    choices: ['0.12 mol/L', '0.10 mol/L', '0.24 mol/L', '0.08 mol/L'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const x0 = w * 0.16, y0 = h * 0.8, x1 = w * 0.84, y1 = h * 0.2;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.strokeStyle = '#0d9488'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const v = (i / 80) * 20;
        const diff = 1.2 - 0.1 * v;
        const ph = Math.abs(diff) < 0.004 ? 7 : diff > 0 ? Math.max(1, -Math.log10(diff / (10 + v))) : Math.min(13, 14 + Math.log10(-diff / (10 + v)));
        const px = x0 + (v / 20) * (x1 - x0);
        const py = y0 - (ph / 14) * (y0 - y1);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      const jx = x0 + (12 / 20) * (x1 - x0);
      ctx.fillStyle = '#ec4899'; ctx.beginPath(); ctx.arc(jx, (y0 + y1) / 2, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#be185d'; ctx.font = '700 13px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('変曲点 = 12.0 mL', jx, y0 + 18);
    },
  },
  {
    id: 'sp_hess',
    subject: 'chemistry',
    unit: '化学・理論',
    prompt: 'C→CO₂ (ΔH₁ = -394 kJ/mol)，CO→CO₂ (ΔH₂ = -283 kJ/mol) のとき、C + ½O₂ → CO の反応エンタルピー ΔH は？',
    choices: ['-111 kJ/mol（発熱）', '+111 kJ/mol（吸熱）', '-677 kJ/mol（発熱）', '+283 kJ/mol（吸熱）'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * 0.18, h * 0.26); ctx.lineTo(w * 0.5, h * 0.26); ctx.stroke();
      ctx.strokeStyle = '#0d9488'; ctx.beginPath(); ctx.moveTo(w * 0.52, h * 0.48); ctx.lineTo(w * 0.84, h * 0.48); ctx.stroke();
      ctx.strokeStyle = '#2563eb'; ctx.beginPath(); ctx.moveTo(w * 0.28, h * 0.78); ctx.lineTo(w * 0.84, h * 0.78); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '700 13px "Chakra Petch", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('C + O₂', w * 0.18, h * 0.22);
      ctx.fillStyle = '#0f766e'; ctx.fillText('CO + ½O₂  (ΔH = ?)', w * 0.52, h * 0.43);
      ctx.fillStyle = '#1d4ed8'; ctx.fillText('CO₂  (ΔH₁ = -394 / ΔH₂ = -283 kJ/mol)', w * 0.28, h * 0.88);
    },
  },
  {
    id: 'sp_metal',
    subject: 'chemistry',
    unit: '化学・無機',
    prompt: 'Ag⁺, Cu²⁺, Fe³⁺, Zn²⁺ の混合溶液に HCl を加えたときに生じる白色沈殿と、過剰 NH₃ で錯イオンになる組み合わせは？',
    choices: ['AgCl↓(白) ／ [Ag(NH₃)₂]⁺', 'CuCl₂↓(白) ／ [Cu(NH₃)₄]²⁺', 'FeCl₃↓(赤褐) ／ [Fe(NH₃)₆]³⁺', 'ZnCl₂↓(白) ／ [Zn(OH)₄]²⁻'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      const boxes = [
        { x: w * 0.2, label: 'Ag⁺ + Cl⁻', sub: '白色沈殿↓', col: '#0d9488' },
        { x: w * 0.5, label: '+ 過剰 NH₃', sub: '錯イオン再溶解', col: '#2563eb' },
        { x: w * 0.8, label: '18族＝貴ガス', sub: '新課程チェック', col: '#ea580c' },
      ];
      for (const b of boxes) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = b.col; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(b.x - 74, h * 0.34, 148, 68, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = b.col; ctx.font = '700 14px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(b.label, b.x, h * 0.48);
        ctx.fillStyle = '#475569'; ctx.font = '700 12px "Chakra Petch", sans-serif';
        ctx.fillText(b.sub, b.x, h * 0.62);
      }
    },
  },
  {
    id: 'sp_aromatic',
    subject: 'chemistry',
    unit: '化学・有機',
    prompt: '安息香酸とフェノールのエーテル混合液から「安息香酸だけ」を水層へ抽出する最初の試薬は？',
    choices: ['NaHCO₃ 水溶液', 'NaOH 水溶液', '希塩酸 HCl', '純水 H₂O'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      ctx.fillStyle = '#f0fdfa'; ctx.strokeStyle = '#0d9488'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(w * 0.2, h * 0.24, w * 0.6, h * 0.54, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '700 16px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('酸の強さ序列', w * 0.5, h * 0.42);
      ctx.fillStyle = '#0f766e'; ctx.font = '700 17px "Chakra Petch", sans-serif';
      ctx.fillText('カルボン酸  ＞  炭酸(H₂CO₃)  ＞  フェノール', w * 0.5, h * 0.6);
    },
  },
  {
    id: 'sp_gas',
    subject: 'chemistry',
    unit: '化学・無機',
    prompt: 'アンモニア NH₃ の捕集法と乾燥剤の正しい組み合わせはどれ？',
    choices: ['上方置換 ／ ソーダ石灰', '下方置換 ／ 濃硫酸', '水上置換 ／ 塩化カルシウム', '上方置換 ／ 濃硫酸'],
    correctIndex: 0,
    drawVisual(ctx, w, h) {
      ctx.fillStyle = '#eff6ff'; ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(w * 0.22, h * 0.24, w * 0.56, h * 0.54, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1d4ed8'; ctx.font = '700 18px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('NH₃（アンモニア）の性質', w * 0.5, h * 0.44);
      ctx.fillStyle = '#334155'; ctx.font = '700 14px "Chakra Petch", sans-serif';
      ctx.fillText('塩基性気体 ・ 空気より軽い ・ 水に極めて溶けやすい', w * 0.5, h * 0.62);
    },
  },
];

const TOTAL_QUESTIONS = 5;
const TIME_LIMIT_SEC = 60.0;

export class ExamSprintMode implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;
  private onFinish: (summary: RunSummaryData, answeredTotal: number, answeredCorrect: number) => void;

  private questions: SprintQuestion[] = [];
  private qIndex = 0;
  private timeLeft = TIME_LIMIT_SEC;
  private qElapsed = 0;
  private score = 0;
  private speedBonusTotal = 0;
  private correctCount = 0;
  private answeredCount = 0;
  private finished = false;
  private lockUntil = 0;
  private pulse = 0;
  private lastFeedback: { ok: boolean; text: string } | null = null;
  private shuffledOrder: number[] = [0, 1, 2, 3];

  constructor(onFinish: (summary: RunSummaryData, answeredTotal: number, answeredCorrect: number) => void) {
    this.onFinish = onFinish;
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.questions = this.pickFiveQuestions();
    this.qIndex = 0;
    this.timeLeft = TIME_LIMIT_SEC;
    this.qElapsed = 0;
    this.score = 0;
    this.speedBonusTotal = 0;
    this.correctCount = 0;
    this.answeredCount = 0;
    this.finished = false;
    this.lockUntil = 0;
    this.lastFeedback = null;
    this.prepareChoiceOrder();
    this.renderControls();
  }

  private pickFiveQuestions(): SprintQuestion[] {
    const phys = SPRINT_POOL.filter((q) => q.subject === 'physics').sort(() => Math.random() - 0.5);
    const chem = SPRINT_POOL.filter((q) => q.subject === 'chemistry').sort(() => Math.random() - 0.5);
    return [...phys.slice(0, 3), ...chem.slice(0, 2)].sort(() => Math.random() - 0.5);
  }

  private prepareChoiceOrder(): void {
    this.shuffledOrder = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    this.qElapsed = 0;
  }

  private renderControls(): void {
    const q = this.questions[this.qIndex];
    if (!q || this.finished) {
      this.controlsHost.innerHTML = '';
      return;
    }

    const labels = ['①', '②', '③', '④'];
    const choiceButtons = this.shuffledOrder
      .map((origIdx, displayIdx) => {
        return `<button class="btn-secondary sprint-choice-btn" data-orig="${origIdx}" style="text-align:left; padding:10px 12px; font-size:13px;">${labels[displayIdx]} ${q.choices[origIdx]}</button>`;
      })
      .join('');

    this.controlsHost.innerHTML = `
      <div class="control-box" style="grid-column: 1 / -1;">
        <div class="control-label-row">
          <span>Q${this.qIndex + 1} / ${TOTAL_QUESTIONS}【${q.unit}】 ${q.prompt}</span>
          <span class="control-val" style="color:#c2410c; background:#fff7ed;">予想スコア ${this.score} 点</span>
        </div>
        <div class="sprint-choices-grid" id="sprint-choices">
          ${choiceButtons}
        </div>
      </div>
    `;

    this.controlsHost.querySelectorAll<HTMLButtonElement>('.sprint-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.finished || this.lockUntil > 0) return;
        const orig = Number(btn.dataset.orig);
        this.handleAnswer(orig);
      });
    });
  }

  private handleAnswer(chosenOrigIdx: number): void {
    const q = this.questions[this.qIndex];
    if (!q) return;
    this.answeredCount += 1;
    const isCorrect = chosenOrigIdx === q.correctIndex;

    if (isCorrect) {
      const speedBonus = Math.max(0, Math.min(5, Math.round(5 - this.qElapsed * 0.5)));
      const gained = 15 + speedBonus;
      this.score = Math.min(100, this.score + gained);
      this.speedBonusTotal += speedBonus;
      this.correctCount += 1;
      audio.playQuizCorrect();
      this.lastFeedback = { ok: true, text: `正解！ +${gained}点（スピードボーナス +${speedBonus}）` };
      this.cb.showToast(this.lastFeedback.text, 'success', 900);
    } else {
      audio.playQuizWrong();
      this.lastFeedback = { ok: false, text: `不正解！正解は「${q.choices[q.correctIndex]}」` };
      this.cb.showToast(this.lastFeedback.text, 'fail', 1100);
    }

    this.lockUntil = 0.55;
  }

  private finishSprint(): void {
    if (this.finished) return;
    this.finished = true;
    audio.playStageClear();
    const summary: RunSummaryData = {
      mode: 'sprint',
      sprintScore: this.score,
      sprintCorrect: this.correctCount,
      sprintTotal: TOTAL_QUESTIONS,
      sprintSpeedBonus: this.speedBonusTotal,
      sprintTimeLeft: Math.max(0, Number(this.timeLeft.toFixed(1))),
    };
    this.onFinish(summary, this.answeredCount, this.correctCount);
  }

  public update(dt: number): void {
    this.pulse += dt;
    if (this.finished) return;

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.qElapsed += dt;

    if (this.lockUntil > 0) {
      this.lockUntil -= dt;
      if (this.lockUntil <= 0) {
        this.lockUntil = 0;
        this.lastFeedback = null;
        this.qIndex += 1;
        if (this.qIndex >= TOTAL_QUESTIONS) {
          this.finishSprint();
          return;
        }
        this.prepareChoiceOrder();
        this.renderControls();
      }
    }

    if (this.timeLeft <= 0) {
      this.finishSprint();
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);

    // Top HUD bar inside canvas: Countdown timer + Progress
    const urgent = this.timeLeft <= 10;
    const warn = this.timeLeft <= 20;
    const barColor = urgent ? '#dc2626' : warn ? '#ea580c' : '#2563eb';
    const frac = Math.max(0, Math.min(1, this.timeLeft / TIME_LIMIT_SEC));

    ctx.save();
    // Timer track
    const tx = 20, ty = 14, tw = w - 40, th = 12;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 6);
    ctx.fill();

    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw * frac, th, 6);
    ctx.fill();

    // Timer & Q counter text
    ctx.fillStyle = urgent ? '#dc2626' : '#0f172a';
    ctx.font = '700 16px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`⏱ 残り ${this.timeLeft.toFixed(1)} 秒`, 22, 48);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#334155';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(`共通テスト60秒タイムアタック  [ 第 ${Math.min(this.qIndex + 1, TOTAL_QUESTIONS)} / ${TOTAL_QUESTIONS} 問 ]`, w / 2, 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ea580c';
    ctx.font = '700 15px "Chakra Petch", sans-serif';
    ctx.fillText(`予想スコア ${this.score} / 100点`, w - 22, 48);

    // Active question diagram
    const q = this.questions[this.qIndex];
    if (q) {
      ctx.save();
      ctx.translate(0, 26);
      q.drawVisual(ctx, w, h - 26, this.pulse);
      ctx.restore();
    }

    // Brief answer flash overlay
    if (this.lastFeedback) {
      ctx.fillStyle = this.lastFeedback.ok ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  public unmount(): void {
    this.finished = true;
  }

  public getDebugState(): Record<string, unknown> {
    return {
      qIndex: this.qIndex,
      timeLeft: Number(this.timeLeft.toFixed(1)),
      score: this.score,
      correctCount: this.correctCount,
      finished: this.finished,
    };
  }
}
