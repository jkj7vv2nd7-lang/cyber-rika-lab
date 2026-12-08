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

type SubMode = 'lorentz' | 'induction';

export class Stage10LorentzInduction implements PhysicsStage {
  private canvas!: HTMLCanvasElement;
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private mode: SubMode = 'lorentz';
  private lorentzSolved = false;
  private inductionSolved = false;
  private quizTriggered = false;

  // Part A: Lorentz force (+q fired right into magnetic field B)
  // bDir: 1 = × (into screen -> curves UP), -1 = ・ (out of screen -> curves DOWN)
  private bDir: 1 | -1 = -1;
  private bStrength = 0.6; // 0.25 to 1.20 T (target ~0.70 T with bDir = 1)
  private firing = false;
  private px = 0;
  private py = 0;
  private pvx = 0;
  private pvy = 0;
  private trail: { x: number; y: number }[] = [];

  // Part B: Electromagnetic induction (magnet sliding through coil)
  private magnetNormX = 0.22; // 0.14 to 0.78 (coil centered at 0.56)
  private draggingMagnet = false;
  private lastMagnetNormX = 0.22;
  private magnetVel = 0;
  private inducedV = 0;
  private peakV = 0;
  private autoSlideSpeed = 0.45; // for button/slider pulse
  private autoSliding = false;

  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  private boundDown = (e: PointerEvent) => this.onPointerDown(e);
  private boundMove = (e: PointerEvent) => this.onPointerMove(e);
  private boundUp = () => { this.draggingMagnet = false; };

  public mount(canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.canvas = canvas;
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.mode = 'lorentz';
    this.lorentzSolved = false;
    this.inductionSolved = false;
    this.quizTriggered = false;
    this.bDir = -1;
    this.bStrength = 0.6;
    this.firing = false;
    this.trail = [];
    this.magnetNormX = 0.22;
    this.lastMagnetNormX = 0.22;
    this.inducedV = 0;
    this.peakV = 0;
    this.autoSliding = false;
    this.sparks = [];

    canvas.addEventListener('pointerdown', this.boundDown);
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);
    this.renderControls();
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.mode !== 'induction') return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    if (Math.abs(nx - this.magnetNormX) < 0.12) {
      this.draggingMagnet = true;
      this.autoSliding = false;
      audio.playTick();
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.draggingMagnet || this.mode !== 'induction') return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    this.magnetNormX = Math.max(0.14, Math.min(0.78, nx));
  }

  private fireParticle(): void {
    this.firing = true;
    this.px = 0.12;
    this.py = 0.56;
    this.pvx = 0.42; // normalized screen units / s
    this.pvy = 0;
    this.trail = [{ x: this.px, y: this.py }];
    audio.playLaunch();
  }

  private renderControls(): void {
    const aMark = this.lorentzSolved ? ' ✓' : '';
    const bMark = this.inductionSolved ? ' ✓' : '';

    if (this.mode === 'lorentz') {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>磁場 B の向き（正電荷 +q 照射）</span>
            <span class="control-val">${(this.lorentzSolved ? 1 : 0) + (this.inductionSolved ? 1 : 0)} / 2</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.bDir === 1 ? 'active' : ''}" id="s10-b-in">× 紙面表→裏</button>
            <button class="btn-secondary ${this.bDir === -1 ? 'active' : ''}" id="s10-b-out">・ 紙面裏→表</button>
            <button class="btn-secondary" id="s10-tab-ind">② 電磁誘導${bMark}</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>磁束密度 B（r = mv / qB）</span>
            <span class="control-val" id="s10-b-val">B = ${this.bStrength.toFixed(2)} T</span>
          </div>
          <input type="range" class="cyber-slider" id="s10-b" min="0.25" max="1.20" step="0.05" value="${this.bStrength}" />
          <div class="slider-bounds"><span>0.25 T</span><span>0.70 T</span><span>1.20 T</span></div>
        </div>
        <button class="btn-fire" id="s10-fire">
          <span>粒子ビーム発射</span>
          <small>コレクターへ誘導</small>
        </button>
      `;

      const bSlider = this.controlsHost.querySelector<HTMLInputElement>('#s10-b')!;
      const bVal = this.controlsHost.querySelector('#s10-b-val')!;
      bSlider.addEventListener('input', () => {
        this.bStrength = Number(bSlider.value);
        bVal.textContent = `B = ${this.bStrength.toFixed(2)} T`;
        audio.playTick();
      });

      this.controlsHost.querySelector('#s10-b-in')?.addEventListener('click', () => {
        this.bDir = 1;
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#s10-b-out')?.addEventListener('click', () => {
        this.bDir = -1;
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#s10-fire')?.addEventListener('click', () => {
        this.fireParticle();
      });
    } else {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>ミッション切替（磁石ドラッグ可）</span>
            <span class="control-val">${(this.lorentzSolved ? 1 : 0) + (this.inductionSolved ? 1 : 0)} / 2</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary" id="s10-tab-lor">① ローレンツ力${aMark}</button>
            <button class="btn-secondary active" id="s10-tab-ind">② 電磁誘導${bMark}</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>磁石スライド速度（目標誘導電圧 ≧ 6.0 V）</span>
            <span class="control-val" id="s10-spd-val">v = ${this.autoSlideSpeed.toFixed(2)} m/s</span>
          </div>
          <input type="range" class="cyber-slider" id="s10-spd" min="0.15" max="1.20" step="0.05" value="${this.autoSlideSpeed}" />
          <div class="slider-bounds"><span>遅い (低電圧)</span><span>中速</span><span>高速 (高電圧)</span></div>
        </div>
        <button class="btn-fire" id="s10-slide">
          <span>磁石スライド</span>
          <small>コイル内を通過</small>
        </button>
      `;

      const spdSlider = this.controlsHost.querySelector<HTMLInputElement>('#s10-spd')!;
      const spdVal = this.controlsHost.querySelector('#s10-spd-val')!;
      spdSlider.addEventListener('input', () => {
        this.autoSlideSpeed = Number(spdSlider.value);
        spdVal.textContent = `v = ${this.autoSlideSpeed.toFixed(2)} m/s`;
        audio.playTick();
      });
      this.controlsHost.querySelector('#s10-slide')?.addEventListener('click', () => {
        this.magnetNormX = 0.16;
        this.lastMagnetNormX = 0.16;
        this.peakV = 0;
        this.autoSliding = true;
        audio.playLaunch();
      });
    }

    this.controlsHost.querySelector('#s10-tab-lor')?.addEventListener('click', () => {
      if (this.mode !== 'lorentz') {
        this.mode = 'lorentz';
        audio.playClick();
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#s10-tab-ind')?.addEventListener('click', () => {
      if (this.mode !== 'induction') {
        this.mode = 'induction';
        audio.playClick();
        this.renderControls();
      }
    });
  }

  private checkBothSolved(msg: string): void {
    if (this.lorentzSolved && this.inductionSolved && !this.quizTriggered) {
      this.quizTriggered = true;
      this.cb.showToast('電磁気2大法則クリア！立式・確認クイズへ！', 'success', 2200);
      this.cb.onSolve();
    } else if (!this.inductionSolved) {
      this.cb.showToast(`${msg} 次は「② 電磁誘導」に挑戦！`, 'info', 2500);
      this.mode = 'induction';
      this.renderControls();
    } else if (!this.lorentzSolved) {
      this.cb.showToast(`${msg} 次は「① ローレンツ力」に挑戦！`, 'info', 2500);
      this.mode = 'lorentz';
      this.renderControls();
    }
  }

  public update(dt: number): void {
    // Part A physics
    if (this.firing) {
      const sub = 6;
      const h = dt / sub;
      for (let i = 0; i < sub; i++) {
        // Magnetic field region: x in [0.26, 0.80]
        if (this.px >= 0.26 && this.px <= 0.80) {
          // F = q v x B. For +q moving right (+x):
          // B into screen (bDir = 1) => force UP (-y in canvas)
          // B out of screen (bDir = -1) => force DOWN (+y in canvas)
          const omega = this.bDir * this.bStrength * 2.55;
          const ax = omega * this.pvy;
          const ay = -omega * this.pvx;
          this.pvx += ax * h;
          this.pvy += ay * h;
        }
        this.px += this.pvx * h;
        this.py += this.pvy * h;

        // Collector zone at top-right: x in [0.66, 0.78], y in [0.14, 0.28]
        if (this.px >= 0.64 && this.px <= 0.79 && this.py >= 0.12 && this.py <= 0.29) {
          this.firing = false;
          this.lorentzSolved = true;
          audio.playTargetHit();
          this.checkBothSolved('ローレンツ力でコレクター命中！');
          return;
        }

        // Out of bounds
        if (this.px < 0.02 || this.px > 0.96 || this.py < 0.04 || this.py > 0.94) {
          this.firing = false;
          spawnSparks(this.sparks, this.px * this.lastW, this.py * this.lastH, 24);
          audio.playSpark();
          this.cb.showToast(
            this.bDir === -1
              ? '下へ曲がりました！フレミング左手の法則で磁場向きを「×」に変えよう！'
              : 'コレクターを外れました！磁束密度 B を微調整しよう！',
            'fail',
            2400
          );
          return;
        }
      }
      this.trail.push({ x: this.px, y: this.py });
      if (this.trail.length > 220) this.trail.shift();
    }

    // Part B physics: magnet sliding through coil at x = 0.56
    if (this.mode === 'induction') {
      if (this.autoSliding) {
        this.magnetNormX += this.autoSlideSpeed * 0.95 * dt;
        if (this.magnetNormX >= 0.76) {
          this.autoSliding = false;
          if (!this.inductionSolved && this.peakV < 6.0) {
            audio.playSpark();
            this.cb.showToast(`最大誘導電圧 ${this.peakV.toFixed(1)} V！もっと速く磁石を通過させよう（目標 6.0 V）`, 'fail', 2300);
          }
        }
      }

      const rawVel = (this.magnetNormX - this.lastMagnetNormX) / Math.max(0.005, dt);
      this.lastMagnetNormX = this.magnetNormX;
      this.magnetVel = this.magnetVel * 0.7 + rawVel * 0.3;

      // Flux gradient peaks when magnet enters/exits coil near x = 0.56
      const distCoil = Math.abs(this.magnetNormX - 0.56);
      const coupling = Math.exp(-Math.pow(distCoil / 0.14, 2));
      this.inducedV = Math.min(12, Math.abs(this.magnetVel) * coupling * 9.5);
      if (this.inducedV > this.peakV) {
        this.peakV = this.inducedV;
      }

      if (!this.inductionSolved && this.peakV >= 6.0) {
        this.inductionSolved = true;
        this.autoSliding = false;
        audio.playTargetHit();
        this.checkBothSolved(`誘導起電力 ${this.peakV.toFixed(1)} V 達成！`);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    if (this.mode === 'lorentz') {
      this.renderLorentz(ctx, w, h);
    } else {
      this.renderInduction(ctx, w, h);
    }
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderLorentz(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);

    const fieldL = w * 0.26;
    const fieldR = w * 0.80;
    const fieldT = h * 0.12;
    const fieldB = h * 0.88;

    ctx.save();
    // Uniform magnetic field zone
    ctx.fillStyle = this.bDir === 1 ? 'rgba(37, 99, 235, 0.08)' : 'rgba(13, 148, 136, 0.08)';
    ctx.strokeStyle = this.bDir === 1 ? '#3b82f6' : '#14b8a6';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.fillRect(fieldL, fieldT, fieldR - fieldL, fieldB - fieldT);
    ctx.strokeRect(fieldL, fieldT, fieldR - fieldL, fieldB - fieldT);
    ctx.setLineDash([]);

    // Draw × or ・ grid symbols
    ctx.fillStyle = this.bDir === 1 ? 'rgba(37, 99, 235, 0.42)' : 'rgba(13, 148, 136, 0.45)';
    ctx.font = '700 18px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    for (let x = fieldL + 36; x < fieldR - 20; x += 56) {
      for (let y = fieldT + 34; y < fieldB - 18; y += 52) {
        ctx.fillText(this.bDir === 1 ? '×' : '・', x, y);
      }
    }

    // Particle gun on left
    const gunY = h * 0.56;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(w * 0.04, gunY - 18, w * 0.09, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillText('+q 銃', w * 0.085, gunY + 4);
    drawArrow(ctx, w * 0.13, gunY, w * 0.22, gunY, '#f97316', 3, 9);

    // Collector target at top-right
    const colX = w * 0.64;
    const colY = h * 0.12;
    const colW = w * 0.15;
    const colH = h * 0.17;
    ctx.fillStyle = this.lorentzSolved ? 'rgba(34, 197, 94, 0.25)' : 'rgba(234, 88, 12, 0.22)';
    ctx.strokeStyle = this.lorentzSolved ? '#16a34a' : '#ea580c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(colX, colY, colW, colH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = this.lorentzSolved ? '#15803d' : '#c2410c';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(this.lorentzSolved ? 'COLLECTED ✓' : 'コレクター', colX + colW / 2, colY + colH / 2 + 4);

    // Particle trail
    if (this.trail.length > 1) {
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      this.trail.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * w, pt.y * h);
        else ctx.lineTo(pt.x * w, pt.y * h);
      });
      ctx.stroke();
    }

    // Active particle
    if (this.firing) {
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.px * w, this.py * h, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Info card
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 14, 240, 50, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('① ローレンツ力 (F = qvB)', 24, 33);
    ctx.fillStyle = '#2563eb';
    ctx.fillText(`磁場: ${this.bDir === 1 ? '× (表→裏)' : '・ (裏→表)'} , B = ${this.bStrength.toFixed(2)} T`, 24, 52);
    ctx.restore();
  }

  private renderInduction(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);

    const midY = h * 0.56;
    const coilX = w * 0.56;
    const coilW = 110;
    const coilH = 88;
    const magX = this.magnetNormX * w;
    const magW = 104;
    const magH = 38;

    ctx.save();
    // Guide rail
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, midY);
    ctx.lineTo(w * 0.82, midY);
    ctx.stroke();

    // Solenoid coil back loops
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const lx = coilX - coilW / 2 + 12 + i * 17;
      ctx.beginPath();
      ctx.ellipse(lx, midY, 10, coilH / 2, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
    }

    // Bar magnet (N red on right, S blue on left) - draggable!
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(magX - magW / 2, midY - magH / 2, magW / 2, magH);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(magX, midY - magH / 2, magW / 2, magH);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(magX - magW / 2, midY - magH / 2, magW, magH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S', magX - magW / 4, midY + 5);
    ctx.fillText('N', magX + magW / 4, midY + 5);
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('ドラッグで高速スライド可', magX, midY + magH / 2 + 18);

    // Solenoid coil front loops
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 6; i++) {
      const lx = coilX - coilW / 2 + 12 + i * 17;
      ctx.beginPath();
      ctx.ellipse(lx, midY, 10, coilH / 2, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }

    // Voltmeter above coil
    const vmX = w * 0.72;
    const vmY = 22;
    const vmW = w * 0.24;
    const vmH = 122;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this.peakV >= 6.0 ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(vmX, vmY, vmW, vmH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('誘導起電力メーター', vmX + vmW / 2, vmY + 24);
    ctx.fillStyle = this.inducedV >= 6.0 ? '#4ade80' : '#38bdf8';
    ctx.font = '700 22px "Chakra Petch", sans-serif';
    ctx.fillText(`${this.inducedV.toFixed(1)} V`, vmX + vmW / 2, vmY + 58);

    // Peak bar
    const barW = vmW - 24;
    ctx.fillStyle = '#334155';
    ctx.fillRect(vmX + 12, vmY + 72, barW, 12);
    ctx.fillStyle = this.peakV >= 6.0 ? '#22c55e' : '#f59e0b';
    ctx.fillRect(vmX + 12, vmY + 72, Math.min(1, this.peakV / 10) * barW, 12);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillText(`最大: ${this.peakV.toFixed(1)} V / 目標 6.0 V`, vmX + vmW / 2, vmY + 104);

    // Top-left info
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 14, 290, 50, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('② ファラデーの電磁誘導 (V = -N ΔΦ/Δt)', 24, 33);
    ctx.fillStyle = '#0d9488';
    ctx.fillText('磁石を素早くコイルに通して 6.0 V 以上を発生させよ！', 24, 52);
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
      lorentzSolved: this.lorentzSolved,
      inductionSolved: this.inductionSolved,
      bDir: this.bDir,
      bStrength: this.bStrength,
      peakV: Number(this.peakV.toFixed(2)),
    };
  }
}
