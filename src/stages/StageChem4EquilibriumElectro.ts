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

export class StageChem4EquilibriumElectro implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private phase: 'haber' | 'daniell' = 'haber';
  // Part A: Haber-Bosch (N2 + 3H2 <-> 2NH3, ΔH = -92 kJ/mol)
  private tempC = 550; // 200 to 700 °C
  private pressMPa = 10; // 1 to 40 MPa
  private haberCleared = false;

  // Part B: Daniell cell & electrolysis switch puzzle
  private electronDir: 'zn_to_cu' | 'cu_to_zn' = 'cu_to_zn';
  private cathodeProduct: 'cu_deposit' | 'zn_deposit' | 'o2_gas' = 'zn_deposit';
  private solved = false;

  private time = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.phase = 'haber';
    this.tempC = 550;
    this.pressMPa = 10;
    this.haberCleared = false;
    this.electronDir = 'cu_to_zn';
    this.cathodeProduct = 'zn_deposit';
    this.solved = false;
    this.sparks = [];
    this.renderControls();
  }

  private computeNH3Yield(): number {
    // Exothermic (ΔH = -92 kJ/mol): lower temp -> higher equilibrium yield
    // 4 mol gas -> 2 mol gas: higher pressure -> higher equilibrium yield
    const tempFactor = Math.max(0.08, Math.min(1, (740 - this.tempC) / 520));
    const pressFactor = Math.pow(this.pressMPa / 40, 0.52);
    const yieldPct = Math.min(96, Math.max(4, Math.round(tempFactor * pressFactor * 100)));
    return yieldPct;
  }

  private checkHaber(): void {
    const y = this.computeNH3Yield();
    if (y >= 75 && this.tempC <= 350 && this.pressMPa >= 30) {
      this.haberCleared = true;
      this.phase = 'daniell';
      audio.playTargetHit();
      this.cb.showToast(
        `Part A 突破！NH3平衡収率 ${y}%！次はPart B：ダニエル電池＆電気分解へ！`,
        'success',
        2600
      );
      this.renderControls();
    } else {
      spawnSparks(this.sparks, this.lastW * 0.45, this.lastH * 0.5, 24);
      audio.playSpark();
      this.cb.showToast(
        `現在収率 ${y}%（目標75%以上）！発熱反応＆分子数減少なので「低温(≦350℃)・高圧(≧30MPa)」に調整しよう！`,
        'fail',
        2800
      );
    }
  }

  private checkDaniell(): void {
    if (this.solved) return;
    if (this.electronDir === 'zn_to_cu' && this.cathodeProduct === 'cu_deposit') {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast(
        '通電成功！Zn(負極)→Cu(正極)へ電子が流れ、電解槽の陰極でCuが析出！クイズへ！',
        'success',
        2600
      );
      this.cb.onSolve();
    } else {
      spawnSparks(this.sparks, this.lastW * 0.5, this.lastH * 0.42, 28);
      audio.playSpark();
      if (this.electronDir !== 'zn_to_cu') {
        this.cb.showToast(
          '電子の向きが逆！イオン化傾向 Zn > Cu なので Zn が負極（電子を出す側）になるぞ！',
          'fail',
          2600
        );
      } else {
        this.cb.showToast(
          '電気分解の陰極反応を確認！電子を受け取る陰極では Cu²⁺ + 2e⁻ → Cu が析出するぞ！',
          'fail',
          2600
        );
      }
    }
  }

  private renderControls(): void {
    if (this.phase === 'haber') {
      const y = this.computeNH3Yield();
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>温度 T（発熱: ΔH = -92 kJ/mol）</span>
            <span class="control-val" id="c4-temp-val">${this.tempC} °C</span>
          </div>
          <input type="range" class="cyber-slider" id="c4-temp" min="200" max="700" step="10" value="${this.tempC}" />
          <div class="slider-bounds"><span>200°C (低温)</span><span>700°C (高温)</span></div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>圧力 P（分子数 4mol → 2mol）</span>
            <span class="control-val" id="c4-press-val">${this.pressMPa} MPa</span>
          </div>
          <input type="range" class="cyber-slider" id="c4-press" min="1" max="40" step="1" value="${this.pressMPa}" />
          <div class="slider-bounds"><span>1 MPa (低圧)</span><span>40 MPa (高圧)</span></div>
        </div>
        <button class="btn-fire" id="c4-check-haber" style="background:linear-gradient(180deg,#0d9488 0%,#0f766e 100%); border-color:#115e59;">
          <span>平衡チェック</span>
          <small>現在 NH3収率 ${y}% (目標75%↑)</small>
        </button>
      `;

      const tempSlider = this.controlsHost.querySelector<HTMLInputElement>('#c4-temp')!;
      const pressSlider = this.controlsHost.querySelector<HTMLInputElement>('#c4-press')!;
      const tempVal = this.controlsHost.querySelector('#c4-temp-val')!;
      const pressVal = this.controlsHost.querySelector('#c4-press-val')!;
      const btnSub = this.controlsHost.querySelector('#c4-check-haber small')!;

      const sync = () => {
        this.tempC = Number(tempSlider.value);
        this.pressMPa = Number(pressSlider.value);
        tempVal.textContent = `${this.tempC} °C`;
        pressVal.textContent = `${this.pressMPa} MPa`;
        btnSub.textContent = `現在 NH3収率 ${this.computeNH3Yield()}% (目標75%↑)`;
        audio.playTick();
      };
      tempSlider.addEventListener('input', sync);
      pressSlider.addEventListener('input', sync);
      this.controlsHost.querySelector('#c4-check-haber')?.addEventListener('click', () => this.checkHaber());
    } else {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>導線中の電子 (e⁻) の流れスイッチ</span>
            <span class="control-val" style="color:#0f766e; background:#f0fdfa;">イオン化傾向 Zn > Cu</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.electronDir === 'zn_to_cu' ? 'active' : ''}" id="c4-dir-zc">Zn(負極) → Cu(正極)</button>
            <button class="btn-secondary ${this.electronDir === 'cu_to_zn' ? 'active' : ''}" id="c4-dir-cz">Cu(負極) → Zn(正極)</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>接続したCuSO4電解槽の陰極反応</span>
            <span class="control-val">e⁻を受け取る極</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.cathodeProduct === 'cu_deposit' ? 'active' : ''}" id="c4-cat-cu">Cuが析出</button>
            <button class="btn-secondary ${this.cathodeProduct === 'zn_deposit' ? 'active' : ''}" id="c4-cat-zn">Znが析出</button>
            <button class="btn-secondary ${this.cathodeProduct === 'o2_gas' ? 'active' : ''}" id="c4-cat-o2">O2が発生</button>
          </div>
        </div>
        <button class="btn-fire" id="c4-check-daniell" style="background:linear-gradient(180deg,#2563eb 0%,#1d4ed8 100%); border-color:#1e40af;">
          <span>通電・判定（SOLVE!）</span>
          <small>Part B: 電池＆電気分解</small>
        </button>
      `;

      this.controlsHost.querySelector('#c4-dir-zc')?.addEventListener('click', () => {
        this.electronDir = 'zn_to_cu';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c4-dir-cz')?.addEventListener('click', () => {
        this.electronDir = 'cu_to_zn';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c4-cat-cu')?.addEventListener('click', () => {
        this.cathodeProduct = 'cu_deposit';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c4-cat-zn')?.addEventListener('click', () => {
        this.cathodeProduct = 'zn_deposit';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c4-cat-o2')?.addEventListener('click', () => {
        this.cathodeProduct = 'o2_gas';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c4-check-daniell')?.addEventListener('click', () => this.checkDaniell());
    }
  }

  public update(dt: number): void {
    this.time += dt;
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    ctx.save();
    if (this.phase === 'haber') {
      this.renderHaber(ctx, w, h);
    } else {
      this.renderDaniell(ctx, w, h);
    }
    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderHaber(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const yieldPct = this.computeNH3Yield();

    // Header
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Part A: ハーバー・ボッシュ反応器   N2 + 3H2 ⇌ 2NH3   ΔH = -92 kJ/mol', 28, 36);

    // Reactor vessel on left
    const rx = 32;
    const ry = 66;
    const rw = w * 0.44;
    const rh = h - 86;

    // Vessel color reflects temperature
    const hotFrac = (this.tempC - 200) / 500;
    const bgR = Math.round(235 + hotFrac * 20);
    const bgG = Math.round(248 - hotFrac * 45);
    const bgB = Math.round(255 - hotFrac * 55);
    ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 16);
    ctx.fill();
    ctx.stroke();

    // Piston on top representing pressure
    const pistonDrop = (this.pressMPa / 40) * (rh * 0.28);
    ctx.fillStyle = '#475569';
    ctx.fillRect(rx + 4, ry + 4, rw - 8, 18 + pistonDrop);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`加圧ピストン: ${this.pressMPa} MPa`, rx + rw / 2, ry + 16 + pistonDrop * 0.5);

    // Animated gas molecules inside chamber
    const chamberTop = ry + 26 + pistonDrop;
    const chamberH = Math.max(40, ry + rh - chamberTop - 10);
    const nh3Count = Math.round((yieldPct / 100) * 14);
    const totalMols = 16;

    for (let i = 0; i < totalMols; i++) {
      const speed = 0.8 + hotFrac * 2.2;
      const mx = rx + 22 + ((i * 53 + Math.sin(this.time * speed + i) * 36 + rw) % (rw - 44));
      const my = chamberTop + 14 + ((i * 37 + Math.cos(this.time * speed * 1.1 + i * 2) * 24 + chamberH) % Math.max(20, chamberH - 28));
      const isNH3 = i < nh3Count;
      ctx.fillStyle = isNH3 ? '#0d9488' : i % 2 === 0 ? '#2563eb' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(mx, my, isNH3 ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
      if (isNH3) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 8px "Chakra Petch", sans-serif';
        ctx.fillText('NH3', mx, my + 3);
      }
    }

    // Right: Yield gauge & Le Chatelier explanation
    const gx = w * 0.52;
    const gy = 66;
    const gw = w * 0.44;
    const gh = h - 86;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NH3 平衡収率メーター', gx + 16, gy + 28);

    // Progress bar
    const barX = gx + 16;
    const barY = gy + 44;
    const barW = gw - 32;
    const barH = 28;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 8);
    ctx.fill();

    ctx.fillStyle = yieldPct >= 75 ? '#16a34a' : yieldPct >= 45 ? '#0d9488' : '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(barX, barY, (barW * yieldPct) / 100, barH, 8);
    ctx.fill();

    // 75% target marker
    const markX = barX + barW * 0.75;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(markX, barY - 5);
    ctx.lineTo(markX, barY + barH + 5);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 18px "Chakra Petch", sans-serif';
    ctx.fillText(`${yieldPct}%`, barX, barY + 52);
    ctx.fillStyle = '#dc2626';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('目標 75% ライン', barX + barW, barY + 50);

    // Le Chatelier tips
    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('ルシャトリエの原理チェック:', gx + 16, gy + 126);
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillStyle = this.tempC <= 350 ? '#15803d' : '#b45309';
    ctx.fillText(
      `・温度 ${this.tempC}°C: ${this.tempC <= 350 ? '低温 → 発熱方向(右)へ移動 ✓' : '高温すぎ → 吸熱方向(左)へ逆行'}`,
      gx + 16,
      gy + 148
    );
    ctx.fillStyle = this.pressMPa >= 30 ? '#15803d' : '#b45309';
    ctx.fillText(
      `・圧力 ${this.pressMPa}MPa: ${this.pressMPa >= 30 ? '高圧 → 分子数減少(右)へ移動 ✓' : '低圧すぎ → 分子数増加(左)へ'}`,
      gx + 16,
      gy + 170
    );
  }

  private renderDaniell(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Header
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Part B: ダニエル電池（Zn | ZnSO4 || CuSO4 | Cu）＆ CuSO4電気分解', 28, 36);

    const midY = h * 0.62;
    const cellW = Math.min(260, w * 0.42);
    const cellH = Math.min(155, h * 0.45);
    const leftX = w * 0.08;
    const rightX = w * 0.54;

    // Daniell cell beaker
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.fillRect(leftX, midY - cellH / 2 + 28, cellW / 2, cellH - 28);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(leftX + cellW / 2, midY - cellH / 2 + 28, cellW / 2, cellH - 28);

    // Porous diaphragm
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(leftX + cellW / 2, midY - cellH / 2 + 20);
    ctx.lineTo(leftX + cellW / 2, midY + cellH / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Beaker frame
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(leftX, midY - cellH / 2, cellW, cellH);

    // Zn & Cu electrodes
    const znX = leftX + cellW * 0.25;
    const cuX = leftX + cellW * 0.75;
    const elecTop = midY - cellH / 2 - 18;

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(znX - 12, elecTop, 24, cellH * 0.78);
    ctx.strokeRect(znX - 12, elecTop, 24, cellH * 0.78);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Zn', znX, elecTop + 20);
    ctx.fillText('ZnSO4', znX, midY + cellH / 2 - 10);

    ctx.fillStyle = '#ea580c';
    ctx.fillRect(cuX - 12, elecTop, 24, cellH * 0.78);
    ctx.strokeRect(cuX - 12, elecTop, 24, cellH * 0.78);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Cu', cuX, elecTop + 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('CuSO4', cuX, midY + cellH / 2 - 10);

    // Wire across top with animated e- particles
    const wireY = 74;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(znX, elecTop);
    ctx.lineTo(znX, wireY);
    ctx.lineTo(cuX, wireY);
    ctx.lineTo(cuX, elecTop);
    ctx.stroke();

    const dirSign = this.electronDir === 'zn_to_cu' ? 1 : -1;
    const eColor = this.electronDir === 'zn_to_cu' ? '#16a34a' : '#ef4444';
    for (let i = 0; i < 4; i++) {
      let t = ((this.time * 0.45 * dirSign + i * 0.25) % 1 + 1) % 1;
      const ex = znX + (cuX - znX) * t;
      ctx.fillStyle = eColor;
      ctx.beginPath();
      ctx.arc(ex, wireY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px "Chakra Petch", sans-serif';
      ctx.fillText('e⁻', ex, wireY + 3);
    }

    drawArrow(
      ctx,
      this.electronDir === 'zn_to_cu' ? znX + 20 : cuX - 20,
      wireY - 14,
      this.electronDir === 'zn_to_cu' ? cuX - 20 : znX + 20,
      wireY - 14,
      eColor,
      3,
      9
    );

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('ダニエル電池（素焼き板）', leftX + cellW / 2, midY + cellH / 2 + 20);

    // Right: Electrolysis cell
    const elW = Math.min(240, w * 0.38);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(rightX, midY - cellH / 2 + 28, elW, cellH - 28);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(rightX, midY - cellH / 2, elW, cellH);

    const catX = rightX + elW * 0.28;
    const anoX = rightX + elW * 0.72;
    ctx.fillStyle = '#334155';
    ctx.fillRect(catX - 10, elecTop, 20, cellH * 0.78);
    ctx.fillRect(anoX - 10, elecTop, 20, cellH * 0.78);

    // Deposit preview on cathode
    if (this.cathodeProduct === 'cu_deposit') {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(catX - 13, elecTop + 50, 26, cellH * 0.42);
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('陰極 (−)', catX, elecTop - 8);
    ctx.fillText('陽極 (+)', anoX, elecTop - 8);
    ctx.fillText('CuSO4 水溶液（電気分解槽）', rightX + elW / 2, midY + cellH / 2 + 20);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      phase: this.phase,
      tempC: this.tempC,
      pressMPa: this.pressMPa,
      nh3Yield: this.computeNH3Yield(),
      haberCleared: this.haberCleared,
      electronDir: this.electronDir,
      cathodeProduct: this.cathodeProduct,
      solved: this.solved,
    };
  }
}
