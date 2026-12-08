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

const TRACK_LEN = 72; // meters
const GOAL_MIN = 53;
const GOAL_MAX = 65;

export class Stage3Momentum implements PhysicsStage {
  private cb!: StageCallbacks;

  private massRatio = 1.0; // m1 / m2 (m2 = 2.0 kg)
  private e = 0.6; // restitution coefficient 0..1

  private running = false;
  private collided = false;
  private solved = false;

  private x1 = 10;
  private v1 = 10;
  private x2 = 28;
  private v2 = 0;

  private kBefore = 0;
  private kAfter = 0;

  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;
  private launchBtn: HTMLButtonElement | null = null;
  private slowMo = false;
  private pausedReplay = false;
  private bonusClaimed = false;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.slowMo = false;
    this.pausedReplay = false;
    this.bonusClaimed = false;
    this.resetBalls();

    controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>質量比 m1 / m2（m2 = 2.0 kg）</span>
          <span class="control-val" id="s3-ratio-val">${this.massRatio.toFixed(1)}</span>
        </div>
        <input type="range" class="cyber-slider" id="s3-ratio" min="0.5" max="3.0" step="0.1" value="${this.massRatio}" />
        <div class="slider-bounds"><span>0.5</span><span>1.5</span><span>3.0</span></div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>反発係数 e ／ 0.25x スロー観察</span>
          <span class="control-val" id="s3-e-val">${this.e.toFixed(2)}</span>
        </div>
        <input type="range" class="cyber-slider" id="s3-e" min="0" max="1" step="0.05" value="${this.e}" />
        <div class="btn-row">
          <button class="btn-secondary" id="s3-slowmo" style="font-size:11px; padding:5px 9px;">🎞 0.25x スロー: OFF</button>
          <button class="btn-secondary" id="s3-pause" style="font-size:11px; padding:5px 9px;">⏸ 一時停止</button>
          <button class="btn-secondary" id="s3-snap" style="font-size:11px; padding:5px 9px;">🎯 v2最大タップ</button>
        </div>
      </div>
      <button class="btn-fire" id="s3-launch">
        <span>LAUNCH（衝突）</span>
        <small>標的球をGOALへ</small>
      </button>
    `;

    const ratioSlider = controlsHost.querySelector<HTMLInputElement>('#s3-ratio')!;
    const eSlider = controlsHost.querySelector<HTMLInputElement>('#s3-e')!;
    const ratioVal = controlsHost.querySelector('#s3-ratio-val')!;
    const eVal = controlsHost.querySelector('#s3-e-val')!;
    const slowBtn = controlsHost.querySelector<HTMLButtonElement>('#s3-slowmo')!;
    const pauseBtn = controlsHost.querySelector<HTMLButtonElement>('#s3-pause')!;
    const snapBtn = controlsHost.querySelector<HTMLButtonElement>('#s3-snap')!;
    this.launchBtn = controlsHost.querySelector('#s3-launch');

    ratioSlider.addEventListener('input', () => {
      this.massRatio = Number(ratioSlider.value);
      ratioVal.textContent = this.massRatio.toFixed(1);
      if (!this.running) this.resetBalls();
      audio.playTick();
    });

    eSlider.addEventListener('input', () => {
      this.e = Number(eSlider.value);
      eVal.textContent = this.e.toFixed(2);
      if (!this.running) this.resetBalls();
      audio.playTick();
    });

    slowBtn.addEventListener('click', () => {
      this.slowMo = !this.slowMo;
      slowBtn.classList.toggle('active', this.slowMo);
      slowBtn.textContent = this.slowMo ? '🎞 0.25x スロー: ON' : '🎞 0.25x スロー: OFF';
      audio.playClick();
    });

    pauseBtn.addEventListener('click', () => {
      this.pausedReplay = !this.pausedReplay;
      pauseBtn.classList.toggle('active', this.pausedReplay);
      pauseBtn.textContent = this.pausedReplay ? '▶ 再開' : '⏸ 一時停止';
      audio.playClick();
    });

    snapBtn.addEventListener('click', () => {
      if (!this.running && !this.collided) {
        this.cb.showToast('先に LAUNCH で衝突させ、球Bが弾かれた直後（減速前）を狙おう！', 'info', 2000);
        return;
      }
      if (this.collided && this.x2 >= 27.5 && this.x2 <= 35.5 && this.v2 > 1.0) {
        this.pausedReplay = true;
        pauseBtn.classList.add('active');
        pauseBtn.textContent = '▶ 再開';
        if (!this.bonusClaimed) {
          this.bonusClaimed = true;
          audio.playTargetHit();
          this.cb.onBonus?.('slowmo', '衝突直後の球B最大速度フレームを捕捉！');
          this.cb.showToast('🎯 瞬間タップ成功！衝突直後の最大速度フレームを捕捉（ボーナス獲得）！', 'success', 2400);
        } else {
          this.cb.showToast('🎯 完璧な最大速度フレーム！（ボーナス獲得済み）', 'info', 1800);
        }
      } else {
        audio.playQuizWrong();
        this.cb.showToast('惜しい！球Aが球Bに衝突した直後〜34m減速ゾーン前の瞬間を狙おう！', 'info', 2000);
      }
    });

    this.launchBtn?.addEventListener('click', () => {
      this.pausedReplay = false;
      pauseBtn.classList.remove('active');
      pauseBtn.textContent = '⏸ 一時停止';
      this.launch();
    });
  }

  private resetBalls(): void {
    this.running = false;
    this.collided = false;
    this.solved = false;
    this.x1 = 10;
    this.v1 = 10.0;
    this.x2 = 28;
    this.v2 = 0;
    const m1 = this.massRatio * 2.0;
    this.kBefore = 0.5 * m1 * this.v1 * this.v1;
    this.kAfter = this.kBefore;
    if (this.launchBtn) this.launchBtn.disabled = false;
  }

  public launch(): void {
    if (this.running) return;
    this.resetBalls();
    this.running = true;
    if (this.launchBtn) this.launchBtn.disabled = true;
    audio.playLaunch();
  }

  private toScreenX(wx: number, w: number): number {
    const pad = 34;
    return pad + (wx / TRACK_LEN) * (w - pad * 2);
  }

  public update(dt: number): void {
    if (!this.running || this.pausedReplay) return;

    const simDt = dt * 1.4 * (this.slowMo ? 0.25 : 1.0);
    this.x1 += this.v1 * simDt;
    this.x2 += this.v2 * simDt;

    // Collision check between ball 1 and ball 2
    if (!this.collided && this.x1 + 2.4 >= this.x2 - 2.4) {
      this.collided = true;
      const m2 = 2.0;
      const m1 = this.massRatio * m2;
      const u1 = this.v1;
      const u2 = this.v2;

      this.v1 = (m1 * u1 + m2 * u2 - m2 * this.e * (u1 - u2)) / (m1 + m2);
      this.v2 = (m1 * u1 + m2 * u2 + m1 * this.e * (u1 - u2)) / (m1 + m2);

      this.kAfter = 0.5 * m1 * this.v1 * this.v1 + 0.5 * m2 * this.v2 * this.v2;
      audio.playClick();
      const hitX = this.toScreenX((this.x1 + this.x2) / 2, this.lastW);
      spawnSparks(this.sparks, hitX, this.lastH * 0.56, 14);
    }

    // After collision, apply gentle magnetic braking zone past x=34 so v2' determines stopping position!
    // Stopping distance from x=34 is v2^2 / (2 * a). With a = 1.9 m/s^2:
    // v2 = 9.0 -> d = 21.3 -> x_stop = 55.3 (inside GOAL 53..65!)
    // v2 = 10.5 -> d = 29.0 -> x_stop = 63.0 (inside GOAL!)
    if (this.collided && this.x2 >= 34) {
      const decel = 1.9;
      this.v2 = Math.max(0, this.v2 - decel * simDt);
    }

    // Check overshoot
    if (this.x2 >= TRACK_LEN - 1.5) {
      this.running = false;
      if (this.launchBtn) this.launchBtn.disabled = false;
      spawnSparks(this.sparks, this.toScreenX(TRACK_LEN - 1.5, this.lastW), this.lastH * 0.56, 28);
      audio.playSpark();
      this.cb.showToast('速度過多でオーバーシュート！質量比か e を下げよう', 'fail', 2200);
      return;
    }

    // Check ball 2 stopped
    if (this.collided && this.v2 <= 0.05) {
      this.v2 = 0;
      this.running = false;
      if (this.launchBtn) this.launchBtn.disabled = false;

      if (this.x2 >= GOAL_MIN && this.x2 <= GOAL_MAX) {
        this.solved = true;
        audio.playTargetHit();
        this.cb.showToast('GOAL ZONE 停止成功！立式・確認クイズへ！', 'success', 2200);
        this.cb.onSolve();
      } else {
        audio.playSpark();
        this.cb.showToast('GOAL に届きませんでした！質量比か e を上げよう', 'fail', 2200);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const trackY = h * 0.62;
    const xStart = this.toScreenX(0, w);
    const xEnd = this.toScreenX(TRACK_LEN, w);
    const goalX1 = this.toScreenX(GOAL_MIN, w);
    const goalX2 = this.toScreenX(GOAL_MAX, w);
    const brakeX = this.toScreenX(34, w);

    // Magnetic braking zone shading
    ctx.save();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.05)';
    ctx.fillRect(brakeX, trackY - 58, xEnd - brakeX, 58);
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('磁気減速ゾーン (a = -1.9 m/s²)', brakeX + 8, trackY - 42);

    // Goal zone
    ctx.fillStyle = this.solved ? 'rgba(22, 163, 74, 0.18)' : 'rgba(234, 88, 12, 0.14)';
    ctx.strokeStyle = this.solved ? '#16a34a' : '#ea580c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(goalX1, trackY - 72, goalX2 - goalX1, 72, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.solved ? '#15803d' : '#c2410c';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL ZONE', (goalX1 + goalX2) / 2, trackY - 52);
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('53m 〜 65m', (goalX1 + goalX2) / 2, trackY - 36);

    // Track floor
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xStart, trackY);
    ctx.lineTo(xEnd, trackY);
    ctx.stroke();

    // Bumper wall at right end
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(xEnd - 4, trackY - 50, 8, 50);

    // Meter ticks
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    for (let m = 0; m <= 70; m += 10) {
      const tx = this.toScreenX(m, w);
      ctx.beginPath();
      ctx.moveTo(tx, trackY);
      ctx.lineTo(tx, trackY + 6);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillText(`${m}m`, tx, trackY + 19);
    }
    ctx.restore();

    // Ball 1 (Striker)
    const r1 = 16 + this.massRatio * 4.5;
    const b1x = this.toScreenX(this.x1, w);
    const b1y = trackY - r1;
    ctx.save();
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b1x, b1y, r1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A', b1x, b1y + 4);

    // Velocity vector for Ball 1
    if (Math.abs(this.v1) > 0.2) {
      const vecLen = this.v1 * 7.5;
      drawArrow(ctx, b1x, b1y - r1 - 14, b1x + vecLen, b1y - r1 - 14, '#2563eb', 3, 9);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillText(`v1 = ${this.v1.toFixed(1)} m/s`, b1x + vecLen / 2, b1y - r1 - 22);
    }
    ctx.restore();

    // Ball 2 (Target)
    const r2 = 20;
    const b2x = this.toScreenX(this.x2, w);
    const b2y = trackY - r2;
    ctx.save();
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b2x, b2y, r2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B', b2x, b2y + 4);

    // Velocity vector for Ball 2
    if (Math.abs(this.v2) > 0.2) {
      const vecLen = this.v2 * 7.5;
      drawArrow(ctx, b2x, b2y - r2 - 14, b2x + vecLen, b2y - r2 - 14, '#ea580c', 3, 9);
      ctx.fillStyle = '#c2410c';
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillText(`v2 = ${this.v2.toFixed(1)} m/s`, b2x + vecLen / 2, b2y - r2 - 22);
    }
    ctx.restore();

    // Energy & Momentum HUD
    const m1 = this.massRatio * 2.0;
    const loss = Math.max(0, this.kBefore - this.kAfter);
    const lossPct = this.kBefore > 0 ? Math.round((loss / this.kBefore) * 100) : 0;

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 12, 372, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`m1 = ${m1.toFixed(1)} kg  /  m2 = 2.0 kg  /  反発係数 e = ${this.e.toFixed(2)}`, 24, 32);
    ctx.fillStyle = '#2563eb';
    ctx.fillText(`衝突前運動エネルギー K0 = ${this.kBefore.toFixed(0)} J`, 24, 50);
    ctx.fillStyle = loss > 1 ? '#dc2626' : '#15803d';
    ctx.fillText(
      this.collided
        ? `衝突後 K = ${this.kAfter.toFixed(0)} J（損失 ΔK = -${loss.toFixed(0)} J / ${lossPct}%）`
        : '衝突待機中：速度ベクトルとエネルギー変化を観察しよう',
      24,
      68
    );
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.running = false;
  }

  public getDebugState(): Record<string, unknown> {
    return {
      massRatio: this.massRatio,
      e: this.e,
      x1: Number(this.x1.toFixed(2)),
      x2: Number(this.x2.toFixed(2)),
      v2: Number(this.v2.toFixed(2)),
      solved: this.solved,
    };
  }
}
