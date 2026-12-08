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

type ConnMode = 'parallel' | 'series';
type DielectricMode = 'none' | 'c1' | 'both';

export class Stage8Capacitor implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private vBat = 12.0;
  private vLimit = 10.0;
  private c0 = 4.0;
  private epsR = 2.0;
  private targetC = 4.0;

  private conn: ConnMode = 'parallel';
  private dielectric: DielectricMode = 'none';
  private switchOn = false;
  private chargeAnim = 0; // 0..1
  private breakdown = false;
  private solved = false;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  constructor(customParams?: CustomStageParams) {
    if (customParams) {
      if (Number.isFinite(customParams.vBat)) this.vBat = Math.max(10, Math.min(18, customParams.vBat));
      if (Number.isFinite(customParams.vLimit)) this.vLimit = Math.max(6, Math.min(14, customParams.vLimit));
      if (Number.isFinite(customParams.c0)) this.c0 = Math.max(2, Math.min(8, customParams.c0));
      if (Number.isFinite(customParams.epsR)) this.epsR = Math.max(2, Math.min(4, customParams.epsR));
      // Ensure series with both dielectrics is always safe & matches targetC
      if (this.vBat / 2 > this.vLimit) {
        this.vLimit = Math.ceil(this.vBat / 2) + 1;
      }
      this.targetC = Number(((this.c0 * this.epsR) / 2).toFixed(2));
    }
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.conn = 'parallel';
    this.dielectric = 'none';
    this.switchOn = false;
    this.chargeAnim = 0;
    this.breakdown = false;
    this.solved = false;
    this.sparks = [];
    this.renderControls();
  }

  private computeCircuit(): { c1: number; c2: number; cTotal: number; v1: number; v2: number; vMax: number } {
    const c1 = this.dielectric === 'c1' || this.dielectric === 'both' ? this.c0 * this.epsR : this.c0;
    const c2 = this.dielectric === 'both' ? this.c0 * this.epsR : this.c0;
    if (this.conn === 'parallel') {
      return {
        c1,
        c2,
        cTotal: c1 + c2,
        v1: this.vBat,
        v2: this.vBat,
        vMax: this.vBat,
      };
    } else {
      const cTotal = (c1 * c2) / (c1 + c2);
      const q = cTotal * this.vBat;
      const v1 = q / c1;
      const v2 = q / c2;
      return {
        c1,
        c2,
        cTotal,
        v1,
        v2,
        vMax: Math.max(v1, v2),
      };
    }
  }

  private renderControls(): void {
    const { cTotal } = this.computeCircuit();

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>接続方式（目標 C合成 = ${this.targetC.toFixed(1)} μF / 耐圧 ${this.vLimit.toFixed(0)}V）</span>
          <span class="control-val">C合成 = ${cTotal.toFixed(2)} μF</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${this.conn === 'parallel' ? 'active' : ''}" id="s8-parallel">並列接続</button>
          <button class="btn-secondary ${this.conn === 'series' ? 'active' : ''}" id="s8-series">直列接続</button>
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>誘電体プレート挿入（比誘電率 εr = ${this.epsR.toFixed(1)}）</span>
          <span class="control-val">${this.dielectric === 'none' ? 'なし' : this.dielectric === 'c1' ? 'C1のみ' : 'C1・C2両方'}</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${this.dielectric === 'none' ? 'active' : ''}" id="s8-die-none">なし</button>
          <button class="btn-secondary ${this.dielectric === 'c1' ? 'active' : ''}" id="s8-die-c1">C1に挿入</button>
          <button class="btn-secondary ${this.dielectric === 'both' ? 'active' : ''}" id="s8-die-both">C1・C2両方</button>
        </div>
      </div>
      <button class="btn-fire" id="s8-switch">
        <span>スイッチ S1 ON</span>
        <small>${this.vBat.toFixed(0)}V 充電テスト</small>
      </button>
    `;

    const setConn = (m: ConnMode) => {
      this.conn = m;
      this.switchOn = false;
      this.breakdown = false;
      this.chargeAnim = 0;
      audio.playClick();
      this.renderControls();
    };
    const setDie = (d: DielectricMode) => {
      this.dielectric = d;
      this.switchOn = false;
      this.breakdown = false;
      this.chargeAnim = 0;
      audio.playClick();
      this.renderControls();
    };

    this.controlsHost.querySelector('#s8-parallel')?.addEventListener('click', () => setConn('parallel'));
    this.controlsHost.querySelector('#s8-series')?.addEventListener('click', () => setConn('series'));
    this.controlsHost.querySelector('#s8-die-none')?.addEventListener('click', () => setDie('none'));
    this.controlsHost.querySelector('#s8-die-c1')?.addEventListener('click', () => setDie('c1'));
    this.controlsHost.querySelector('#s8-die-both')?.addEventListener('click', () => setDie('both'));

    this.controlsHost.querySelector('#s8-switch')?.addEventListener('click', () => {
      this.switchOn = true;
      this.chargeAnim = 0;
      this.breakdown = false;
      const res = this.computeCircuit();

      if (res.vMax > this.vLimit) {
        this.breakdown = true;
        spawnSparks(this.sparks, this.lastW * 0.48, this.lastH * 0.45, 36);
        audio.playSpark();
        this.cb.showToast(
          `絶縁破壊！耐圧 ${this.vLimit.toFixed(0)}V オーバー（印加 ${res.vMax.toFixed(1)}V）！直列接続で分圧しよう！`,
          'fail',
          2600
        );
      } else if (Math.abs(res.cTotal - this.targetC) <= 0.15) {
        this.solved = true;
        audio.playTargetHit();
        this.cb.showToast(
          `耐圧クリア（V1=${res.v1.toFixed(1)}V, V2=${res.v2.toFixed(1)}V）＆ 合成容量 ${this.targetC.toFixed(1)}μF 達成！`,
          'success',
          2400
        );
        this.cb.onSolve();
      } else {
        audio.playSpark();
        this.cb.showToast(
          `耐圧は安全（最大 ${res.vMax.toFixed(1)}V）ですが、合成容量が ${res.cTotal.toFixed(2)}μF です。誘電体で ${this.targetC.toFixed(1)}μF にしよう！`,
          'info',
          2600
        );
      }
    });
  }

  public update(dt: number): void {
    if (this.switchOn && this.chargeAnim < 1) {
      this.chargeAnim = Math.min(1, this.chargeAnim + dt * 2.5);
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const res = this.computeCircuit();
    const leftX = w * 0.14;
    const rightX = w * 0.62;
    const topY = h * 0.24;
    const botY = h * 0.78;
    const midY = (topY + botY) * 0.5;

    ctx.save();
    // Main circuit wires
    ctx.strokeStyle = this.breakdown ? '#dc2626' : this.switchOn ? '#2563eb' : '#1e293b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    // Left vertical (battery)
    ctx.moveTo(leftX, topY);
    ctx.lineTo(leftX, midY - 18);
    ctx.moveTo(leftX, midY + 18);
    ctx.lineTo(leftX, botY);
    // Top wire up to switch S1
    const swX = leftX + (rightX - leftX) * 0.26;
    ctx.moveTo(leftX, topY);
    ctx.lineTo(swX - 18, topY);
    ctx.moveTo(swX + 18, topY);
    ctx.lineTo(rightX, topY);
    // Bottom wire
    ctx.moveTo(leftX, botY);
    ctx.lineTo(rightX, botY);
    ctx.stroke();

    // 12V Battery symbol
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftX - 22, midY - 14);
    ctx.lineTo(leftX + 22, midY - 14); // Long (+) plate
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(leftX - 12, midY + 10);
    ctx.lineTo(leftX + 12, midY + 10); // Short (-) plate
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 14px "Chakra Petch", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.vBat.toFixed(0)}V`, leftX - 28, midY + 5);

    // Switch S1
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(swX - 18, topY, 4.5, 0, Math.PI * 2);
    ctx.arc(swX + 18, topY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.switchOn ? '#16a34a' : '#dc2626';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(swX - 18, topY);
    ctx.lineTo(swX + 18, this.switchOn ? topY : topY - 18);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(`S1 (${this.switchOn ? 'ON' : 'OFF'})`, swX, topY - 24);

    // Helper to draw a capacitor
    const drawCapacitor = (
      cx: number,
      cy: number,
      label: string,
      capVal: number,
      hasDielectric: boolean,
      vDrop: number
    ) => {
      // Dielectric plate inside
      if (hasDielectric) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - 26, cy - 8, 52, 16);
        ctx.strokeRect(cx - 26, cy - 8, 52, 16);
      }
      // Capacitor plates
      ctx.strokeStyle = this.breakdown ? '#dc2626' : '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy - 11);
      ctx.lineTo(cx + 32, cy - 11);
      ctx.moveTo(cx - 32, cy + 11);
      ctx.lineTo(cx + 32, cy + 11);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${label}: ${capVal.toFixed(1)}μF`, cx + 38, cy - 2);
      if (this.switchOn) {
        ctx.fillStyle = vDrop > this.vLimit ? '#dc2626' : '#16a34a';
        ctx.fillText(`${vDrop.toFixed(1)}V`, cx + 38, cy + 14);
      }
    };

    if (this.conn === 'parallel') {
      const c1x = leftX + (rightX - leftX) * 0.52;
      const c2x = rightX;
      ctx.strokeStyle = this.breakdown ? '#dc2626' : this.switchOn ? '#2563eb' : '#1e293b';
      ctx.lineWidth = 3;
      // Branch 1
      ctx.beginPath();
      ctx.moveTo(c1x, topY);
      ctx.lineTo(c1x, midY - 12);
      ctx.moveTo(c1x, midY + 12);
      ctx.lineTo(c1x, botY);
      // Branch 2
      ctx.moveTo(c2x, topY);
      ctx.lineTo(c2x, midY - 12);
      ctx.moveTo(c2x, midY + 12);
      ctx.lineTo(c2x, botY);
      ctx.stroke();

      drawCapacitor(c1x, midY, 'C1', res.c1, this.dielectric !== 'none', res.v1);
      drawCapacitor(c2x, midY, 'C2', res.c2, this.dielectric === 'both', res.v2);
    } else {
      const cx = leftX + (rightX - leftX) * 0.65;
      const c1y = topY + (botY - topY) * 0.32;
      const c2y = topY + (botY - topY) * 0.68;
      ctx.strokeStyle = this.switchOn ? '#2563eb' : '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rightX, topY);
      ctx.lineTo(cx, topY);
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, c1y - 12);
      ctx.moveTo(cx, c1y + 12);
      ctx.lineTo(cx, c2y - 12);
      ctx.moveTo(cx, c2y + 12);
      ctx.lineTo(cx, botY);
      ctx.stroke();

      drawCapacitor(cx, c1y, 'C1', res.c1, this.dielectric !== 'none', res.v1);
      drawCapacitor(cx, c2y, 'C2', res.c2, this.dielectric === 'both', res.v2);
    }

    // Right-side Voltage Meter with V_LIMIT
    const mX = w * 0.75;
    const mY = 24;
    const mW = w * 0.22;
    const mH = h - 48;
    const meterMaxV = Math.max(15, this.vBat + 3);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this.breakdown ? '#ef4444' : this.solved ? '#22c55e' : '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(mX, mY, mW, mH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('耐圧電圧計', mX + mW / 2, mY + 24);

    // Analog gauge arc
    const gaugeCx = mX + mW / 2;
    const gaugeCy = mY + 96;
    const gaugeR = Math.min(mW * 0.38, 54);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(gaugeCx, gaugeCy, gaugeR, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Red danger zone
    const limitAng = Math.PI + Math.min(0.95, this.vLimit / meterMaxV) * Math.PI;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(gaugeCx, gaugeCy, gaugeR, limitAng, Math.PI * 2);
    ctx.stroke();

    // Needle
    const shownV = this.switchOn ? res.vMax * this.chargeAnim : 0;
    const needleAng = Math.PI + Math.min(1, shownV / meterMaxV) * Math.PI;
    ctx.strokeStyle = shownV > this.vLimit ? '#ef4444' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gaugeCx, gaugeCy);
    ctx.lineTo(
      gaugeCx + Math.cos(needleAng) * (gaugeR - 6),
      gaugeCy + Math.sin(needleAng) * (gaugeR - 6)
    );
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px "Chakra Petch", sans-serif';
    ctx.fillText(`${shownV.toFixed(1)} V`, gaugeCx, gaugeCy + 24);

    ctx.fillStyle = '#ef4444';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(`LIMIT: ${this.vLimit.toFixed(1)} V`, gaugeCx, gaugeCy + 44);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`目標 C合成: ${this.targetC.toFixed(1)} μF`, gaugeCx, mY + mH - 34);
    ctx.fillStyle = Math.abs(res.cTotal - this.targetC) <= 0.15 ? '#4ade80' : '#38bdf8';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillText(`現在: ${res.cTotal.toFixed(2)} μF`, gaugeCx, mY + mH - 14);
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    const res = this.computeCircuit();
    return {
      conn: this.conn,
      dielectric: this.dielectric,
      switchOn: this.switchOn,
      cTotal: Number(res.cTotal.toFixed(2)),
      vMax: Number(res.vMax.toFixed(2)),
      breakdown: this.breakdown,
      solved: this.solved,
    };
  }
}
