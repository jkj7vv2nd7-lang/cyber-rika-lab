import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

const R1_CM = 12.0; // Distance S1 -> Sensor
const R2_CM = 18.0; // Distance S2 -> Sensor
const PATH_DIFF = Math.abs(R2_CM - R1_CM); // 6.0 cm

export class Stage6WaveInterference implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private wavelength = 4.0; // 1.5 to 6.0 cm, step 0.5
  private phaseInverted = false; // false = 同位相(0), true = 逆位相(π)
  private time = 0;
  private gateOpen = false;
  private gateProgress = 0; // 0..1
  private dopplerSpeed = 0; // -0.3..0.3 (visual demo of Doppler shift)
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;
  private slowMo = false;
  private pausedWave = false;
  private bonusClaimed = false;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.wavelength = 4.0;
    this.phaseInverted = false;
    this.time = 0;
    this.gateOpen = false;
    this.gateProgress = 0;
    this.dopplerSpeed = 0;
    this.slowMo = false;
    this.pausedWave = false;
    this.bonusClaimed = false;
    this.sparks = [];
    this.renderControls();
  }

  private getInterferenceAmplitude(): number {
    // Constructive amplitude at sensor: |cos(pi * (Δr/λ) + Δφ/2)|
    const ratio = PATH_DIFF / this.wavelength;
    const phiOffset = this.phaseInverted ? Math.PI / 2 : 0;
    return Math.abs(Math.cos(Math.PI * ratio + phiOffset));
  }

  private renderControls(): void {
    const amp = this.getInterferenceAmplitude();
    const stateLabel = amp >= 0.94 ? '腹（強め合い）' : amp <= 0.2 ? '節（弱め合い）' : '中間波';

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>波長 λ（経路差 |r1 - r2| = ${PATH_DIFF.toFixed(1)} cm）</span>
          <span class="control-val" id="s6-lam-val">λ = ${this.wavelength.toFixed(1)} cm</span>
        </div>
        <input type="range" class="cyber-slider" id="s6-lam" min="1.5" max="6.0" step="0.5" value="${this.wavelength}" />
        <div class="slider-bounds"><span>1.5 cm</span><span>3.0 cm</span><span>6.0 cm</span></div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>位相差 ／ 0.25x スロー観察</span>
          <span class="control-val" id="s6-state-val">${stateLabel}</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${!this.phaseInverted ? 'active' : ''}" id="s6-phase-same" style="font-size:11px; padding:5px 8px;">同位相</button>
          <button class="btn-secondary ${this.phaseInverted ? 'active' : ''}" id="s6-phase-inv" style="font-size:11px; padding:5px 8px;">逆位相</button>
          <button class="btn-secondary ${this.slowMo ? 'active' : ''}" id="s6-slowmo" style="font-size:11px; padding:5px 8px;">🎞 0.25x</button>
          <button class="btn-secondary ${this.pausedWave ? 'active' : ''}" id="s6-pause" style="font-size:11px; padding:5px 8px;">${this.pausedWave ? '▶' : '⏸'}</button>
          <button class="btn-secondary" id="s6-snap" style="font-size:11px; padding:5px 8px;">🎯 山/谷タップ</button>
        </div>
      </div>
      <button class="btn-fire" id="s6-check">
        <span>センサー判定</span>
        <small>腹(強め合い)で開門</small>
      </button>
    `;

    const lamSlider = this.controlsHost.querySelector<HTMLInputElement>('#s6-lam')!;
    const lamVal = this.controlsHost.querySelector('#s6-lam-val')!;
    const stateVal = this.controlsHost.querySelector('#s6-state-val')!;

    const refreshLabels = () => {
      const a = this.getInterferenceAmplitude();
      lamVal.textContent = `λ = ${this.wavelength.toFixed(1)} cm`;
      stateVal.textContent = a >= 0.94 ? '腹（強め合い）' : a <= 0.2 ? '節（弱め合い）' : '中間波';
    };

    lamSlider.addEventListener('input', () => {
      this.wavelength = Number(lamSlider.value);
      refreshLabels();
      audio.playTick();
    });

    this.controlsHost.querySelector('#s6-phase-same')?.addEventListener('click', () => {
      this.phaseInverted = false;
      audio.playClick();
      this.renderControls();
    });

    this.controlsHost.querySelector('#s6-phase-inv')?.addEventListener('click', () => {
      this.phaseInverted = true;
      audio.playClick();
      this.renderControls();
    });

    this.controlsHost.querySelector('#s6-slowmo')?.addEventListener('click', () => {
      this.slowMo = !this.slowMo;
      audio.playClick();
      this.renderControls();
    });

    this.controlsHost.querySelector('#s6-pause')?.addEventListener('click', () => {
      this.pausedWave = !this.pausedWave;
      audio.playClick();
      this.renderControls();
    });

    this.controlsHost.querySelector('#s6-snap')?.addEventListener('click', () => {
      const phasePeak = Math.abs(Math.sin(this.time * 10));
      if (phasePeak >= 0.78 && this.getInterferenceAmplitude() >= 0.8) {
        this.pausedWave = true;
        if (!this.bonusClaimed) {
          this.bonusClaimed = true;
          audio.playTargetHit();
          this.cb.onBonus?.('slowmo', '定常波の腹・最大変位フレームを捕捉！');
          this.cb.showToast('🎯 最大変位（山・谷）フレーム捕捉！スロー観察ボーナス獲得！', 'success', 2300);
        } else {
          this.cb.showToast('🎯 最大変位フレーム捕捉！（ボーナス獲得済み）', 'info', 1800);
        }
        this.renderControls();
      } else {
        audio.playQuizWrong();
        this.cb.showToast('まず腹（強め合い）を作り、センサーが大きく上下に振れた瞬間を狙おう！', 'info', 2100);
      }
    });

    this.controlsHost.querySelector('#s6-check')?.addEventListener('click', () => {
      const a = this.getInterferenceAmplitude();
      if (a >= 0.94) {
        this.gateOpen = true;
        audio.playTargetHit();
        this.cb.showToast('強め合い（腹）を検出！サイバーゲート開放！', 'success', 2400);
        this.cb.onSolve();
      } else {
        spawnSparks(this.sparks, this.lastW * 0.78, this.lastH * 0.42, 26);
        audio.playSpark();
        const ratio = (PATH_DIFF / this.wavelength).toFixed(2);
        const hint = this.phaseInverted
          ? '逆位相では経路差/λ が半整数（0.5, 1.5, …）で腹になります！'
          : '同位相では経路差/λ が整数（1, 2, 3, …）で腹になります！';
        this.cb.showToast(`弱め合い（Δr/λ = ${ratio}）！${hint}`, 'fail', 2500);
      }
    });
  }

  public update(dt: number): void {
    if (!this.pausedWave) {
      this.time += dt * (this.slowMo ? 0.25 : 1.0);
      this.dopplerSpeed = Math.sin(this.time * 1.4) * 0.22;
    }
    if (this.gateOpen && this.gateProgress < 1) {
      this.gateProgress = Math.min(1, this.gateProgress + dt * 2.2);
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    // Left-side layout matching sketch_04: wave tank on left/center, door sensor & gate on right
    const s1x = w * 0.16;
    const s1y = h * 0.30;
    const s2x = w * 0.16;
    const s2y = h * 0.72;

    const gateX = w * 0.76;
    const sensorX = gateX - 18;
    const sensorY = h * 0.38;

    const amp = this.getInterferenceAmplitude();
    const isAntinode = amp >= 0.94;
    const lamPx = this.wavelength * 16; // visual pixel wavelength

    ctx.save();
    // Clip wave field to tank area left of gate
    ctx.beginPath();
    ctx.rect(12, 12, gateX - 12, h - 24);
    ctx.clip();

    // Subtle tank water tint
    ctx.fillStyle = 'rgba(224, 242, 254, 0.38)';
    ctx.fillRect(12, 12, gateX - 12, h - 24);

    // Concentric ripples from S1 and S2
    const phaseShift = (this.time * 54) % lamPx;
    const maxR = Math.hypot(gateX, h);

    const drawRipples = (sx: number, sy: number, phaseExtra: number, crestCol: string, troughCol: string) => {
      for (let r = phaseShift + phaseExtra; r < maxR; r += lamPx) {
        if (r < 6) continue;
        const fade = Math.max(0.12, 1 - r / maxR);
        // Crest (solid)
        ctx.strokeStyle = crestCol;
        ctx.globalAlpha = fade * 0.8;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Trough (dashed, half wavelength behind)
        const rTrough = r - lamPx * 0.5;
        if (rTrough > 6) {
          ctx.strokeStyle = troughCol;
          ctx.globalAlpha = fade * 0.45;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(sx, sy, rTrough, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
    };

    drawRipples(s1x, s1y, 0, '#2563eb', '#60a5fa');
    drawRipples(s2x, s2y, this.phaseInverted ? lamPx * 0.5 : 0, '#0d9488', '#5eead4');

    // Path lines r1, r2 to sensor
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(s1x, s1y);
    ctx.lineTo(sensorX, sensorY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(13, 148, 136, 0.55)';
    ctx.beginPath();
    ctx.moveTo(s2x, s2y);
    ctx.lineTo(sensorX, sensorY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Path length labels
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#1d4ed8';
    ctx.textAlign = 'center';
    ctx.fillText(`r1 = ${R1_CM.toFixed(1)} cm`, (s1x + sensorX) * 0.5, (s1y + sensorY) * 0.5 - 8);
    ctx.fillStyle = '#0f766e';
    ctx.fillText(`r2 = ${R2_CM.toFixed(1)} cm`, (s2x + sensorX) * 0.52, (s2y + sensorY) * 0.5 + 16);

    ctx.restore();

    // Draw wave sources S1 and S2
    const drawSource = (x: number, y: number, label: string, col: string) => {
      const pulse = 1 + Math.sin(this.time * 6 + (label === 'S2' && this.phaseInverted ? Math.PI : 0)) * 0.16;
      ctx.save();
      ctx.fillStyle = col;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 16 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 5);
      ctx.restore();
    };
    drawSource(s1x, s1y, 'S1', '#2563eb');
    drawSource(s2x, s2y, 'S2', '#0d9488');

    // Cyber Gate on the right
    ctx.save();
    const gap = this.gateProgress * (h * 0.34);
    const midGateY = h * 0.5;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gateX, 14, 20, Math.max(0, midGateY - 14 - gap));
    ctx.fillRect(gateX, midGateY + gap, 20, Math.max(0, h - 14 - (midGateY + gap)));

    // Energy barrier strip
    ctx.strokeStyle = this.gateOpen ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gateX + 10, 14);
    ctx.lineTo(gateX + 10, h - 14);
    ctx.stroke();

    // Door Sensor module
    const vib = Math.sin(this.time * 10) * amp * 8;
    ctx.fillStyle = isAntinode ? '#22c55e' : amp <= 0.2 ? '#94a3b8' : '#f59e0b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sensorX, sensorY + vib * 0.35, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isAntinode ? '腹!' : '検出', sensorX, sensorY + vib * 0.35 + 4);

    // Right-side telemetry panel (Sensor Amplitude + Doppler monitor)
    const panelX = gateX + 30;
    const panelW = Math.max(120, w - panelX - 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = isAntinode ? '#22c55e' : '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(panelX, 18, panelW, h - 36, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ドアセンサー', panelX + 12, 42);

    // Amplitude bar
    const barX = panelX + 12;
    const barY = 54;
    const barW = panelW - 24;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 18, 6);
    ctx.fill();
    ctx.fillStyle = isAntinode ? '#22c55e' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(6, barW * amp), 18, 6);
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(`合成振幅: ${(amp * 100).toFixed(0)}%`, barX, barY + 34);
    ctx.fillText(`Δr / λ = ${(PATH_DIFF / this.wavelength).toFixed(2)}`, barX, barY + 52);
    ctx.fillStyle = isAntinode ? '#4ade80' : '#facc15';
    ctx.fillText(this.gateOpen ? 'GATE: OPEN' : isAntinode ? '腹を検出！判定可' : 'GATE: LOCKED', barX, barY + 72);

    // Doppler frequency shift mini-monitor
    const dopY = barY + 98;
    if (dopY + 56 < h - 20) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.beginPath();
      ctx.moveTo(barX, dopY - 10);
      ctx.lineTo(barX + barW, dopY - 10);
      ctx.stroke();
      const fBase = 440;
      const fObs = fBase / (1 - this.dopplerSpeed);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('ドップラー参考', barX, dopY + 6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`f' = ${fObs.toFixed(0)} Hz`, barX, dopY + 24);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillText("f' = f·V/(V-vs)", barX, dopY + 40);
    }

    // Top-left formula badge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(18, 16, 268, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('2波源の干渉（実線: 山 / 破線: 谷）', 28, 34);
    ctx.fillStyle = '#2563eb';
    ctx.fillText(
      `経路差 Δr = ${PATH_DIFF.toFixed(1)} cm , ${this.phaseInverted ? '逆位相' : '同位相'}`,
      28,
      52
    );
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      wavelength: this.wavelength,
      phaseInverted: this.phaseInverted,
      amplitude: Number(this.getInterferenceAmplitude().toFixed(2)),
      gateOpen: this.gateOpen,
    };
  }
}
