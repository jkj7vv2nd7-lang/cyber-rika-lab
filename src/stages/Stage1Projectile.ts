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

const G = 9.8;
const WORLD_W = 66; // meters
const WORLD_H = 38; // meters

const LAUNCH_X = 5;
const LAUNCH_Y = 3.2;

const WALL_W = 3.2;
const TARGET_R = 3.6;

export class Stage1Projectile implements PhysicsStage {
  private cb!: StageCallbacks;
  private wallX = 30;
  private wallH = 16.5;
  private targetX = 55;
  private targetY = 15.5;

  private angleDeg = 48;
  private speedV0 = 25;

  private flying = false;
  private solved = false;
  private t = 0;
  private projX = LAUNCH_X;
  private projY = LAUNCH_Y;
  private vx = 0;
  private vy = 0;

  private trail: { x: number; y: number }[] = [];
  private ghostTrail: { x: number; y: number }[] = [];
  private sparks: SparkParticle[] = [];
  private lastScreenW = 800;
  private lastScreenH = 400;
  private pulseTime = 0;

  private fireBtn: HTMLButtonElement | null = null;
  private angleInput: HTMLInputElement | null = null;
  private speedInput: HTMLInputElement | null = null;

  constructor(customParams?: CustomStageParams) {
    if (customParams) {
      if (Number.isFinite(customParams.wallX)) this.wallX = Math.max(18, Math.min(42, customParams.wallX));
      if (Number.isFinite(customParams.wallH)) this.wallH = Math.max(8, Math.min(22, customParams.wallH));
      if (Number.isFinite(customParams.targetX)) this.targetX = Math.max(44, Math.min(60, customParams.targetX));
      if (Number.isFinite(customParams.targetY)) this.targetY = Math.max(6, Math.min(24, customParams.targetY));
    }
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.flying = false;
    this.solved = false;
    this.trail = [];
    this.ghostTrail = [];
    this.sparks = [];
    this.projX = LAUNCH_X;
    this.projY = LAUNCH_Y;

    controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>発射角度 θ スライダー</span>
          <span class="control-val" id="s1-angle-val">${this.angleDeg}°</span>
        </div>
        <input type="range" class="cyber-slider" id="s1-angle" min="15" max="75" step="1" value="${this.angleDeg}" />
        <div class="slider-bounds"><span>15°</span><span>45°</span><span>75°</span></div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>初速度 v0 スライダー</span>
          <span class="control-val" id="s1-speed-val">${this.speedV0.toFixed(1)} m/s</span>
        </div>
        <input type="range" class="cyber-slider" id="s1-speed" min="10" max="30" step="0.5" value="${this.speedV0}" />
        <div class="slider-bounds"><span>10 m/s</span><span>20 m/s</span><span>30 m/s</span></div>
      </div>
      <button class="btn-fire" id="s1-fire">
        <span>FIRE（発射）</span>
        <small>失敗時は火花演出</small>
      </button>
    `;

    this.angleInput = controlsHost.querySelector('#s1-angle');
    this.speedInput = controlsHost.querySelector('#s1-speed');
    this.fireBtn = controlsHost.querySelector('#s1-fire');
    const angleVal = controlsHost.querySelector('#s1-angle-val')!;
    const speedVal = controlsHost.querySelector('#s1-speed-val')!;

    this.angleInput?.addEventListener('input', () => {
      this.angleDeg = Number(this.angleInput!.value);
      angleVal.textContent = `${this.angleDeg}°`;
      audio.playTick();
    });
    this.speedInput?.addEventListener('input', () => {
      this.speedV0 = Number(this.speedInput!.value);
      speedVal.textContent = `${this.speedV0.toFixed(1)} m/s`;
      audio.playTick();
    });
    this.fireBtn?.addEventListener('click', () => this.fire());
  }

  public fire(): void {
    if (this.flying) return;
    audio.playLaunch();
    if (this.trail.length > 2) {
      this.ghostTrail = [...this.trail];
    }
    this.trail = [{ x: LAUNCH_X, y: LAUNCH_Y }];
    this.projX = LAUNCH_X;
    this.projY = LAUNCH_Y;
    const rad = (this.angleDeg * Math.PI) / 180;
    this.vx = this.speedV0 * Math.cos(rad);
    this.vy = this.speedV0 * Math.sin(rad);
    this.t = 0;
    this.flying = true;
    this.solved = false;
    if (this.fireBtn) this.fireBtn.disabled = true;
  }

  private toScreen(wx: number, wy: number, w: number, h: number): { sx: number; sy: number } {
    const padX = 28;
    const padTop = 26;
    const padBot = 30;
    const plotW = w - padX * 2;
    const plotH = h - padTop - padBot;
    return {
      sx: padX + (wx / WORLD_W) * plotW,
      sy: h - padBot - (wy / WORLD_H) * plotH,
    };
  }

  public update(dt: number): void {
    this.pulseTime += dt;
    if (!this.flying) return;

    // Sub-step integration for crisp wall & target collision
    const subSteps = 6;
    const stepDt = (dt * 1.45) / subSteps; // slightly brisk visual pacing
    for (let s = 0; s < subSteps; s++) {
      this.t += stepDt;
      this.projX = LAUNCH_X + this.vx * this.t;
      this.projY = LAUNCH_Y + this.vy * this.t - 0.5 * G * this.t * this.t;

      // Record dotted trail points
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(this.projX - last.x, this.projY - last.y) >= 1.4) {
        this.trail.push({ x: this.projX, y: this.projY });
      }

      // Check target hit
      const distTarget = Math.hypot(this.projX - this.targetX, this.projY - this.targetY);
      if (distTarget <= TARGET_R + 0.6) {
        this.flying = false;
        this.solved = true;
        if (this.fireBtn) this.fireBtn.disabled = false;
        audio.playTargetHit();
        this.cb.showToast('TARGET 命中！立式・確認クイズへ！', 'success', 2200);
        this.cb.onSolve();
        return;
      }

      // Check wall collision
      const wallLeft = this.wallX - WALL_W / 2;
      const wallRight = this.wallX + WALL_W / 2;
      if (
        this.projX >= wallLeft - 0.5 &&
        this.projX <= wallRight + 0.5 &&
        this.projY <= this.wallH + 0.4
      ) {
        this.triggerFail();
        return;
      }

      // Check ground / out of bounds miss
      if (this.projY <= 0.4 || this.projX > WORLD_W + 2) {
        this.triggerFail();
        return;
      }
    }
  }

  private triggerFail(): void {
    this.flying = false;
    if (this.fireBtn) this.fireBtn.disabled = false;
    const pt = this.toScreen(this.projX, Math.max(0.5, this.projY), this.lastScreenW, this.lastScreenH);
    spawnSparks(this.sparks, pt.sx, pt.sy, 32);
    audio.playSpark();
    this.cb.showToast('衝突失敗！再挑戦', 'fail', 2000);
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastScreenW = w;
    this.lastScreenH = h;
    drawCyberGrid(ctx, w, h, 32);

    // Ground line
    const gLeft = this.toScreen(0, 0, w, h);
    const gRight = this.toScreen(WORLD_W, 0, w, h);
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gLeft.sx, gLeft.sy);
    ctx.lineTo(gRight.sx, gRight.sy);
    ctx.stroke();

    // Distance ticks on ground
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (let m = 0; m <= 60; m += 10) {
      const p = this.toScreen(m, 0, w, h);
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.lineTo(p.sx, p.sy + 6);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillText(`${m}m`, p.sx, p.sy + 18);
    }
    ctx.restore();

    // Previous attempt ghost trail
    if (this.ghostTrail.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      this.ghostTrail.forEach((pt, i) => {
        const s = this.toScreen(pt.x, pt.y, w, h);
        if (i === 0) ctx.moveTo(s.sx, s.sy);
        else ctx.lineTo(s.sx, s.sy);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Wall obstacle
    const wallTL = this.toScreen(this.wallX - WALL_W / 2, this.wallH, w, h);
    const wallBR = this.toScreen(this.wallX + WALL_W / 2, 0, w, h);
    const wallPxW = wallBR.sx - wallTL.sx;
    const wallPxH = wallBR.sy - wallTL.sy;

    ctx.save();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(wallTL.sx, wallTL.sy, wallPxW, wallPxH, [8, 8, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Wall label
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 15px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('壁', wallTL.sx + wallPxW / 2, wallTL.sy + wallPxH / 2 + 5);
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(`障害物 (x=${Math.round(this.wallX)}m, h=${this.wallH.toFixed(1)}m)`, wallTL.sx + wallPxW / 2, wallTL.sy - 8);
    ctx.restore();

    // Target box at top-right (matching sketch_02)
    const tgt = this.toScreen(this.targetX, this.targetY, w, h);
    const tgtR = (TARGET_R / WORLD_W) * (w - 56);
    const pulse = 1 + Math.sin(this.pulseTime * 4) * 0.06;

    ctx.save();
    ctx.fillStyle = this.solved ? '#dcfce7' : '#fff7ed';
    ctx.strokeStyle = this.solved ? '#16a34a' : '#ea580c';
    ctx.lineWidth = 3;
    const boxW = Math.max(88, tgtR * 2.5);
    const boxH = Math.max(58, tgtR * 1.85);
    ctx.beginPath();
    ctx.roundRect(tgt.sx - boxW / 2, tgt.sy - boxH / 2, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    // Pulsing target ring
    ctx.strokeStyle = this.solved ? 'rgba(22, 163, 74, 0.35)' : 'rgba(234, 88, 12, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tgt.sx, tgt.sy, tgtR * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = this.solved ? '#15803d' : '#c2410c';
    ctx.font = '700 15px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TARGET', tgt.sx, tgt.sy - 3);
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('命中でクリア', tgt.sx, tgt.sy + 14);
    ctx.restore();

    // Launcher at bottom-left
    const lPos = this.toScreen(LAUNCH_X, LAUNCH_Y, w, h);
    const rad = (this.angleDeg * Math.PI) / 180;
    const barrelLen = 36;

    ctx.save();
    // Aim preview dashed line (short)
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lPos.sx, lPos.sy);
    ctx.lineTo(
      lPos.sx + Math.cos(rad) * (barrelLen + this.speedV0 * 1.6),
      lPos.sy - Math.sin(rad) * (barrelLen + this.speedV0 * 1.6)
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Cannon barrel
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lPos.sx, lPos.sy);
    ctx.lineTo(lPos.sx + Math.cos(rad) * barrelLen, lPos.sy - Math.sin(rad) * barrelLen);
    ctx.stroke();

    // Launcher base card
    ctx.fillStyle = '#eff6ff';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(lPos.sx - 44, lPos.sy - 8, 88, 42, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('発射台', lPos.sx, lPos.sy + 10);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillText(`θ=${this.angleDeg}° v0=${this.speedV0}`, lPos.sx, lPos.sy + 26);
    ctx.restore();

    // Dotted trajectory trail + nodes
    if (this.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      this.trail.forEach((pt, i) => {
        const s = this.toScreen(pt.x, pt.y, w, h);
        if (i === 0) ctx.moveTo(s.sx, s.sy);
        else ctx.lineTo(s.sx, s.sy);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Dotted sample markers
      ctx.fillStyle = '#2563eb';
      for (let i = 0; i < this.trail.length; i += 3) {
        const s = this.toScreen(this.trail[i].x, this.trail[i].y, w, h);
        ctx.beginPath();
        ctx.arc(s.sx, s.sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Active projectile orb
    if (this.flying || this.solved) {
      const p = this.toScreen(this.projX, this.projY, w, h);
      ctx.save();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.sx - 2, p.sy - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Live telemetry badge top-left inside canvas
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(12, 10, 215, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    const vx0 = (this.speedV0 * Math.cos(rad)).toFixed(1);
    const vy0 = (this.speedV0 * Math.sin(rad)).toFixed(1);
    ctx.fillText(`g = 9.8 m/s²   t = ${this.t.toFixed(2)} s`, 22, 29);
    ctx.fillStyle = '#2563eb';
    ctx.fillText(`vx0 = ${vx0} m/s   vy0 = ${vy0} m/s`, 22, 47);
    ctx.restore();

    // Spark particles
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.flying = false;
  }

  public getDebugState(): Record<string, unknown> {
    return {
      angleDeg: this.angleDeg,
      speedV0: this.speedV0,
      flying: this.flying,
      solved: this.solved,
      projX: Number(this.projX.toFixed(2)),
      projY: Number(this.projY.toFixed(2)),
    };
  }
}
