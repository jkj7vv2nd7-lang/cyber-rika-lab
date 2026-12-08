import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type SubMode = 'lens' | 'young';

// Young's double slit constants: L = 1.0 m = 1000 mm, target detector at y = 2.0 mm (m=1)
// Δx = L * λ / d. For d = 0.30 mm, λ = 600 nm (0.0006 mm) => Δx = 1000 * 0.0006 / 0.30 = 2.0 mm!
const YOUNG_L_MM = 1000;
const DETECTOR_Y_MM = 2.0;

function wavelengthToRgb(nm: number): string {
  if (nm < 440) return '#7c3aed';
  if (nm < 490) return '#2563eb';
  if (nm < 520) return '#06b6d4';
  if (nm < 565) return '#16a34a';
  if (nm < 595) return '#eab308';
  if (nm < 630) return '#f97316';
  return '#dc2626';
}

export class Stage7OpticsYoung implements PhysicsStage {
  private canvas!: HTMLCanvasElement;
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private mode: SubMode = 'lens';
  private lensSolved = false;
  private youngSolved = false;
  private quizTriggered = false;

  // Part A: Convex lens (normalized X 0.20..0.72, focal length fNorm = 0.24, screen at 0.80 => target lensX = 0.56)
  private lensNormX = 0.34;
  private readonly focalNorm = 0.24;
  private readonly screenNormX = 0.80;
  private draggingLens = false;

  // Part B: Young's experiment
  private slitD = 0.50; // 0.20 to 0.80 mm
  private lambdaNm = 500; // 400 to 700 nm

  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  private boundDown = (e: PointerEvent) => this.onPointerDown(e);
  private boundMove = (e: PointerEvent) => this.onPointerMove(e);
  private boundUp = () => { this.draggingLens = false; };

  public mount(canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.canvas = canvas;
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.mode = 'lens';
    this.lensSolved = false;
    this.youngSolved = false;
    this.quizTriggered = false;
    this.lensNormX = 0.34;
    this.slitD = 0.50;
    this.lambdaNm = 500;
    this.sparks = [];

    canvas.addEventListener('pointerdown', this.boundDown);
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);

    this.renderControls();
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.mode !== 'lens') return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    if (Math.abs(nx - this.lensNormX) < 0.08) {
      this.draggingLens = true;
      audio.playTick();
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.draggingLens || this.mode !== 'lens') return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    this.lensNormX = Math.max(0.22, Math.min(0.72, nx));
    const slider = this.controlsHost.querySelector<HTMLInputElement>('#s7-lens-x');
    const valEl = this.controlsHost.querySelector('#s7-lens-val');
    if (slider) slider.value = String(Math.round(this.lensNormX * 100));
    if (valEl) valEl.textContent = `x = ${Math.round(this.lensNormX * 100)} cm`;
  }

  private getFringeSpacingMm(): number {
    return (YOUNG_L_MM * (this.lambdaNm * 1e-6)) / this.slitD;
  }

  private isYoungAligned(): boolean {
    const dx = this.getFringeSpacingMm();
    // Check if any bright fringe m = 1, 2, 3 hits DETECTOR_Y_MM within 0.14 mm
    for (let m = 1; m <= 3; m++) {
      if (Math.abs(m * dx - DETECTOR_Y_MM) <= 0.14) return true;
    }
    return false;
  }

  private renderControls(): void {
    const lMark = this.lensSolved ? ' ✓' : '';
    const yMark = this.youngSolved ? ' ✓' : '';

    if (this.mode === 'lens') {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>ミッション切替（2つクリアでクイズ）</span>
            <span class="control-val">${(this.lensSolved ? 1 : 0) + (this.youngSolved ? 1 : 0)} / 2</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary active" id="s7-tab-lens">① 凸レンズ結像${lMark}</button>
            <button class="btn-secondary" id="s7-tab-young">② ヤングの干渉${yMark}</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>凸レンズ位置（ドラッグまたはスライダー）</span>
            <span class="control-val" id="s7-lens-val">x = ${Math.round(this.lensNormX * 100)} cm</span>
          </div>
          <input type="range" class="cyber-slider" id="s7-lens-x" min="22" max="72" step="1" value="${Math.round(this.lensNormX * 100)}" />
          <div class="slider-bounds"><span>左 (22cm)</span><span>焦点距離 f = 24cm</span><span>右 (72cm)</span></div>
        </div>
        <button class="btn-fire" id="s7-lock-lens">
          <span>結像ロック</span>
          <small>スクリーンに焦点を結ぶ</small>
        </button>
      `;

      const slider = this.controlsHost.querySelector<HTMLInputElement>('#s7-lens-x')!;
      const valEl = this.controlsHost.querySelector('#s7-lens-val')!;
      slider.addEventListener('input', () => {
        this.lensNormX = Number(slider.value) / 100;
        valEl.textContent = `x = ${slider.value} cm`;
        audio.playTick();
      });

      this.controlsHost.querySelector('#s7-lock-lens')?.addEventListener('click', () => {
        const focusErr = Math.abs(this.lensNormX + this.focalNorm - this.screenNormX);
        if (focusErr <= 0.025) {
          this.lensSolved = true;
          audio.playTargetHit();
          this.checkBothSolved('凸レンズ結像クリア！');
        } else {
          spawnSparks(this.sparks, this.lastW * this.screenNormX, this.lastH * 0.5, 22);
          audio.playSpark();
          this.cb.showToast('焦点がスクリーンからずれています！レンズを動かして1点に集めよう', 'fail', 2200);
        }
      });
    } else {
      const dx = this.getFringeSpacingMm();
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>スリット間隔 d（Δx = Lλ/d = ${dx.toFixed(2)} mm）</span>
            <span class="control-val" id="s7-d-val">d = ${this.slitD.toFixed(2)} mm</span>
          </div>
          <input type="range" class="cyber-slider" id="s7-d" min="0.20" max="0.80" step="0.05" value="${this.slitD}" />
          <div class="btn-row">
            <button class="btn-secondary" id="s7-tab-lens">① 凸レンズ${lMark}</button>
            <button class="btn-secondary active" id="s7-tab-young">② ヤング干渉${yMark}</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>光の波長 λ（検出器 y = ${DETECTOR_Y_MM.toFixed(1)} mm）</span>
            <span class="control-val" id="s7-lam-val">λ = ${this.lambdaNm} nm</span>
          </div>
          <input type="range" class="cyber-slider" id="s7-lam" min="400" max="700" step="10" value="${this.lambdaNm}" />
          <div class="slider-bounds"><span>400nm (紫)</span><span>550nm (緑)</span><span>700nm (赤)</span></div>
        </div>
        <button class="btn-fire" id="s7-lock-young">
          <span>明線ロック</span>
          <small>検出器に明線を合わせる</small>
        </button>
      `;

      const dSlider = this.controlsHost.querySelector<HTMLInputElement>('#s7-d')!;
      const lamSlider = this.controlsHost.querySelector<HTMLInputElement>('#s7-lam')!;
      const dVal = this.controlsHost.querySelector('#s7-d-val')!;
      const lamVal = this.controlsHost.querySelector('#s7-lam-val')!;

      dSlider.addEventListener('input', () => {
        this.slitD = Number(dSlider.value);
        dVal.textContent = `d = ${this.slitD.toFixed(2)} mm`;
        audio.playTick();
      });
      lamSlider.addEventListener('input', () => {
        this.lambdaNm = Number(lamSlider.value);
        lamVal.textContent = `λ = ${this.lambdaNm} nm`;
        audio.playTick();
      });

      this.controlsHost.querySelector('#s7-lock-young')?.addEventListener('click', () => {
        if (this.isYoungAligned()) {
          this.youngSolved = true;
          audio.playTargetHit();
          this.checkBothSolved('ヤングの干渉縞アライメントクリア！');
        } else {
          spawnSparks(this.sparks, this.lastW * 0.80, this.lastH * 0.34, 24);
          audio.playSpark();
          this.cb.showToast(`明線間隔 Δx = ${this.getFringeSpacingMm().toFixed(2)} mm です。y = 2.0 mm の検出器に明線を重ねよう！`, 'fail', 2400);
        }
      });
    }

    this.controlsHost.querySelector('#s7-tab-lens')?.addEventListener('click', () => {
      if (this.mode !== 'lens') {
        this.mode = 'lens';
        audio.playClick();
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#s7-tab-young')?.addEventListener('click', () => {
      if (this.mode !== 'young') {
        this.mode = 'young';
        audio.playClick();
        this.renderControls();
      }
    });
  }

  private checkBothSolved(msg: string): void {
    if (this.lensSolved && this.youngSolved && !this.quizTriggered) {
      this.quizTriggered = true;
      this.cb.showToast('光波ミッション完全制覇！立式・確認クイズへ！', 'success', 2200);
      this.cb.onSolve();
    } else if (!this.youngSolved) {
      this.cb.showToast(`${msg} 次は「② ヤングの干渉」に挑戦！`, 'info', 2500);
      this.mode = 'young';
      this.renderControls();
    } else if (!this.lensSolved) {
      this.cb.showToast(`${msg} 次は「① 凸レンズ結像」に挑戦！`, 'info', 2500);
      this.mode = 'lens';
      this.renderControls();
    }
  }

  public update(_dt: number): void {
    // Passive ray & interference rendering
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    if (this.mode === 'lens') {
      this.renderLens(ctx, w, h);
    } else {
      this.renderYoung(ctx, w, h);
    }
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderLens(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);

    const midY = h * 0.54;
    const lensX = this.lensNormX * w;
    const focusX = (this.lensNormX + this.focalNorm) * w;
    const screenX = this.screenNormX * w;
    const focused = Math.abs(this.lensNormX + this.focalNorm - this.screenNormX) <= 0.025;

    ctx.save();
    // Optical axis
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(24, midY);
    ctx.lineTo(w - 24, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Parallel light rays from left -> lens -> focus -> screen
    const rayOffsets = [-68, -34, 0, 34, 68];
    ctx.strokeStyle = focused ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 2.6;
    for (const dy of rayOffsets) {
      const y0 = midY + dy;
      ctx.beginPath();
      ctx.moveTo(24, y0);
      ctx.lineTo(lensX, y0);
      // Extend line from (lensX, y0) through (focusX, midY) to screenX
      const slope = (midY - y0) / (focusX - lensX);
      const yAtScreen = y0 + slope * (screenX - lensX);
      ctx.lineTo(screenX, yAtScreen);
      ctx.stroke();
    }

    // Convex Lens (draggable)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(lensX, midY, 16, 86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0369a1';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('凸レンズ (ドラッグ可)', lensX, midY - 96);

    // Focal point marker
    ctx.fillStyle = focused ? '#16a34a' : '#f97316';
    ctx.beginPath();
    ctx.arc(focusX, midY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText('焦点 F', focusX, midY + 24);

    // Target Screen
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(screenX, midY - 95, 14, 190);
    // Spot glow on screen
    const spotRadius = Math.max(5, Math.abs(focusX - screenX) * 0.42);
    ctx.fillStyle = focused ? 'rgba(34, 197, 94, 0.85)' : 'rgba(56, 189, 248, 0.45)';
    ctx.beginPath();
    ctx.ellipse(screenX - 2, midY, 5, Math.min(82, spotRadius), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillText('ターゲットスクリーン', screenX + 4, midY - 104);

    // Top-left HUD
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(16, 14, 290, 50, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('① 凸レンズ：平行光線をスクリーンに結像', 26, 33);
    ctx.fillStyle = focused ? '#16a34a' : '#2563eb';
    ctx.fillText(
      focused ? '焦点一致！結像ロックを押そう！' : `スクリーン位置: 80cm / 現在焦点: ${Math.round((this.lensNormX + this.focalNorm) * 100)}cm`,
      26,
      52
    );
    ctx.restore();
  }

  private renderYoung(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Dark optical bench backdrop for vivid spectral fringes
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const midY = h * 0.52;
    const slitX = w * 0.24;
    const screenX = w * 0.76;
    const lightColor = wavelengthToRgb(this.lambdaNm);
    const dxMm = this.getFringeSpacingMm();
    const pxPerMm = 32; // 2.0 mm => 64 px above center
    const aligned = this.isYoungAligned();

    // Incoming laser beam
    ctx.fillStyle = lightColor;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(20, midY - 34, slitX - 20, 68);
    ctx.globalAlpha = 1;

    // Double slit barrier
    const slitGapPx = this.slitD * 44;
    ctx.fillStyle = '#475569';
    ctx.fillRect(slitX - 5, 24, 10, midY - slitGapPx / 2 - 28);
    ctx.fillRect(slitX - 5, midY - slitGapPx / 2 + 8, 10, slitGapPx - 16);
    ctx.fillRect(slitX - 5, midY + slitGapPx / 2 + 4, 10, h - 24 - (midY + slitGapPx / 2 + 4));

    const s1y = midY - slitGapPx / 2;
    const s2y = midY + slitGapPx / 2;

    // Rays to m=1 bright fringe
    const m1Y = midY - dxMm * pxPerMm;
    ctx.strokeStyle = lightColor;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(slitX + 5, s1y);
    ctx.lineTo(screenX, m1Y);
    ctx.moveTo(slitX + 5, s2y);
    ctx.lineTo(screenX, m1Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Interference fringe pattern on screen
    const screenH = h - 56;
    const screenTop = 28;
    for (let py = screenTop; py < screenTop + screenH; py += 2) {
      const yMm = (midY - py) / pxPerMm;
      const intensity = Math.pow(Math.cos((Math.PI * yMm) / dxMm), 2);
      ctx.fillStyle = lightColor;
      ctx.globalAlpha = intensity * 0.95;
      ctx.fillRect(screenX, py, 24, 2);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(screenX, screenTop, 24, screenH);

    // Target Detector at y = +DETECTOR_Y_MM
    const detY = midY - DETECTOR_Y_MM * pxPerMm;
    ctx.fillStyle = aligned ? '#22c55e' : '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(screenX + 28, detY - 12, 84, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(aligned ? '検出器 HIT!' : '検出器 2.0mm', screenX + 70, detY + 4);

    // Center axis label m=0
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.fillText('m = 0', screenX + 30, midY + 4);

    // HUD box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = aligned ? '#22c55e' : lightColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(16, 14, 285, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('② ヤングの干渉実験 (d sinθ = mλ)', 26, 33);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`d = ${this.slitD.toFixed(2)} mm , λ = ${this.lambdaNm} nm , L = 1.0 m`, 26, 51);
    ctx.fillStyle = aligned ? '#4ade80' : '#facc15';
    ctx.fillText(`明線間隔 Δx = Lλ/d = ${dxMm.toFixed(2)} mm`, 26, 68);
    ctx.restore();
  }

  public unmount(): void {
    this.canvas.removeEventListener('pointerdown', this.boundDown);
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
  }

  public getDebugState(): Record<string, unknown> {
    return {
      mode: this.mode,
      lensSolved: this.lensSolved,
      youngSolved: this.youngSolved,
      lensNormX: Number(this.lensNormX.toFixed(2)),
      slitD: this.slitD,
      lambdaNm: this.lambdaNm,
      fringeSpacingMm: Number(this.getFringeSpacingMm().toFixed(2)),
    };
  }
}
