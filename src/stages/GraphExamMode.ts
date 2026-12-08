import { audio } from '../audio';
import {
  PhysicsStage,
  StageCallbacks,
  drawCyberGrid,
} from './StageBase';

export interface GraphProblem {
  id: string;
  subject: 'physics' | 'chemistry';
  unit: string;
  title: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  evalY: (x: number) => number;
  highlightType: 'slope' | 'area' | 'inflection' | 'peak' | 'intercept';
  highlightX1: number;
  highlightX2: number;
  question: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const GRAPH_EXAM_PROBLEMS: GraphProblem[] = [
  {
    id: 'g_phys_vt',
    subject: 'physics',
    unit: '物理・力学',
    title: 'v-tグラフ：傾き(加速度)と面積(変位)',
    xLabel: '時間 t [s]',
    yLabel: '速度 v [m/s]',
    xMin: 0,
    xMax: 6,
    yMin: 0,
    yMax: 20,
    evalY: (t) => 4 + 2.5 * t,
    highlightType: 'slope',
    highlightX1: 0,
    highlightX2: 4,
    question: 'グラフの傾きから加速度 a [m/s²] を求め、さらに t = 0〜4 s の移動距離（面積）を求めよ。',
    choices: [
      'A: a = 2.5 m/s² ／ 距離 = 36 m',
      'B: a = 4.0 m/s² ／ 距離 = 24 m',
      'C: a = 2.0 m/s² ／ 距離 = 40 m',
      'D: a = 2.5 m/s² ／ 距離 = 20 m',
    ],
    correctIndex: 0,
    explanation: '傾き a = (14 - 4) / (4 - 0) = 2.5 m/s²。台形の面積は (4 + 14) × 4 / 2 = 36 m です。',
  },
  {
    id: 'g_phys_pv',
    subject: 'physics',
    unit: '物理・熱力学',
    title: 'P-Vグラフ：1サイクルの正味の仕事',
    xLabel: '体積 V [m³]',
    yLabel: '圧力 P [×10⁵ Pa]',
    xMin: 0,
    xMax: 5,
    yMin: 0,
    yMax: 5,
    evalY: (v) => (v >= 1 && v <= 4 ? 3.5 : 1.5),
    highlightType: 'area',
    highlightX1: 1,
    highlightX2: 4,
    question: 'P = 1.5×10⁵ Pa 〜 3.5×10⁵ Pa、V = 1.0 m³ 〜 4.0 m³ の時計回り長方形サイクルで、気体が外部にする正味の仕事 W は？',
    choices: [
      'A: 6.0 × 10⁵ J',
      'B: 3.0 × 10⁵ J',
      'C: 10.5 × 10⁵ J',
      'D: 4.5 × 10⁵ J',
    ],
    correctIndex: 0,
    explanation: 'P-Vグラフで囲まれた面積が正味の仕事 W = ΔP × ΔV = (3.5 - 1.5)×10⁵ × (4.0 - 1.0) = 6.0×10⁵ J です。',
  },
  {
    id: 'g_phys_rlc',
    subject: 'physics',
    unit: '物理・電磁気',
    title: 'RLC共振曲線（I-fグラフ）：共振周波数の読み取り',
    xLabel: '周波数 f [Hz]',
    yLabel: '電流実効値 I [A]',
    xMin: 0,
    xMax: 100,
    yMin: 0,
    yMax: 10,
    evalY: (f) => 8.5 / Math.sqrt(1 + Math.pow((f - 50) / 10, 2)),
    highlightType: 'peak',
    highlightX1: 50,
    highlightX2: 50,
    question: 'RLC直列回路の電流ピーク（共振点）から読み取れる共振周波数 f0 と、そのときのインピーダンス Z の関係は？',
    choices: [
      'A: f0 = 50 Hz ／ インピーダンス Z は最小(= R)',
      'B: f0 = 85 Hz ／ インピーダンス Z は最大',
      'C: f0 = 50 Hz ／ リアクタンス ωL = 0',
      'D: f0 = 25 Hz ／ インピーダンス Z は最小(= R)',
    ],
    correctIndex: 0,
    explanation: 'グラフのピーク位置より f0 = 50 Hz。共振時は ωL = 1/(ωC) で打ち消し合い Z = R（最小）となります。',
  },
  {
    id: 'g_chem_ph',
    subject: 'chemistry',
    unit: '化学・理論',
    title: '中和滴定 pH曲線：変曲点（中和点）の読み取り',
    xLabel: 'NaOH(0.10 mol/L) 滴下量 [mL]',
    yLabel: 'pH',
    xMin: 0,
    xMax: 20,
    yMin: 0,
    yMax: 14,
    evalY: (v) => {
      const diff = 1.2 - 0.1 * v;
      if (Math.abs(diff) < 0.002) return 7.0;
      return diff > 0 ? Math.max(1.0, -Math.log10(diff / (10 + v))) : Math.min(13.0, 14 + Math.log10(-diff / (10 + v)));
    },
    highlightType: 'inflection',
    highlightX1: 12,
    highlightX2: 12,
    question: '未知濃度の HCl 10.0 mL に 0.10 mol/L NaOH を滴下した。pHジャンプの変曲点から HCl のモル濃度を求めよ。',
    choices: [
      'A: 0.12 mol/L',
      'B: 0.10 mol/L',
      'C: 0.24 mol/L',
      'D: 0.06 mol/L',
    ],
    correctIndex: 0,
    explanation: 'グラフの変曲点（pHジャンプ）は 12.0 mL。1×c×10.0 = 1×0.10×12.0 より c = 0.12 mol/L です。',
  },
  {
    id: 'g_chem_rate',
    subject: 'chemistry',
    unit: '化学・理論',
    title: '反応速度 c-tグラフ：平均反応速度の算出',
    xLabel: '時間 t [s]',
    yLabel: '反応物濃度 [A] [mol/L]',
    xMin: 0,
    xMax: 40,
    yMin: 0,
    yMax: 1.0,
    evalY: (t) => 0.8 * Math.exp(-t / 28.85), // At t=0: 0.80, at t=20: 0.40
    highlightType: 'slope',
    highlightX1: 0,
    highlightX2: 20,
    question: 't = 0 s ([A]=0.80 mol/L) から半減期 t = 20 s ([A]=0.40 mol/L) までの平均反応速度 v = -Δ[A]/Δt は？',
    choices: [
      'A: 0.020 mol/(L·s)',
      'B: 0.040 mol/(L·s)',
      'C: 0.010 mol/(L·s)',
      'D: 0.20 mol/(L·s)',
    ],
    correctIndex: 0,
    explanation: '平均反応速度 v = -(0.40 - 0.80) / (20 - 0) = 0.40 / 20 = 0.020 mol/(L·s) です。',
  },
];

export class GraphExamMode implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private problemIdx = 0;
  private probeX = 0;
  private answered = false;
  private lastCorrect = false;
  private scoreCount = 0;
  private onAnswerRecord?: (isCorrect: boolean) => void;

  constructor(onAnswerRecord?: (isCorrect: boolean) => void) {
    this.onAnswerRecord = onAnswerRecord;
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.problemIdx = 0;
    this.scoreCount = 0;
    this.selectProblem(0);
  }

  private selectProblem(idx: number): void {
    this.problemIdx = idx;
    const p = GRAPH_EXAM_PROBLEMS[idx];
    this.probeX = (p.xMin + p.xMax) / 2;
    this.answered = false;
    this.lastCorrect = false;
    this.renderControls();
  }

  private submitChoice(choiceIdx: number): void {
    if (this.answered) return;
    const p = GRAPH_EXAM_PROBLEMS[this.problemIdx];
    this.answered = true;
    this.lastCorrect = choiceIdx === p.correctIndex;
    this.onAnswerRecord?.(this.lastCorrect);

    if (this.lastCorrect) {
      this.scoreCount++;
      audio.playQuizCorrect();
      this.cb.showToast(`正解！ ${p.explanation}`, 'success', 3400);
    } else {
      audio.playQuizWrong();
      this.cb.showToast(`不正解… ${p.explanation}`, 'fail', 3400);
    }
    this.renderControls();
  }

  private renderControls(): void {
    const p = GRAPH_EXAM_PROBLEMS[this.problemIdx];
    const yVal = p.evalY(this.probeX);

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>グラフ読み取りカーソル（傾き・変曲点を確認）</span>
          <span class="control-val" id="ge-readout">x=${this.probeX.toFixed(1)}, y=${yVal.toFixed(2)}</span>
        </div>
        <input type="range" class="cyber-slider" id="ge-probe" min="${p.xMin}" max="${p.xMax}" step="${(p.xMax - p.xMin) / 40}" value="${this.probeX}" />
        <div class="btn-row">
          ${GRAPH_EXAM_PROBLEMS.map(
            (pr, i) =>
              `<button class="btn-secondary ${i === this.problemIdx ? 'active' : ''}" data-pidx="${i}">Q${i + 1}: ${pr.unit}</button>`
          ).join('')}
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>${p.question}</span>
        </div>
        <div class="btn-row">
          ${p.choices
            .map((c, idx) => {
              let extra = '';
              if (this.answered) {
                if (idx === p.correctIndex) extra = 'style="background:#dcfce7;border-color:#16a34a;color:#14532d;"';
                else extra = 'style="opacity:0.65;"';
              }
              return `<button class="btn-secondary" data-choice="${idx}" ${extra}>${c}</button>`;
            })
            .join('')}
        </div>
      </div>
      <button class="btn-fire" id="ge-next" style="background:linear-gradient(180deg,#2563eb 0%,#1d4ed8 100%); border-color:#1e40af;">
        <span>次のグラフ問題へ</span>
        <small>正解数 ${this.scoreCount} / ${GRAPH_EXAM_PROBLEMS.length}</small>
      </button>
    `;

    const probe = this.controlsHost.querySelector<HTMLInputElement>('#ge-probe')!;
    const readout = this.controlsHost.querySelector('#ge-readout')!;
    probe.addEventListener('input', () => {
      this.probeX = Number(probe.value);
      readout.textContent = `x=${this.probeX.toFixed(1)}, y=${p.evalY(this.probeX).toFixed(2)}`;
      audio.playTick();
    });

    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-pidx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.selectProblem(Number(btn.dataset.pidx));
      });
    });

    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => this.submitChoice(Number(btn.dataset.choice)));
    });

    this.controlsHost.querySelector('#ge-next')?.addEventListener('click', () => {
      audio.playClick();
      this.selectProblem((this.problemIdx + 1) % GRAPH_EXAM_PROBLEMS.length);
    });
  }

  public update(_dt: number): void {
    // Interactive graph updates directly from probeX
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);
    const p = GRAPH_EXAM_PROBLEMS[this.problemIdx];
    const accent = p.subject === 'physics' ? '#2563eb' : '#0d9488';

    ctx.save();
    // Header bar
    ctx.fillStyle = p.subject === 'physics' ? '#1e3a8a' : '#115e59';
    ctx.beginPath();
    ctx.roundRect(16, 10, w - 32, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`共通テスト実践グラフ考察 [${p.unit}] — ${p.title}`, 28, 33);

    // Graph area
    const gL = 74;
    const gR = w - 34;
    const gT = 62;
    const gB = h - 42;
    const gW = gR - gL;
    const gH = gB - gT;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.fillRect(gL, gT, gW, gH);
    ctx.strokeRect(gL, gT, gW, gH);

    const toX = (x: number) => gL + ((x - p.xMin) / (p.xMax - p.xMin)) * gW;
    const toY = (y: number) => gB - ((y - p.yMin) / (p.yMax - p.yMin)) * gH;

    // Grid lines & ticks
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    for (let i = 0; i <= 4; i++) {
      const xv = p.xMin + ((p.xMax - p.xMin) * i) / 4;
      const yv = p.yMin + ((p.yMax - p.yMin) * i) / 4;
      const px = toX(xv);
      const py = toY(yv);

      ctx.beginPath();
      ctx.moveTo(px, gT);
      ctx.lineTo(px, gB);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(xv.toFixed(1), px, gB + 16);

      ctx.beginPath();
      ctx.moveTo(gL, py);
      ctx.lineTo(gR, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(yv.toFixed(1), gL - 8, py + 4);
    }

    // Special highlight (P-V cycle box, shaded area, or slope secant)
    if (p.id === 'g_phys_pv') {
      const x1 = toX(1.0);
      const x2 = toX(4.0);
      const yTop = toY(3.5);
      const yBot = toY(1.5);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.fillRect(x1, yTop, x2 - x1, yBot - yTop);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x1, yTop, x2 - x1, yBot - yTop);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('時計回りサイクル面積 = 正味の仕事 W', (x1 + x2) / 2, (yTop + yBot) / 2 + 5);
    } else {
      // Optional shaded area for v-t
      if (p.id === 'g_phys_vt') {
        ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
        ctx.beginPath();
        ctx.moveTo(toX(p.highlightX1), gB);
        ctx.lineTo(toX(p.highlightX1), toY(p.evalY(p.highlightX1)));
        ctx.lineTo(toX(p.highlightX2), toY(p.evalY(p.highlightX2)));
        ctx.lineTo(toX(p.highlightX2), gB);
        ctx.closePath();
        ctx.fill();
      }

      // Main data curve
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      const samples = 160;
      for (let i = 0; i <= samples; i++) {
        const xv = p.xMin + ((p.xMax - p.xMin) * i) / samples;
        const yv = p.evalY(xv);
        const px = toX(xv);
        const py = toY(yv);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Secant / Inflection / Peak marker
      if (p.highlightType === 'slope') {
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(p.highlightX1), toY(p.evalY(p.highlightX1)));
        ctx.lineTo(toX(p.highlightX2), toY(p.evalY(p.highlightX2)));
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (p.highlightType === 'inflection' || p.highlightType === 'peak') {
        const hx = toX(p.highlightX1);
        const hy = toY(p.evalY(p.highlightX1));
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(hx, gT);
        ctx.lineTo(hx, gB);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(hx, hy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Live interactive probe crosshair
    const px = toX(this.probeX);
    const py = toY(p.evalY(this.probeX));
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, gT);
    ctx.lineTo(px, gB);
    ctx.moveTo(gL, py);
    ctx.lineTo(gR, py);
    ctx.stroke();

    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();

    // Axis titles
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.xLabel, (gL + gR) / 2, h - 8);
    ctx.save();
    ctx.translate(20, (gT + gB) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(p.yLabel, 0, 0);
    ctx.restore();

    ctx.restore();
  }

  public unmount(): void {
    // Cleanup
  }

  public getDebugState(): Record<string, unknown> {
    return {
      problemIdx: this.problemIdx,
      problemId: GRAPH_EXAM_PROBLEMS[this.problemIdx]?.id,
      probeX: this.probeX,
      scoreCount: this.scoreCount,
    };
  }
}
