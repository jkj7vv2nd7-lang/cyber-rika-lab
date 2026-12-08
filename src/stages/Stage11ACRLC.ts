import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

// RLC series circuit: R = 10 Ω, L = 10.132 mH, C = 10.0 μF => f0 = 1/(2π√(LC)) = 500 Hz
const R_OHM = 10;
const L_H = 0.0101321;
const C_F = 10e-6;
const V_EFF = 10; // 10 V RMS AC source
const F0_HZ = 500;

export class Stage11ACRLC implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private freqHz = 220; // 100 to 1000 Hz
  private time = 0;
  private solved = false;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.freqHz = 220;
    this.time = 0;
    this.solved = false;
    this.sparks = [];
    this.renderControls();
  }

  private computeRLC(f = this.freqHz): { xl: number; xc: number; z: number; current: number; powerRatio: number } {
    const omega = 2 * Math.PI * f;
    const xl = omega * L_H;
    const xc = 1 / (omega * C_F);
    const z = Math.hypot(R_OHM, xl - xc);
    const current = V_EFF / z;
    const maxI = V_EFF / R_OHM;
    const powerRatio = Math.pow(current / maxI, 2); // 0..1 bulb brightness
    return { xl, xc, z, current, powerRatio };
  }

  private renderControls(): void {
    const res = this.computeRLC();
    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>交流周波数 f（L=10.1mH, C=10.0μF, R=10Ω）</span>
          <span class="control-val" id="s11-f-val">f = ${this.freqHz} Hz</span>
        </div>
        <input type="range" class="cyber-slider" id="s11-f" min="100" max="1000" step="5" value="${this.freqHz}" />
        <div class="slider-bounds"><span>100 Hz</span><span>550 Hz</span><span>1000 Hz</span></div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>インピーダンス Z と実効電流 I</span>
          <span class="control-val" id="s11-z-val">Z = ${res.z.toFixed(1)} Ω / I = ${res.current.toFixed(2)} A</span>
        </div>
        <div style="font-size:12px; font-weight:700; color:#475569;" id="s11-x-val">
          XL = ${res.xl.toFixed(1)} Ω , XC = ${res.xc.toFixed(1)} Ω（XL = XC で共振！）
        </div>
      </div>
      <button class="btn-fire" id="s11-lock">
        <span>共振ロック</span>
        <small>電球を最大点灯</small>
      </button>
    `;

    const slider = this.controlsHost.querySelector<HTMLInputElement>('#s11-f')!;
    const fVal = this.controlsHost.querySelector('#s11-f-val')!;
    const zVal = this.controlsHost.querySelector('#s11-z-val')!;
    const xVal = this.controlsHost.querySelector('#s11-x-val')!;

    slider.addEventListener('input', () => {
      this.freqHz = Number(slider.value);
      const r = this.computeRLC();
      fVal.textContent = `f = ${this.freqHz} Hz`;
      zVal.textContent = `Z = ${r.z.toFixed(1)} Ω / I = ${r.current.toFixed(2)} A`;
      xVal.textContent = `XL = ${r.xl.toFixed(1)} Ω , XC = ${r.xc.toFixed(1)} Ω（XL = XC で共振！）`;
      audio.playTick();
    });

    this.controlsHost.querySelector('#s11-lock')?.addEventListener('click', () => {
      if (Math.abs(this.freqHz - F0_HZ) <= 15) {
        this.solved = true;
        audio.playTargetHit();
        this.cb.showToast(`RLC共振達成（f0 ≈ ${F0_HZ} Hz, Z = 10.0 Ω）！電球が最大輝度で点灯！`, 'success', 2400);
        this.cb.onSolve();
      } else {
        spawnSparks(this.sparks, this.lastW * 0.34, this.lastH * 0.42, 22);
        audio.playSpark();
        const r = this.computeRLC();
        const dirHint = r.xl < r.xc ? 'XC が大きすぎます！周波数を上げよう' : 'XL が大きすぎます！周波数を下げよう';
        this.cb.showToast(`非共振（Z = ${r.z.toFixed(1)} Ω）！${dirHint}`, 'fail', 2400);
      }
    });
  }

  public update(dt: number): void {
    this.time += dt;
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const res = this.computeRLC();
    const resonant = Math.abs(this.freqHz - F0_HZ) <= 15;

    // Left half: RLC circuit + Glowing Target Bulb
    const cLeft = 36;
    const cRight = w * 0.48;
    const cTop = 76;
    const cBot = h - 44;
    const cMidY = (cTop + cBot) * 0.5;
    const cMidX = (cLeft + cRight) * 0.5;

    ctx.save();
    // Circuit loop wire
    ctx.strokeStyle = resonant ? '#f59e0b' : '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(cLeft, cTop, cRight - cLeft, cBot - cTop);

    // AC Generator on left edge
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cLeft, cMidY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sine wave inside AC symbol
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -12; i <= 12; i++) {
      const px = cLeft + i;
      const py = cMidY + Math.sin((i / 12) * Math.PI + this.time * (this.freqHz / 40)) * 7;
      if (i === -12) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.freqHz}Hz`, cLeft, cMidY + 36);

    // Inductor L on top wire
    const lX = cLeft + (cRight - cLeft) * 0.36;
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(lX - 32, cTop - 14, 64, 28);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.arc(lX - 24 + i * 16, cTop, 8, Math.PI, 0);
    }
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('L = 10.1mH', lX, cTop - 16);

    // Capacitor C on top wire right
    const capX = cLeft + (cRight - cLeft) * 0.74;
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(capX - 10, cTop - 18, 20, 36);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(capX - 6, cTop - 16);
    ctx.lineTo(capX - 6, cTop + 16);
    ctx.moveTo(capX + 6, cTop - 16);
    ctx.lineTo(capX + 6, cTop + 16);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('C = 10.0μF', capX, cTop - 20);

    // Target Bulb (Resistance R) on right vertical edge
    const bulbX = cRight;
    const bulbY = cMidY;
    const glowR = 26 + res.powerRatio * 48;
    if (res.powerRatio > 0.05) {
      const grad = ctx.createRadialGradient(bulbX, bulbY, 4, bulbX, bulbY, glowR);
      grad.addColorStop(0, `rgba(254, 240, 138, ${0.95 * res.powerRatio})`);
      grad.addColorStop(0.5, `rgba(250, 204, 21, ${0.55 * res.powerRatio})`);
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bulbX, bulbY, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = res.powerRatio > 0.7 ? '#fef08a' : '#e2e8f0';
    ctx.strokeStyle = resonant ? '#ea580c' : '#334155';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(bulbX, bulbY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(`R=10Ω`, bulbX, bulbY + 4);
    ctx.fillText(`輝度 ${Math.round(res.powerRatio * 100)}%`, bulbX, bulbY + 36);

    // Phase label inside circuit
    ctx.fillStyle = resonant ? '#16a34a' : '#475569';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(resonant ? '★ 共振状態 (XL ≈ XC) ★' : `Z = ${res.z.toFixed(1)} Ω`, cMidX, cMidY + 4);

    // Right half: Live Resonance Curve (Current I vs Frequency f)
    const gX = w * 0.54;
    const gY = 44;
    const gW = w * 0.43;
    const gH = h - 76;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gX, gY, gW, gH, 12);
    ctx.fill();
    ctx.stroke();

    const padL = 36;
    const padB = 28;
    const padT = 32;
    const padR = 16;
    const plotW = gW - padL - padR;
    const plotH = gH - padT - padB;

    const toGX = (f: number) => gX + padL + ((f - 100) / 900) * plotW;
    const toGY = (cur: number) => gY + padT + plotH - (cur / 1.1) * plotH;

    // Resonance curve
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let f = 100; f <= 1000; f += 10) {
      const r = this.computeRLC(f);
      const px = toGX(f);
      const py = toGY(r.current);
      if (f === 100) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current f marker
    const curX = toGX(this.freqHz);
    const curY = toGY(res.current);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(curX, gY + padT);
    ctx.lineTo(curX, gY + padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = resonant ? '#4ade80' : '#facc15';
    ctx.beginPath();
    ctx.arc(curX, curY, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('RLC共振カーブ（電流 I vs 周波数 f）', gX + 12, gY + 20);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.fillText('100Hz', gX + padL, gY + gH - 8);
    ctx.textAlign = 'right';
    ctx.fillText('1000Hz', gX + gW - padR, gY + gH - 8);

    // Top-left title badge
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('【発展】RLC直列交流回路（f0 = 1 / 2π√(LC)）', 24, 34);
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    const res = this.computeRLC();
    return {
      freqHz: this.freqHz,
      impedance: Number(res.z.toFixed(2)),
      current: Number(res.current.toFixed(2)),
      solved: this.solved,
    };
  }
}
