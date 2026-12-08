import { audio } from '../audio';
import {
  PhysicsStage,
  StageCallbacks,
  drawArrow,
  drawCyberGrid,
} from './StageBase';

import { CustomStageParams } from '../types';

const G = 9.8;

export class Stage2Moment implements PhysicsStage {
  private cb!: StageCallbacks;
  private canvas: HTMLCanvasElement | null = null;

  // Left fixed weight: default 4.0 kg at -3.0 m => torque = 12.0 * g CCW
  private leftMass = 4.0;
  private leftDist = 3.0;

  // Right movable weight
  private rightMass = 3.0;
  private rightDist = 2.0; // 0.5 to 5.0 m (balanced at 4.0m when mass=3kg)

  private beamAngle = -0.22; // radians, negative = tilted left down
  private angularVel = 0;
  private balancedTimer = 0;
  private solved = false;
  private dragging = false;

  private distSlider: HTMLInputElement | null = null;
  private distValEl: HTMLElement | null = null;

  private pointerDownHandler = (e: PointerEvent) => this.onPointerDown(e);
  private pointerMoveHandler = (e: PointerEvent) => this.onPointerMove(e);
  private pointerUpHandler = () => {
    this.dragging = false;
  };

  constructor(customParams?: CustomStageParams) {
    if (customParams) {
      if (Number.isFinite(customParams.leftMass)) this.leftMass = Math.max(2, Math.min(6, customParams.leftMass));
      if (Number.isFinite(customParams.leftDist)) this.leftDist = Math.max(1.5, Math.min(4.5, customParams.leftDist));
    }
  }

  public mount(canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.canvas = canvas;
    this.rightMass = 3.0;
    this.rightDist = 2.0;
    this.beamAngle = -0.22;
    this.angularVel = 0;
    this.balancedTimer = 0;
    this.solved = false;

    canvas.addEventListener('pointerdown', this.pointerDownHandler);
    window.addEventListener('pointermove', this.pointerMoveHandler);
    window.addEventListener('pointerup', this.pointerUpHandler);

    controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>右おもりの位置 L（ドラッグ可）</span>
          <span class="control-val" id="s2-dist-val">${this.rightDist.toFixed(1)} m</span>
        </div>
        <input type="range" class="cyber-slider" id="s2-dist" min="0.5" max="5.0" step="0.1" value="${this.rightDist}" />
        <div class="slider-bounds"><span>0.5 m</span><span>2.5 m</span><span>5.0 m</span></div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>右おもりの質量 m2</span>
          <span class="control-val" id="s2-mass-val">${this.rightMass.toFixed(1)} kg</span>
        </div>
        <div class="btn-row" id="s2-mass-btns">
          <button class="btn-secondary" data-m="2">2 kg</button>
          <button class="btn-secondary active" data-m="3">3 kg</button>
          <button class="btn-secondary" data-m="4">4 kg</button>
          <button class="btn-secondary" data-m="6">6 kg</button>
        </div>
      </div>
      <button class="btn-fire" id="s2-check">
        <span>つり合い判定</span>
        <small>水平を1.5秒維持でもOK</small>
      </button>
    `;

    this.distSlider = controlsHost.querySelector('#s2-dist');
    this.distValEl = controlsHost.querySelector('#s2-dist-val');
    const massValEl = controlsHost.querySelector('#s2-mass-val')!;

    this.distSlider?.addEventListener('input', () => {
      this.rightDist = Number(this.distSlider!.value);
      if (this.distValEl) this.distValEl.textContent = `${this.rightDist.toFixed(1)} m`;
      audio.playTick();
    });

    controlsHost.querySelectorAll('#s2-mass-btns button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = Number((btn as HTMLElement).dataset.m);
        this.rightMass = m;
        massValEl.textContent = `${m.toFixed(1)} kg`;
        controlsHost.querySelectorAll('#s2-mass-btns button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        audio.playClick();
      });
    });

    controlsHost.querySelector('#s2-check')?.addEventListener('click', () => {
      const diff = Math.abs(this.rightMass * this.rightDist - this.leftMass * this.leftDist);
      if (diff <= 0.35) {
        this.completeStage();
      } else {
        audio.playSpark();
        this.cb.showToast('モーメントがつり合っていません！再調整しよう', 'fail', 2000);
      }
    });
  }

  private onPointerDown(e: PointerEvent): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const cx = rect.width / 2;
    if (px >= cx) {
      this.dragging = true;
      this.updateDistFromPointer(px, rect.width);
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragging || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    this.updateDistFromPointer(px, rect.width);
  }

  private updateDistFromPointer(px: number, width: number): void {
    const cx = width / 2;
    const halfBeamPx = Math.min(width * 0.4, 300);
    const meters = ((px - cx) / halfBeamPx) * 5.0;
    this.rightDist = Math.round(Math.min(5.0, Math.max(0.5, meters)) * 10) / 10;
    if (this.distSlider) this.distSlider.value = String(this.rightDist);
    if (this.distValEl) this.distValEl.textContent = `${this.rightDist.toFixed(1)} m`;
  }

  private completeStage(): void {
    if (this.solved) return;
    this.solved = true;
    audio.playTargetHit();
    this.cb.showToast('剛体のつり合い達成！立式・確認クイズへ！', 'success', 2200);
    this.cb.onSolve();
  }

  public update(dt: number): void {
    const leftTorque = this.leftMass * this.leftDist; // CCW
    const rightTorque = this.rightMass * this.rightDist; // CW
    const netTorque = rightTorque - leftTorque; // positive tilts right down

    // Rotational physics with restoring spring around 0 when close & damping
    const alpha = netTorque * 0.22 - this.beamAngle * 0.45 - this.angularVel * 3.8;
    this.angularVel += alpha * dt;
    this.beamAngle += this.angularVel * dt;

    const maxTilt = 0.34;
    if (this.beamAngle > maxTilt) {
      this.beamAngle = maxTilt;
      this.angularVel = Math.min(0, this.angularVel * -0.2);
    } else if (this.beamAngle < -maxTilt) {
      this.beamAngle = -maxTilt;
      this.angularVel = Math.max(0, this.angularVel * -0.2);
    }

    if (!this.solved) {
      if (Math.abs(netTorque) <= 0.35 && Math.abs(this.beamAngle) < 0.05) {
        this.balancedTimer += dt;
        if (this.balancedTimer >= 1.5) {
          this.completeStage();
        }
      } else {
        this.balancedTimer = Math.max(0, this.balancedTimer - dt * 1.5);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);

    const cx = w / 2;
    const fulcrumY = h * 0.56;
    const halfBeam = Math.min(w * 0.4, 300);
    const pxPerM = halfBeam / 5.0;

    // Ground platform
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx - halfBeam - 30, fulcrumY + 54, (halfBeam + 30) * 2, 10);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - halfBeam - 30, fulcrumY + 54);
    ctx.lineTo(cx + halfBeam + 30, fulcrumY + 54);
    ctx.stroke();

    // Fulcrum triangle
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(cx, fulcrumY);
    ctx.lineTo(cx - 36, fulcrumY + 54);
    ctx.lineTo(cx + 36, fulcrumY + 54);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('支点 O', cx, fulcrumY + 42);
    ctx.restore();

    // Horizontal reference dashed line
    ctx.save();
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.35)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfBeam - 20, fulcrumY);
    ctx.lineTo(cx + halfBeam + 20, fulcrumY);
    ctx.stroke();
    ctx.restore();

    // Rotated beam + weights
    ctx.save();
    ctx.translate(cx, fulcrumY);
    ctx.rotate(this.beamAngle);

    // Beam bar
    ctx.fillStyle = '#eff6ff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-halfBeam, -10, halfBeam * 2, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Graduated meter ticks
    ctx.fillStyle = '#475569';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (let m = -5; m <= 5; m++) {
      const tx = m * pxPerM;
      ctx.beginPath();
      ctx.moveTo(tx, -10);
      ctx.lineTo(tx, -2);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (m !== 0) {
        ctx.fillText(`${Math.abs(m)}m`, tx, 24);
      }
    }

    // Left fixed weight
    const lx = -this.leftDist * pxPerM;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lx - 26, -54, 52, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillText(`${this.leftMass} kg`, lx, -28);
    ctx.font = '700 10px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('固定', lx, -42);

    // Right movable weight
    const rx = this.rightDist * pxPerM;
    const rw = 44 + this.rightMass * 3;
    ctx.fillStyle = this.dragging ? '#1d4ed8' : '#2563eb';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(rx - rw / 2, -56, rw, 46, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillText(`${this.rightMass} kg`, rx, -28);
    ctx.font = '700 10px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText('ドラッグ', rx, -43);

    // Force vectors downward
    drawArrow(ctx, lx, 10, lx, 10 + this.leftMass * 9, '#dc2626', 3, 9);
    drawArrow(ctx, rx, 10, rx, 10 + this.rightMass * 9, '#2563eb', 3, 9);

    ctx.restore();

    // Live torque telemetry HUD
    const mLeft = this.leftMass * G * this.leftDist;
    const mRight = this.rightMass * G * this.rightDist;
    const diff = mRight - mLeft;
    const balanced = Math.abs(this.rightMass * this.rightDist - this.leftMass * this.leftDist) <= 0.35;

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.strokeStyle = balanced ? '#16a34a' : '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 12, 290, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#dc2626';
    ctx.fillText(`左モーメント (反時計): ${mLeft.toFixed(1)} N·m  (${this.leftMass}kg × ${this.leftDist}m)`, 24, 33);
    ctx.fillStyle = '#2563eb';
    ctx.fillText(`右モーメント (時計):   ${mRight.toFixed(1)} N·m  (${this.rightMass}kg × ${this.rightDist.toFixed(1)}m)`, 24, 53);
    ctx.fillStyle = balanced ? '#15803d' : '#334155';
    ctx.fillText(
      balanced
        ? `つり合い安定中… ${Math.min(100, Math.round((this.balancedTimer / 1.5) * 100))}%`
        : `正味モーメント ΔM = ${diff >= 0 ? '+' : ''}${diff.toFixed(1)} N·m`,
      24,
      74
    );
    ctx.restore();
  }

  public unmount(): void {
    this.canvas?.removeEventListener('pointerdown', this.pointerDownHandler);
    window.removeEventListener('pointermove', this.pointerMoveHandler);
    window.removeEventListener('pointerup', this.pointerUpHandler);
  }

  public getDebugState(): Record<string, unknown> {
    return {
      rightMass: this.rightMass,
      rightDist: this.rightDist,
      beamAngle: Number(this.beamAngle.toFixed(3)),
      balancedTimer: Number(this.balancedTimer.toFixed(2)),
      solved: this.solved,
    };
  }
}
