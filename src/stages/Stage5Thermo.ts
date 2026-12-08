import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawArrow,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type ThermoProcess = 'isochoric' | 'isobaric' | 'isothermal' | 'adiabatic';

interface PVPoint {
  v: number; // 1.0 to 4.5 L
  p: number; // 1.0 to 4.5 (x10^5 Pa)
}

interface CycleSegment {
  process: ThermoProcess;
  points: PVPoint[];
}

const PROCESS_LABELS: Record<ThermoProcess, string> = {
  isochoric: '定積',
  isobaric: '定圧',
  isothermal: '等温',
  adiabatic: '断熱',
};

const START_PT: PVPoint = { v: 1.5, p: 1.5 };
const MAX_TEMP = 13.5; // T_rel = P * V (overheat threshold)
const GAMMA = 5 / 3; // Monatomic ideal gas

export class Stage5Thermo implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private selectedProcess: ThermoProcess = 'isochoric';
  private curV = START_PT.v;
  private curP = START_PT.p;
  private segments: CycleSegment[] = [];
  private closedCycle = false;
  private netWork = 0;
  private overheated = false;
  private lastHeatDir: 'in' | 'out' | 'none' = 'none';

  // Gas particles inside cylinder
  private particles: { x: number; y: number; vx: number; vy: number }[] = [];
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.initParticles();
    this.resetCycle();
    this.renderControls();
  }

  private initParticles(): void {
    this.particles = [];
    for (let i = 0; i < 24; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
      });
    }
  }

  private resetCycle(): void {
    this.curV = START_PT.v;
    this.curP = START_PT.p;
    this.segments = [];
    this.closedCycle = false;
    this.netWork = 0;
    this.overheated = false;
    this.lastHeatDir = 'none';
  }

  private renderControls(): void {
    const procButtons = (['isochoric', 'isobaric', 'isothermal', 'adiabatic'] as ThermoProcess[])
      .map(
        (p) =>
          `<button class="btn-secondary ${this.selectedProcess === p ? 'active' : ''}" data-proc="${p}">${PROCESS_LABELS[p]}</button>`
      )
      .join('');

    const canClose = !this.closedCycle && this.segments.length >= 2;

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>状態変化モード（定積 / 定圧 / 等温 / 断熱）</span>
          <span class="control-val">${PROCESS_LABELS[this.selectedProcess]}</span>
        </div>
        <div class="btn-row" id="s5-proc-btns">${procButtons}</div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>ピストン操作（熱・体積を変化）</span>
          <span class="control-val">ステップ: ${this.segments.length}</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary" id="s5-step-plus">＋ 加熱 / 膨張</button>
          <button class="btn-secondary" id="s5-step-minus">− 冷却 / 圧縮</button>
          <button class="btn-secondary" id="s5-reset">リセット</button>
        </div>
      </div>
      <button class="btn-fire" id="s5-close" ${canClose ? '' : 'disabled'}>
        <span>サイクル完成</span>
        <small>始点Aへ閉じて解析</small>
      </button>
    `;

    this.controlsHost.querySelectorAll('#s5-proc-btns button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedProcess = (btn as HTMLElement).dataset.proc as ThermoProcess;
        audio.playClick();
        this.renderControls();
      });
    });

    this.controlsHost.querySelector('#s5-step-plus')?.addEventListener('click', () => {
      this.applyProcessStep(1);
    });
    this.controlsHost.querySelector('#s5-step-minus')?.addEventListener('click', () => {
      this.applyProcessStep(-1);
    });
    this.controlsHost.querySelector('#s5-reset')?.addEventListener('click', () => {
      audio.playClick();
      this.resetCycle();
      this.renderControls();
    });
    this.controlsHost.querySelector('#s5-close')?.addEventListener('click', () => {
      this.closeCycleToStart();
    });
  }

  private applyProcessStep(dir: 1 | -1): void {
    if (this.closedCycle || this.overheated) {
      this.resetCycle();
    }

    const pts: PVPoint[] = [];
    const steps = 16;
    const v0 = this.curV;
    const p0 = this.curP;
    let v1 = v0;
    let p1 = p0;

    if (this.selectedProcess === 'isochoric') {
      // V constant, P changes
      p1 = Math.min(4.4, Math.max(1.0, p0 + dir * 1.4));
      this.lastHeatDir = dir > 0 ? 'in' : 'out';
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        pts.push({ v: v0, p: p0 + (p1 - p0) * f });
      }
    } else if (this.selectedProcess === 'isobaric') {
      // P constant, V changes
      v1 = Math.min(4.4, Math.max(1.0, v0 + dir * 1.4));
      this.lastHeatDir = dir > 0 ? 'in' : 'out';
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        pts.push({ v: v0 + (v1 - v0) * f, p: p0 });
      }
    } else if (this.selectedProcess === 'isothermal') {
      // P * V = const
      const c = p0 * v0;
      v1 = Math.min(4.4, Math.max(1.0, v0 + dir * 1.1));
      p1 = c / v1;
      if (p1 > 4.4) {
        p1 = 4.4;
        v1 = c / p1;
      }
      this.lastHeatDir = dir > 0 ? 'in' : 'out';
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const v = v0 + (v1 - v0) * f;
        pts.push({ v, p: c / v });
      }
    } else {
      // Adiabatic: P * V^gamma = const
      const c = p0 * Math.pow(v0, GAMMA);
      v1 = Math.min(4.4, Math.max(1.0, v0 + dir * 1.0));
      p1 = c / Math.pow(v1, GAMMA);
      if (p1 > 4.4) {
        p1 = 4.4;
        v1 = Math.pow(c / p1, 1 / GAMMA);
      }
      this.lastHeatDir = 'none';
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const v = v0 + (v1 - v0) * f;
        pts.push({ v, p: c / Math.pow(v, GAMMA) });
      }
    }

    if (Math.hypot(v1 - v0, p1 - p0) < 0.08) {
      audio.playTick();
      this.cb.showToast('これ以上この方向へは変化できません。別の過程を選ぼう！', 'info', 1800);
      return;
    }

    this.curV = v1;
    this.curP = p1;
    this.segments.push({ process: this.selectedProcess, points: pts });
    audio.playClick();

    // Check overheat
    if (this.curV * this.curP > MAX_TEMP) {
      this.overheated = true;
      spawnSparks(this.sparks, this.lastW * 0.24, this.lastH * 0.48, 32);
      audio.playSpark();
      this.cb.showToast('オーバーヒート！温度Tが高すぎます。リセットして再挑戦', 'fail', 2400);
      this.renderControls();
      return;
    }

    // Auto-close if player returned near START_PT after >= 3 steps
    if (this.segments.length >= 3 && Math.hypot(this.curV - START_PT.v, this.curP - START_PT.p) < 0.35) {
      this.closeCycleToStart();
      return;
    }

    this.renderControls();
  }

  private closeCycleToStart(): void {
    if (this.segments.length < 2) return;
    // Append closing segment back to START_PT
    const pts: PVPoint[] = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      pts.push({
        v: this.curV + (START_PT.v - this.curV) * f,
        p: this.curP + (START_PT.p - this.curP) * f,
      });
    }
    this.segments.push({ process: 'isobaric', points: pts });
    this.curV = START_PT.v;
    this.curP = START_PT.p;

    // Compute signed enclosed work W = ∮ P dV (clockwise is positive)
    const poly = this.getCyclePolygon();
    let work = 0;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i];
      const b = poly[i + 1];
      work += 0.5 * (a.p + b.p) * (b.v - a.v);
    }
    // Scale 10^5 Pa * 10^-3 m^3 = 100 J per unit area
    this.netWork = work * 100;

    if (this.netWork <= 15) {
      audio.playSpark();
      this.cb.showToast('正味の仕事 W が正（時計回り）になっていません！定積加熱→定圧膨張の順に回そう', 'fail', 2600);
      this.resetCycle();
      this.renderControls();
      return;
    }

    this.closedCycle = true;
    audio.playTargetHit();
    this.renderControls();
    this.cb.showToast(`サイクル完成！正味の仕事 W = ${this.netWork.toFixed(0)} J`, 'success', 2400);
    this.cb.onSolve({
      peekCanvas: true,
      customQuizQuestion: `いま作成したP-Vサイクル（正味の仕事 W_out = ${this.netWork.toFixed(0)} J）のように、時計回りに1サイクル完了して始点Aへ戻ったとき、1サイクル全体での内部エネルギー変化 ΔU と正味の吸熱 Q_net の関係は？`,
    });
  }

  private getCyclePolygon(): PVPoint[] {
    const out: PVPoint[] = [];
    for (const seg of this.segments) {
      for (const p of seg.points) {
        out.push(p);
      }
    }
    return out;
  }

  public update(dt: number): void {
    const temp = this.curP * this.curV;
    const speedFactor = 0.5 + temp * 0.28;
    for (const p of this.particles) {
      p.x += p.vx * speedFactor * dt;
      p.y += p.vy * speedFactor * dt;
      if (p.x < 0.05) { p.x = 0.05; p.vx = Math.abs(p.vx); }
      if (p.x > 0.95) { p.x = 0.95; p.vx = -Math.abs(p.vx); }
      if (p.y < 0.05) { p.y = 0.05; p.vy = Math.abs(p.vy); }
      if (p.y > 0.95) { p.y = 0.95; p.vy = -Math.abs(p.vy); }
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const splitX = w * 0.42;

    // ===== LEFT: PISTON CYLINDER =====
    const cylX = 34;
    const cylW = Math.min(splitX - 64, 210);
    const cylTop = 64;
    const cylBot = h - 46;
    const cylH = cylBot - cylTop;

    const vFrac = (this.curV - 0.8) / 3.8; // 0..1
    const gasH = Math.max(36, Math.min(cylH - 22, vFrac * (cylH - 18)));
    const pistonY = cylBot - gasH;

    const temp = this.curP * this.curV;
    const tNorm = Math.min(1, Math.max(0, (temp - 2) / (MAX_TEMP - 2)));
    const rCol = Math.round(59 + tNorm * 185);
    const gCol = Math.round(130 + (1 - Math.abs(tNorm - 0.5) * 2) * 80 - tNorm * 50);
    const bCol = Math.round(246 - tNorm * 200);

    ctx.save();
    // Title
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ピストン・シリンダー機関', cylX, 34);

    // Cylinder chamber
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(cylX, cylTop, cylW, cylH);

    // Gas fill
    ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, 0.28)`;
    ctx.fillRect(cylX + 3, pistonY, cylW - 6, cylBot - pistonY - 2);

    // Gas particles
    ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
    for (const pt of this.particles) {
      const px = cylX + 10 + pt.x * (cylW - 20);
      const py = pistonY + 10 + pt.y * (cylBot - pistonY - 18);
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Piston head & rod
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.fillRect(cylX + 2, pistonY - 14, cylW - 4, 14);
    ctx.strokeRect(cylX + 2, pistonY - 14, cylW - 4, 14);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cylX + cylW / 2 - 6, cylTop - 16, 12, pistonY - cylTop + 2);

    // Cylinder walls (U-shape)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cylX, cylTop);
    ctx.lineTo(cylX, cylBot);
    ctx.lineTo(cylX + cylW, cylBot);
    ctx.lineTo(cylX + cylW, cylTop);
    ctx.stroke();

    // Heat flow indicator
    if (this.lastHeatDir === 'in') {
      drawArrow(ctx, cylX + cylW / 2, cylBot + 26, cylX + cylW / 2, cylBot + 4, '#dc2626', 3, 9);
      ctx.fillStyle = '#dc2626';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('吸熱 Q_in', cylX + cylW / 2 + 46, cylBot + 22);
    } else if (this.lastHeatDir === 'out') {
      drawArrow(ctx, cylX + cylW / 2, cylBot + 4, cylX + cylW / 2, cylBot + 26, '#2563eb', 3, 9);
      ctx.fillStyle = '#2563eb';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('放熱 Q_out', cylX + cylW / 2 + 46, cylBot + 22);
    }

    // Temperature bar next to cylinder
    const barX = cylX + cylW + 18;
    const barH = cylH;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(barX, cylTop, 16, barH, 8);
    ctx.fill();
    const fillH = Math.min(1, temp / MAX_TEMP) * barH;
    ctx.fillStyle = temp > MAX_TEMP * 0.8 ? '#dc2626' : '#f97316';
    ctx.beginPath();
    ctx.roundRect(barX, cylBot - fillH, 16, fillH, 8);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('T', barX + 8, cylTop - 6);
    ctx.fillText(`${Math.round((temp / MAX_TEMP) * 100)}%`, barX + 8, cylBot + 16);
    ctx.restore();

    // ===== RIGHT: LIVE P-V GRAPH (matching sketch_04) =====
    const gLeft = splitX + 26;
    const gTop = 44;
    const gRight = w - 26;
    const gBot = h - 42;
    const gW = gRight - gLeft;
    const gH = gBot - gTop;

    const toGX = (v: number) => gLeft + ((v - 0.5) / 4.2) * gW;
    const toGY = (p: number) => gBot - ((p - 0.5) / 4.2) * gH;

    ctx.save();
    ctx.fillStyle = '#dc2626';
    ctx.font = '700 15px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('熱力学：P-Vグラフ 熱効率バトル', gLeft + gW / 2, 28);

    // Overheat isotherm curve (dashed red)
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let started = false;
    for (let v = 1.0; v <= 4.6; v += 0.1) {
      const p = MAX_TEMP / v;
      if (p <= 4.6) {
        const px = toGX(v);
        const py = toGY(p);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.75)';
    ctx.font = '700 10px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('OVERHEAT 限界線', gRight - 4, gTop + 14);

    // Axes
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBot);
    ctx.lineTo(gRight, gBot);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('P', gLeft - 8, gTop + 10);
    ctx.textAlign = 'left';
    ctx.fillText('V', gRight + 4, gBot + 5);

    // Shaded enclosed area if cycle is closed (matching sketch_04!)
    const poly = this.getCyclePolygon();
    if (this.closedCycle && poly.length > 2) {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const px = toGX(pt.v);
        const py = toGY(pt.p);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();

      // Centroid label
      let cxSum = 0;
      let cySum = 0;
      for (const pt of poly) {
        cxSum += toGX(pt.v);
        cySum += toGY(pt.p);
      }
      ctx.fillStyle = '#dc2626';
      ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`正味の仕事 W（面積）`, cxSum / poly.length, cySum / poly.length - 4);
      ctx.fillText(`= ${this.netWork.toFixed(0)} J`, cxSum / poly.length, cySum / poly.length + 14);
    }

    // Draw traced path segments
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    for (const seg of this.segments) {
      ctx.beginPath();
      seg.points.forEach((pt, i) => {
        const px = toGX(pt.v);
        const py = toGY(pt.p);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Start point A marker
    const ax = toGX(START_PT.v);
    const ay = toGY(START_PT.p);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ax, ay, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('始点 A', ax, ay + 20);

    // Current state dot
    const curX = toGX(this.curV);
    const curY = toGY(this.curP);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(curX, curY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Status readout
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `現在状態: V = ${this.curV.toFixed(2)} L , P = ${this.curP.toFixed(2)} ×10⁵Pa`,
      gLeft + 8,
      gBot + 22
    );
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    // Cleanup if needed
  }

  public getDebugState(): Record<string, unknown> {
    return {
      selectedProcess: this.selectedProcess,
      curV: Number(this.curV.toFixed(2)),
      curP: Number(this.curP.toFixed(2)),
      segments: this.segments.length,
      closedCycle: this.closedCycle,
      netWork: Math.round(this.netWork),
    };
  }
}
