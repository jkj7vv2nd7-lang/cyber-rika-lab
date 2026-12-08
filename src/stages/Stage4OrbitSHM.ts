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

type SubMode = 'orbit' | 'shm';

const GM = 4000; // Circular orbit at r=100 => v = sqrt(40) ≈ 6.32
const ORBIT_R0 = 100;
const SHM_MASS = 2.0; // kg
const TARGET_T = 1.4; // s -> k = 4*pi^2*2 / 1.4^2 ≈ 40.28 N/m

export class Stage4OrbitSHM implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private mode: SubMode = 'orbit';
  private orbitSolved = false;
  private shmSolved = false;
  private quizTriggered = false;

  // Orbit state
  private launchSpeed = 5.0; // 3.0 to 10.0 km/s
  private orbiting = false;
  private satX = 0;
  private satY = -ORBIT_R0;
  private satVx = 0;
  private satVy = 0;
  private orbitAngleAccum = 0;
  private lastOrbitAng = -Math.PI / 2;
  private orbitTrail: { x: number; y: number }[] = [];

  // SHM state
  private springK = 24; // 10 to 80 N/m
  private shmTime = 0;
  private waveHistory: number[] = [];
  private slowMo = false;
  private pausedSHM = false;
  private slowMoBonusClaimed = false;

  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.mode = 'orbit';
    this.orbitSolved = false;
    this.shmSolved = false;
    this.quizTriggered = false;
    this.slowMo = false;
    this.pausedSHM = false;
    this.slowMoBonusClaimed = false;
    this.resetOrbit();
    this.shmTime = 0;
    this.waveHistory = [];
    this.renderControls();
  }

  private resetOrbit(): void {
    this.orbiting = false;
    this.satX = 0;
    this.satY = -ORBIT_R0;
    this.satVx = this.launchSpeed;
    this.satVy = 0;
    this.orbitAngleAccum = 0;
    this.lastOrbitAng = -Math.PI / 2;
    this.orbitTrail = [];
  }

  private renderControls(): void {
    const orbitMark = this.orbitSolved ? ' ✓' : '';
    const shmMark = this.shmSolved ? ' ✓' : '';

    if (this.mode === 'orbit') {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>ミッション切替（2つクリアでクイズ）</span>
            <span class="control-val">${(this.orbitSolved ? 1 : 0) + (this.shmSolved ? 1 : 0)} / 2</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary active" id="s4-tab-orbit">① 円軌道${orbitMark}</button>
            <button class="btn-secondary" id="s4-tab-shm">② 単振動ばね${shmMark}</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>接線初速度 v（円軌道速度に調整）</span>
            <span class="control-val" id="s4-v-val">${this.launchSpeed.toFixed(2)} km/s</span>
          </div>
          <input type="range" class="cyber-slider" id="s4-v" min="3.0" max="10.0" step="0.05" value="${this.launchSpeed}" />
          <div class="slider-bounds"><span>3.0</span><span>6.5</span><span>10.0 km/s</span></div>
        </div>
        <button class="btn-fire" id="s4-launch">
          <span>軌道投入</span>
          <small>1周安定でクリア</small>
        </button>
      `;

      const vSlider = this.controlsHost.querySelector<HTMLInputElement>('#s4-v')!;
      const vVal = this.controlsHost.querySelector('#s4-v-val')!;
      vSlider.addEventListener('input', () => {
        this.launchSpeed = Number(vSlider.value);
        vVal.textContent = `${this.launchSpeed.toFixed(2)} km/s`;
        if (!this.orbiting) this.resetOrbit();
        audio.playTick();
      });
      this.controlsHost.querySelector('#s4-launch')?.addEventListener('click', () => {
        this.resetOrbit();
        this.orbiting = true;
        audio.playLaunch();
      });
    } else {
      const currentT = 2 * Math.PI * Math.sqrt(SHM_MASS / this.springK);
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>ミッション切替 ／ 0.25x スロー観察</span>
            <span class="control-val">${(this.orbitSolved ? 1 : 0) + (this.shmSolved ? 1 : 0)} / 2</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary" id="s4-tab-orbit">① 円軌道${orbitMark}</button>
            <button class="btn-secondary active" id="s4-tab-shm">② 単振動${shmMark}</button>
            <button class="btn-secondary ${this.slowMo ? 'active' : ''}" id="s4-slowmo" style="font-size:11px; padding:5px 8px;">🎞 0.25x</button>
            <button class="btn-secondary ${this.pausedSHM ? 'active' : ''}" id="s4-pause" style="font-size:11px; padding:5px 8px;">${this.pausedSHM ? '▶' : '⏸'}</button>
            <button class="btn-secondary" id="s4-snap" style="font-size:11px; padding:5px 8px;">🎯 v最大(a=0)</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>ばね定数 k（目標周期 T = ${TARGET_T.toFixed(2)} s）</span>
            <span class="control-val" id="s4-k-val">k=${this.springK} / T=${currentT.toFixed(2)}s</span>
          </div>
          <input type="range" class="cyber-slider" id="s4-k" min="10" max="80" step="1" value="${this.springK}" />
          <div class="slider-bounds"><span>10 N/m</span><span>45 N/m</span><span>80 N/m</span></div>
        </div>
        <button class="btn-fire" id="s4-lock">
          <span>周期ロック</span>
          <small>目標波形と同期</small>
        </button>
      `;

      const kSlider = this.controlsHost.querySelector<HTMLInputElement>('#s4-k')!;
      const kVal = this.controlsHost.querySelector('#s4-k-val')!;
      kSlider.addEventListener('input', () => {
        this.springK = Number(kSlider.value);
        const t = 2 * Math.PI * Math.sqrt(SHM_MASS / this.springK);
        kVal.textContent = `k=${this.springK} / T=${t.toFixed(2)}s`;
        audio.playTick();
      });
      this.controlsHost.querySelector('#s4-slowmo')?.addEventListener('click', () => {
        this.slowMo = !this.slowMo;
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#s4-pause')?.addEventListener('click', () => {
        this.pausedSHM = !this.pausedSHM;
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#s4-snap')?.addEventListener('click', () => {
        const omega = Math.sqrt(this.springK / SHM_MASS);
        const disp = Math.cos(omega * this.shmTime);
        if (Math.abs(disp) <= 0.24) {
          this.pausedSHM = true;
          if (!this.slowMoBonusClaimed) {
            this.slowMoBonusClaimed = true;
            audio.playTargetHit();
            this.cb.onBonus?.('slowmo', '単振動の振動中心（速さ最大・加速度0）を捕捉！');
            this.cb.showToast('🎯 振動中心（v最大・a=0）フレーム捕捉成功！ボーナス獲得！', 'success', 2400);
          } else {
            this.cb.showToast('🎯 振動中心（x≈0, a=0）を正確に捕捉！', 'info', 1800);
          }
          this.renderControls();
        } else {
          audio.playQuizWrong();
          this.cb.showToast(`現在の変位 x/A = ${disp.toFixed(2)}！おもりが中央の破線(x=0)を通過する瞬間を狙おう！`, 'info', 2200);
        }
      });
      this.controlsHost.querySelector('#s4-lock')?.addEventListener('click', () => {
        const t = 2 * Math.PI * Math.sqrt(SHM_MASS / this.springK);
        if (Math.abs(t - TARGET_T) <= 0.08) {
          this.shmSolved = true;
          audio.playTargetHit();
          this.renderControls();
          this.checkBothSolved('単振動の周期同期クリア！');
        } else {
          audio.playSpark();
          this.cb.showToast(`周期 T = ${t.toFixed(2)} s です。目標 ${TARGET_T.toFixed(2)} s に合わせよう！`, 'fail', 2000);
        }
      });
    }

    this.controlsHost.querySelector('#s4-tab-orbit')?.addEventListener('click', () => {
      if (this.mode !== 'orbit') {
        this.mode = 'orbit';
        audio.playClick();
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#s4-tab-shm')?.addEventListener('click', () => {
      if (this.mode !== 'shm') {
        this.mode = 'shm';
        audio.playClick();
        this.renderControls();
      }
    });
  }

  private checkBothSolved(msg: string): void {
    if (this.orbitSolved && this.shmSolved && !this.quizTriggered) {
      this.quizTriggered = true;
      this.cb.showToast('全ミッション突破！立式・確認クイズへ！', 'success', 2200);
      this.cb.onSolve();
    } else if (!this.shmSolved) {
      this.cb.showToast(`${msg} 次は「② 単振動ばね」に挑戦！`, 'info', 2500);
      this.mode = 'shm';
      this.renderControls();
    } else if (!this.orbitSolved) {
      this.cb.showToast(`${msg} 次は「① 円軌道」に挑戦！`, 'info', 2500);
      this.mode = 'orbit';
      this.renderControls();
    }
  }

  public update(dt: number): void {
    // Always tick SHM smoothly (respecting slowMo & pause)
    if (!this.pausedSHM) {
      this.shmTime += dt * (this.slowMo ? 0.25 : 1.0);
      const omega = Math.sqrt(this.springK / SHM_MASS);
      const disp = Math.cos(omega * this.shmTime);
      this.waveHistory.push(disp);
      if (this.waveHistory.length > 160) this.waveHistory.shift();
    }

    // Update orbital gravity simulation
    if (this.orbiting) {
      const subSteps = 8;
      const h = (dt * 11.5) / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const r2 = this.satX * this.satX + this.satY * this.satY;
        const r = Math.sqrt(r2);
        if (r < 28) {
          // Crashed into planet
          this.orbiting = false;
          spawnSparks(this.sparks, this.lastW / 2, this.lastH / 2, 30);
          audio.playSpark();
          this.cb.showToast('惑星に墜落！速度を上げて円軌道を維持しよう', 'fail', 2100);
          return;
        }
        if (r > 180) {
          this.orbiting = false;
          audio.playSpark();
          this.cb.showToast('軌道離脱（脱出）！速度を少し下げよう', 'fail', 2100);
          return;
        }

        const ax = (-GM * this.satX) / (r2 * r);
        const ay = (-GM * this.satY) / (r2 * r);
        this.satVx += ax * h;
        this.satVy += ay * h;
        this.satX += this.satVx * h;
        this.satY += this.satVy * h;

        const ang = Math.atan2(this.satY, this.satX);
        let dAng = ang - this.lastOrbitAng;
        if (dAng < -Math.PI) dAng += Math.PI * 2;
        if (dAng > Math.PI) dAng -= Math.PI * 2;
        this.orbitAngleAccum += Math.abs(dAng);
        this.lastOrbitAng = ang;

        // Check circular orbit band (within 78..124)
        if (this.orbitAngleAccum >= Math.PI * 2) {
          const rNow = Math.hypot(this.satX, this.satY);
          if (rNow >= 76 && rNow <= 126 && Math.abs(this.launchSpeed - Math.sqrt(GM / ORBIT_R0)) <= 0.45) {
            this.orbiting = false;
            this.orbitSolved = true;
            audio.playTargetHit();
            this.renderControls();
            this.checkBothSolved('円軌道1周達成！');
            return;
          } else {
            this.orbiting = false;
            audio.playSpark();
            this.cb.showToast('楕円軌道になっています！青リングに近づけよう', 'fail', 2100);
            return;
          }
        }
      }
      this.orbitTrail.push({ x: this.satX, y: this.satY });
      if (this.orbitTrail.length > 260) this.orbitTrail.shift();
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    if (this.mode === 'orbit') {
      this.renderOrbit(ctx, w, h);
    } else {
      this.renderSHM(ctx, w, h);
    }
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderOrbit(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Deep cyber-space backdrop
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 290;

    // Target circular orbit band
    ctx.strokeStyle = this.orbitSolved ? 'rgba(34, 197, 94, 0.6)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 14 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT_R0 * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ORBIT_R0 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Planet
    const grad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 26 * scale);
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('惑星 M', cx, cy + 4);

    // Orbit trail
    if (this.orbitTrail.length > 1) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      this.orbitTrail.forEach((p, idx) => {
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }

    // Satellite
    const sx = cx + this.satX * scale;
    const sy = cy + this.satY * scale;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tangential velocity vector
    const vxDraw = (this.orbiting ? this.satVx : this.launchSpeed) * 6;
    const vyDraw = (this.orbiting ? this.satVy : 0) * 6;
    drawArrow(ctx, sx, sy, sx + vxDraw, sy + vyDraw, '#38bdf8', 2.5, 8);

    // HUD box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 12, 260, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('① 万有引力・円軌道スリングショット', 24, 32);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(`GM = 4000 , r = 100   (v = √(GM/r))`, 24, 50);
    ctx.fillStyle = '#facc15';
    ctx.fillText(`周回進行: ${Math.min(100, Math.round((this.orbitAngleAccum / (Math.PI * 2)) * 100))}%`, 24, 66);
    ctx.restore();
  }

  private renderSHM(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 32);

    const omega = Math.sqrt(this.springK / SHM_MASS);
    const currentT = (2 * Math.PI) / omega;
    const disp = Math.cos(omega * this.shmTime); // -1..1

    // Left half: Spring-mass physical system
    const anchorX = 46;
    const eqX = w * 0.28;
    const amp = Math.min(w * 0.12, 72);
    const massX = eqX + disp * amp;
    const midY = h * 0.56;

    ctx.save();
    // Wall
    ctx.fillStyle = '#334155';
    ctx.fillRect(anchorX - 12, midY - 46, 12, 92);

    // Equilibrium dashed line
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(eqX, midY - 56);
    ctx.lineTo(eqX, midY + 56);
    ctx.stroke();
    ctx.setLineDash([]);

    // Zigzag spring
    const coils = 10;
    const springLen = massX - 24 - anchorX;
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(anchorX, midY);
    for (let i = 1; i <= coils; i++) {
      const x = anchorX + (springLen * i) / (coils + 1);
      const y = midY + (i % 2 === 0 ? -14 : 14);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(massX - 24, midY);
    ctx.stroke();

    // Mass block
    ctx.fillStyle = this.shmSolved ? '#16a34a' : '#2563eb';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(massX - 24, midY - 24, 48, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`m=${SHM_MASS}kg`, massX, midY + 5);

    // Right half: Live oscilloscope comparing current wave vs target wave
    const gX = w * 0.5;
    const gY = 48;
    const gW = w * 0.46;
    const gH = h - 78;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gX, gY, gW, gH, 12);
    ctx.fill();
    ctx.stroke();

    const gMidY = gY + gH / 2;
    const waveAmp = gH * 0.34;
    const targetOmega = (2 * Math.PI) / TARGET_T;

    // Target wave (dashed orange)
    ctx.strokeStyle = '#fb923c';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const px = gX + 12 + ((gW - 24) * i) / 120;
      const tSample = (i / 120) * 3.0;
      const py = gMidY - Math.cos(targetOmega * tSample) * waveAmp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Player wave (solid cyan)
    ctx.strokeStyle = Math.abs(currentT - TARGET_T) <= 0.08 ? '#4ade80' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const px = gX + 12 + ((gW - 24) * i) / 120;
      const tSample = (i / 120) * 3.0;
      const py = gMidY - Math.cos(omega * tSample) * waveAmp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`オシロスコープ（破線: 目標 T=${TARGET_T.toFixed(2)}s / 実線: 現在 T=${currentT.toFixed(2)}s）`, gX + 12, gY + 20);

    // Top-left info card
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 12, 270, 56, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('② 単振動・ばね振り子（T = 2π√(m/k)）', 24, 32);
    ctx.fillStyle = '#2563eb';
    ctx.fillText(`m = ${SHM_MASS.toFixed(1)} kg , k = ${this.springK} N/m ⇒ T = ${currentT.toFixed(2)} s`, 24, 52);
    ctx.restore();
  }

  public unmount(): void {
    this.orbiting = false;
  }

  public getDebugState(): Record<string, unknown> {
    return {
      mode: this.mode,
      orbitSolved: this.orbitSolved,
      shmSolved: this.shmSolved,
      launchSpeed: this.launchSpeed,
      springK: this.springK,
    };
  }
}
