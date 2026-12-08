import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

import { CustomStageParams } from '../types';

const E1 = 12; // Main battery 12V
const E2 = 6;  // Secondary battery 6V (in series aiding -> 18V total loop EMF)
const FUSE_LIMIT = 2.0; // 2.0 A fuse limit

export class Stage9DCKirchhoff implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private r1 = 10;
  private r2 = 20;
  private r3 = 15;

  private rx = 12; // 0 to 60 Ω
  private fuseBlown = false;
  private solved = false;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  constructor(customParams?: CustomStageParams) {
    if (customParams) {
      if (Number.isFinite(customParams.r1)) this.r1 = Math.max(5, Math.min(25, Math.round(customParams.r1)));
      if (Number.isFinite(customParams.r2)) this.r2 = Math.max(10, Math.min(30, Math.round(customParams.r2)));
      if (Number.isFinite(customParams.r3)) this.r3 = Math.max(10, Math.min(30, Math.round(customParams.r3)));
    }
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.rx = 12;
    this.fuseBlown = false;
    this.solved = false;
    this.sparks = [];
    this.renderControls();
  }

  private computeBridge(): { iGalv: number; iTotal: number; vBridge: number } {
    const eTotal = E1 + E2; // 18V
    const rxEff = Math.max(0.5, this.rx);
    // Bridge node potentials (with Rg = 10Ω galvanometer internal resistance)
    const vLeft = (eTotal * this.r2) / (this.r1 + this.r2);
    const vRight = (eTotal * rxEff) / (this.r3 + rxEff);
    const rTh = (this.r1 * this.r2) / (this.r1 + this.r2) + (this.r3 * rxEff) / (this.r3 + rxEff);
    const rg = 10;
    const iGalv = (vLeft - vRight) / (rTh + rg); // positive = left->right

    // Approximate total supply current (surges when Rx -> 0)
    const rBranch1 = this.r1 + this.r2;
    const rBranch2 = this.r3 + rxEff;
    const rEq = (rBranch1 * rBranch2) / (rBranch1 + rBranch2);
    // Short-circuit surge model if Rx < 3Ω
    const iTotal = this.rx < 3 ? 3.2 : eTotal / rEq;
    return { iGalv, iTotal, vBridge: vLeft - vRight };
  }

  private renderControls(): void {
    const { iGalv, iTotal } = this.computeBridge();
    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>可変抵抗 Rx（R1=${this.r1}Ω, R2=${this.r2}Ω, R3=${this.r3}Ω）</span>
          <span class="control-val" id="s9-rx-val">Rx = ${this.rx} Ω</span>
        </div>
        <input type="range" class="cyber-slider" id="s9-rx" min="0" max="60" step="1" value="${this.rx}" />
        <div class="slider-bounds"><span>0 Ω (短絡危険!)</span><span>30 Ω</span><span>60 Ω</span></div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>検流計 G / ヒューズ (上限 ${FUSE_LIMIT.toFixed(1)} A)</span>
          <span class="control-val" id="s9-ig-val">IG = ${iGalv.toFixed(2)} A</span>
        </div>
        <div class="btn-row">
          <span style="font-size:12px; font-weight:700; color:#475569;" id="s9-itot-val">主回路電流 I = ${iTotal.toFixed(2)} A</span>
          ${this.fuseBlown ? '<button class="btn-secondary" id="s9-reset-fuse">ヒューズ交換</button>' : ''}
        </div>
      </div>
      <button class="btn-fire" id="s9-check">
        <span>平衡ロック</span>
        <small>検流計 G = 0.00 A</small>
      </button>
    `;

    const slider = this.controlsHost.querySelector<HTMLInputElement>('#s9-rx')!;
    const rxVal = this.controlsHost.querySelector('#s9-rx-val')!;
    const igVal = this.controlsHost.querySelector('#s9-ig-val')!;
    const itotVal = this.controlsHost.querySelector('#s9-itot-val')!;

    slider.addEventListener('input', () => {
      this.rx = Number(slider.value);
      const res = this.computeBridge();
      rxVal.textContent = `Rx = ${this.rx} Ω`;
      igVal.textContent = `IG = ${res.iGalv.toFixed(2)} A`;
      itotVal.textContent = `主回路電流 I = ${res.iTotal.toFixed(2)} A`;

      if (res.iTotal > FUSE_LIMIT && !this.fuseBlown) {
        this.fuseBlown = true;
        spawnSparks(this.sparks, this.lastW * 0.22, this.lastH * 0.72, 38);
        audio.playSpark();
        this.cb.showToast('短絡スパーク発生！ヒューズ上限 2.0A を超過しました！', 'fail', 2500);
        this.renderControls();
      } else {
        audio.playTick();
      }
    });

    this.controlsHost.querySelector('#s9-reset-fuse')?.addEventListener('click', () => {
      this.fuseBlown = false;
      this.rx = 15;
      audio.playClick();
      this.renderControls();
    });

    this.controlsHost.querySelector('#s9-check')?.addEventListener('click', () => {
      if (this.fuseBlown) {
        audio.playSpark();
        this.cb.showToast('ヒューズが切れています！「ヒューズ交換」で復帰させよう', 'fail', 2000);
        return;
      }
      const res = this.computeBridge();
      if (Math.abs(res.iGalv) <= 0.025) {
        this.solved = true;
        audio.playTargetHit();
        this.cb.showToast('ホイートストンブリッジ平衡達成（IG = 0.00 A）！', 'success', 2400);
        this.cb.onSolve();
      } else {
        spawnSparks(this.sparks, this.lastW * 0.52, this.lastH * 0.5, 22);
        audio.playSpark();
        this.cb.showToast(`検流計 IG = ${res.iGalv.toFixed(2)} A です。R1×Rx = R2×R3 になるよう Rx を調整しよう！`, 'fail', 2500);
      }
    });
  }

  public update(_dt: number): void {
    // Passive DC circuit
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const { iGalv, iTotal } = this.computeBridge();
    const balanced = !this.fuseBlown && Math.abs(iGalv) <= 0.025;

    const bx = w * 0.52;
    const by = h * 0.50;
    const dx = Math.min(w * 0.19, 145);
    const dy = Math.min(h * 0.30, 105);

    const topPt = { x: bx, y: by - dy };
    const botPt = { x: bx, y: by + dy };
    const leftPt = { x: bx - dx, y: by };
    const rightPt = { x: bx + dx, y: by };

    const batX = w * 0.16;

    ctx.save();
    // Outer power loop with two batteries E1 (12V) and E2 (6V) + Fuse
    ctx.strokeStyle = this.fuseBlown ? '#94a3b8' : '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(topPt.x, topPt.y);
    ctx.lineTo(batX, topPt.y);
    ctx.lineTo(batX, by - 38);
    ctx.moveTo(batX, by + 38);
    ctx.lineTo(batX, botPt.y);
    ctx.lineTo(botPt.x, botPt.y);
    ctx.stroke();

    // Two batteries on left rail: E1 (12V) & E2 (6V)
    const drawBat = (x: number, y: number, label: string) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 8);
      ctx.lineTo(x + 16, y - 8);
      ctx.stroke();
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(x - 9, y + 6);
      ctx.lineTo(x + 9, y + 6);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(label, x - 20, y + 4);
    };
    drawBat(batX, by - 22, 'E1=12V');
    drawBat(batX, by + 22, 'E2=6V');
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(batX, by - 14);
    ctx.lineTo(batX, by + 14);
    ctx.stroke();

    // Fuse on bottom wire
    const fuseX = (batX + botPt.x) * 0.5;
    ctx.fillStyle = this.fuseBlown ? '#fef2f2' : '#f8fafc';
    ctx.strokeStyle = this.fuseBlown ? '#dc2626' : '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(fuseX - 24, botPt.y - 10, 48, 20);
    ctx.strokeRect(fuseX - 24, botPt.y - 10, 48, 20);
    ctx.fillStyle = this.fuseBlown ? '#dc2626' : '#0f172a';
    ctx.font = '700 10px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.fuseBlown ? '断線!' : 'FUSE 2A', fuseX, botPt.y + 4);

    // Bridge diamond edges
    ctx.strokeStyle = this.fuseBlown ? '#94a3b8' : balanced ? '#16a34a' : '#2563eb';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(topPt.x, topPt.y);
    ctx.lineTo(leftPt.x, leftPt.y);
    ctx.lineTo(botPt.x, botPt.y);
    ctx.lineTo(rightPt.x, rightPt.y);
    ctx.closePath();
    ctx.stroke();

    // Center galvanometer wire
    ctx.strokeStyle = balanced ? '#16a34a' : '#ea580c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(leftPt.x, leftPt.y);
    ctx.lineTo(rightPt.x, rightPt.y);
    ctx.stroke();

    // Resistor boxes on the 4 arms
    const drawResistor = (ax: number, ay: number, bx2: number, by2: number, label: string, highlight = false) => {
      const mx = (ax + bx2) * 0.5;
      const my = (ay + by2) * 0.5;
      ctx.fillStyle = highlight ? '#dbeafe' : '#ffffff';
      ctx.strokeStyle = highlight ? '#2563eb' : '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(mx - 36, my - 13, 72, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, mx, my + 4);
    };

    drawResistor(topPt.x, topPt.y, leftPt.x, leftPt.y, `R1=${this.r1}Ω`);
    drawResistor(leftPt.x, leftPt.y, botPt.x, botPt.y, `R2=${this.r2}Ω`);
    drawResistor(topPt.x, topPt.y, rightPt.x, rightPt.y, `R3=${this.r3}Ω`);
    drawResistor(rightPt.x, rightPt.y, botPt.x, botPt.y, `Rx=${this.rx}Ω`, true);

    // Central Galvanometer G
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = balanced ? '#22c55e' : '#f97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Galvanometer needle
    const defl = this.fuseBlown ? 0 : Math.max(-0.9, Math.min(0.9, iGalv * 2.2));
    const nAng = -Math.PI / 2 + defl;
    ctx.strokeStyle = balanced ? '#4ade80' : '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, by + 10);
    ctx.lineTo(bx + Math.cos(nAng) * 20, by + 10 + Math.sin(nAng) * 20);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('G', bx, by + 22);

    // Right readout card
    const rxCard = w * 0.76;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = balanced ? '#22c55e' : '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rxCard, 22, w * 0.21, 130, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('検流計モニター', rxCard + 12, 44);
    ctx.fillStyle = balanced ? '#16a34a' : '#ea580c';
    ctx.font = '700 16px "Chakra Petch", sans-serif';
    ctx.fillText(`IG = ${this.fuseBlown ? '---' : iGalv.toFixed(2)} A`, rxCard + 12, 70);
    ctx.fillStyle = '#475569';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillText(`I_total = ${this.fuseBlown ? '0.00' : iTotal.toFixed(2)} A`, rxCard + 12, 94);
    ctx.fillText('平衡条件:', rxCard + 12, 114);
    ctx.fillStyle = '#2563eb';
    ctx.fillText('R1 × Rx = R2 × R3', rxCard + 12, 134);
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    const res = this.computeBridge();
    return {
      rx: this.rx,
      iGalv: Number(res.iGalv.toFixed(3)),
      iTotal: Number(res.iTotal.toFixed(2)),
      fuseBlown: this.fuseBlown,
      solved: this.solved,
    };
  }
}
