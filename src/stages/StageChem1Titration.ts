import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  isColorSafeActive,
  isDarkThemeActive,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';
import { CustomStageParams } from '../types';

const NAOH_CONC = 0.10;
const HCL_TITRANT_CONC = 0.10;

type TitrationMode = 'mono' | 'diprotic';

interface Droplet {
  y: number;
  vy: number;
}

export class StageChem1Titration implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private mode: TitrationMode = 'mono';
  private hclVolMl = 10.0;
  private hclConc = 0.10;
  private isCustom = false;

  private addedMl = 0.0;
  private overTitrated = false;
  private defeated = false;
  private ep1Recorded = false;
  private diproticSolved = false;
  private shakeTimer = 0;
  private attackFlash = 0;
  private time = 0;
  private droplets: Droplet[] = [];
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  constructor(customParams?: CustomStageParams) {
    if (customParams) {
      if (Number.isFinite(customParams.hclVol)) {
        this.hclVolMl = Math.max(8, Math.min(14, Number(customParams.hclVol.toFixed(1))));
        this.isCustom = true;
      }
      if (Number.isFinite(customParams.hclConc)) {
        this.hclConc = Math.max(0.06, Math.min(0.16, Number(customParams.hclConc.toFixed(2))));
        this.isCustom = true;
      }
    }
  }

  private get endpointMl(): number {
    return Number(((this.hclVolMl * this.hclConc) / NAOH_CONC).toFixed(1));
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.mode = 'mono';
    this.diproticSolved = false;
    this.resetTitration();
    this.renderControls();
  }

  private resetTitration(): void {
    this.addedMl = 0.0;
    this.overTitrated = false;
    this.defeated = false;
    this.ep1Recorded = false;
    this.shakeTimer = 0;
    this.attackFlash = 0;
    this.droplets = [];
    this.sparks = [];
  }

  private computePH(vMl = this.addedMl): number {
    if (this.mode === 'diprotic') {
      // 0.10 mol/L Na2CO3 10.0 mL titrated with 0.10 mol/L HCl:
      // EP1 at 10.0 mL (pH ~8.3, NaHCO3), Buffer region 12..18 mL (pH ~6.35, HCO3-/H2CO3), EP2 at 20.0 mL (pH ~3.8, CO2)
      const v = Math.max(0, vMl);
      if (v < 0.2) return 11.6;
      if (v < 9.5) {
        // First buffer region CO3^2- / HCO3- (pKa2 = 10.33)
        return 10.33 + Math.log10((10 - v) / Math.max(0.15, v));
      }
      if (v <= 10.5) {
        // First equivalence jump around 10.0 mL (pH 9.2 -> 7.4, midpoint 8.3)
        return 8.3 - (v - 10.0) * 1.8;
      }
      if (v < 19.5) {
        // Second buffer region HCO3- / H2CO3 (pKa1 = 6.35)
        const v2 = v - 10.0;
        return 6.35 + Math.log10((10 - v2) / Math.max(0.15, v2));
      }
      if (v <= 20.5) {
        // Second equivalence jump around 20.0 mL (pH 5.2 -> 2.4, midpoint 3.8)
        return 3.8 - (v - 20.0) * 2.6;
      }
      const excessH = ((v - 20.0) * HCL_TITRANT_CONC) / (10.0 + v);
      return Math.max(1.2, -Math.log10(Math.max(1e-4, excessH)));
    }

    const totalVol = this.hclVolMl + vMl;
    const hMmol = this.hclVolMl * this.hclConc;
    const ohMmol = vMl * NAOH_CONC;
    const diff = hMmol - ohMmol;
    if (Math.abs(diff) < 1e-4) return 7.0;
    if (diff > 0) {
      const cH = diff / totalVol;
      return Math.max(1.0, -Math.log10(cH));
    } else {
      const cOH = -diff / totalVol;
      return Math.min(13.0, 14.0 + Math.log10(cOH));
    }
  }

  private isEndpoint(): boolean {
    if (this.mode === 'diprotic') {
      return Math.abs(this.addedMl - 20.0) <= 0.3;
    }
    const ep = this.endpointMl;
    return this.addedMl >= ep - 0.15 && this.addedMl <= ep + 0.15;
  }

  private isDiproticEp1(): boolean {
    return this.mode === 'diprotic' && Math.abs(this.addedMl - 10.0) <= 0.35;
  }

  private addTitrant(deltaMl: number): void {
    if (this.defeated) return;
    if (this.overTitrated) {
      audio.playSpark();
      this.cb.showToast('反応暴走中！「リセット」ボタンでやり直そう！', 'fail', 1800);
      return;
    }

    this.addedMl = Math.round((this.addedMl + deltaMl) * 10) / 10;
    this.droplets.push({ y: 0.35, vy: 0.9 });
    audio.playDrop();

    const ph = this.computePH();
    if (this.mode === 'mono') {
      if (ph > 9.0 && this.addedMl > this.endpointMl + 0.15) {
        this.overTitrated = true;
        this.shakeTimer = 0.8;
        spawnSparks(this.sparks, this.lastW * 0.34, this.lastH * 0.65, 42);
        audio.playSpark();
        this.cb.showToast('塩基性オーバー！反応暴走！', 'fail', 3000);
      } else if (this.isEndpoint()) {
        audio.playQuizCorrect();
        this.cb.showToast('指示薬が微紅色に変化（pH 7〜8）！今だ「中和完了（ATTACK!）」！', 'success', 2400);
      }
    } else {
      if (this.addedMl > 21.0) {
        this.overTitrated = true;
        this.shakeTimer = 0.8;
        spawnSparks(this.sparks, this.lastW * 0.34, this.lastH * 0.65, 40);
        audio.playSpark();
        this.cb.showToast('HCl過多オーバー！第2中和点(20.0 mL)を通り過ぎました！', 'fail', 2600);
      } else if (this.isDiproticEp1() && !this.ep1Recorded) {
        audio.playQuizCorrect();
        this.cb.showToast('第1中和点（10.0 mL, pH≈8.3, NaHCO₃）到達！「第1中和点を記録」しよう！', 'success', 2400);
      } else if (this.isEndpoint()) {
        audio.playQuizCorrect();
        this.cb.showToast('第2中和点（20.0 mL, pH≈3.8, CO₂発生）到達！今だ「中和完了」！', 'success', 2400);
      }
    }

    this.renderControls();
  }

  private getColorSafeTag(): string {
    if (this.mode === 'diprotic') {
      if (this.addedMl < 9.7) return '【赤紫(PP)】';
      if (this.addedMl <= 10.3) return '【無色化・第1点】';
      if (this.addedMl < 19.7) return '【黄(MO)・緩衝液】';
      if (this.addedMl <= 20.4) return '【橙赤・第2点】';
      return '【濃赤・過剰】';
    }
    if (this.overTitrated) return '【濃赤紫(暴走)】';
    if (this.isEndpoint()) return '【微紅色(中和点)】';
    return '【無色透明(酸性)】';
  }

  private renderControls(): void {
    const ph = this.computePH();
    const isDip = this.mode === 'diprotic';
    const colorText = this.getColorSafeTag();

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>${isDip ? 'HCl (0.10M) → Na₂CO₃ 2段階滴定' : 'NaOH (0.10M) ビュレット滴下'}</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">${this.addedMl.toFixed(1)} mL</span>
        </div>
        <div class="btn-row">
          ${isDip ? '<button class="btn-secondary" id="c1-add-2" style="font-size:11px; padding:5px 8px;">+2.0mL</button>' : ''}
          <button class="btn-secondary" id="c1-add-1" style="font-size:11px; padding:5px 8px;">+1.0mL</button>
          <button class="btn-secondary" id="c1-add-01" style="font-size:11px; padding:5px 8px;">+0.1mL</button>
          <button class="btn-secondary" id="c1-reset" style="font-size:11px; padding:5px 8px;">リセット</button>
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>モード切替 ／ リアルタイムpH</span>
          <span class="control-val" style="color:${this.overTitrated ? '#c026d3' : this.isEndpoint() ? '#db2777' : '#0f766e'}; background:#fdf2f8;">
            pH ${ph.toFixed(1)}
          </span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${!isDip ? 'active' : ''}" id="c1-mode-mono" style="font-size:11px; padding:4px 8px;">1価 (HCl+NaOH)</button>
          <button class="btn-secondary ${isDip ? 'active' : ''}" id="c1-mode-dip" style="font-size:11px; padding:4px 8px;">2段階 (Na₂CO₃+HCl)${this.diproticSolved ? '✓' : ''}</button>
          ${
            isDip && !this.ep1Recorded
              ? `<button class="btn-secondary" id="c1-mark-ep1" style="font-size:11px; padding:4px 8px; border-color:#ec4899; color:#be185d;">📍第1中和点記録</button>`
              : ''
          }
        </div>
        <div style="font-size:11px; font-weight:700; color:var(--ink-mid);">
          液色: ${colorText}${isDip && this.ep1Recorded ? ' ｜ 第1中和点 ✓' : ''}
        </div>
      </div>
      <button class="btn-fire" id="c1-attack" style="background:linear-gradient(180deg,#14b8a6 0%,#0d9488 100%); border-color:#0f766e;">
        <span>中和完了（ATTACK!）</span>
        <small>${isDip ? '第1→第2中和点を制覇' : '微紅色でモンスター撃破'}</small>
      </button>
    `;

    this.controlsHost.querySelector('#c1-add-2')?.addEventListener('click', () => this.addTitrant(2.0));
    this.controlsHost.querySelector('#c1-add-1')?.addEventListener('click', () => this.addTitrant(1.0));
    this.controlsHost.querySelector('#c1-add-01')?.addEventListener('click', () => this.addTitrant(0.1));
    this.controlsHost.querySelector('#c1-reset')?.addEventListener('click', () => {
      audio.playClick();
      this.resetTitration();
      this.renderControls();
    });
    this.controlsHost.querySelector('#c1-mode-mono')?.addEventListener('click', () => {
      if (this.mode !== 'mono') {
        this.mode = 'mono';
        this.resetTitration();
        audio.playClick();
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#c1-mode-dip')?.addEventListener('click', () => {
      if (this.mode !== 'diprotic') {
        this.mode = 'diprotic';
        this.resetTitration();
        audio.playClick();
        this.cb.showToast('2段階中和モード！まず 10.0mL（第1中和点）を記録し、緩衝液領域を越えて 20.0mL（第2中和点）へ！', 'info', 2800);
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#c1-mark-ep1')?.addEventListener('click', () => {
      if (this.isDiproticEp1()) {
        this.ep1Recorded = true;
        audio.playTargetHit();
        this.cb.showToast('第1中和点（Na₂CO₃ + HCl → NaHCO₃ + NaCl）記録完了！次は緩衝液領域を越えて第2中和点(20.0mL)へ！', 'success', 2600);
        this.renderControls();
      } else {
        audio.playQuizWrong();
        this.cb.showToast(`現在は ${this.addedMl.toFixed(1)} mL！第1中和点（10.0 mL, pH≈8.3）で押そう！`, 'fail', 2000);
      }
    });

    this.controlsHost.querySelector('#c1-attack')?.addEventListener('click', () => {
      if (this.overTitrated) {
        spawnSparks(this.sparks, this.lastW * 0.34, this.lastH * 0.65, 30);
        audio.playSpark();
        this.cb.showToast('過剰滴下オーバー！リセットしてやり直そう！', 'fail', 2500);
        return;
      }
      if (this.mode === 'diprotic') {
        if (this.isEndpoint()) {
          this.defeated = true;
          this.diproticSolved = true;
          this.attackFlash = 1.0;
          audio.playTargetHit();
          this.cb.onBonus?.('diprotic', 'Na₂CO₃ + HCl の2段階中和曲線を完全制覇！');
          this.cb.showToast('2段階中和（第1・第2中和点＆緩衝液領域）完全制覇！クイズへ！', 'success', 2400);
          this.cb.onSolve();
        } else {
          audio.playSpark();
          this.cb.showToast(`現在 ${this.addedMl.toFixed(1)} mL (pH ${ph.toFixed(1)})！第2中和点(20.0 mL, pH≈3.8)まで滴下しよう！`, 'fail', 2200);
        }
        return;
      }

      if (this.isEndpoint()) {
        this.defeated = true;
        this.attackFlash = 1.0;
        audio.playTargetHit();
        this.cb.showToast('完全中和成功！HClモンスターを撃破！立式・確認クイズへ！', 'success', 2400);
        this.cb.onSolve();
      } else {
        audio.playSpark();
        this.cb.showToast(
          `まだ酸性（pH ${ph.toFixed(1)}）です！微紅色（pH 7〜8）になるまで滴下しよう！`,
          'fail',
          2200
        );
      }
    });
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.attackFlash > 0) this.attackFlash = Math.max(0, this.attackFlash - dt * 2.2);
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      this.droplets[i].y += this.droplets[i].vy * dt;
      if (this.droplets[i].y > 0.62) {
        this.droplets.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const dark = isDarkThemeActive();
    const colorSafe = isColorSafeActive();
    const isDip = this.mode === 'diprotic';
    const ph = this.computePH();
    const shakeX = this.shakeTimer > 0 ? Math.sin(this.time * 55) * 7 : 0;
    const shakeY = this.shakeTimer > 0 ? Math.cos(this.time * 48) * 5 : 0;
    const labX = w * 0.28 + shakeX;

    ctx.save();
    // Burette tube
    const burTop = 22;
    const burH = h * 0.28;
    const burW = 24;
    ctx.fillStyle = dark ? '#1e293b' : '#f8fafc';
    ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
    ctx.lineWidth = 2.5;
    ctx.fillRect(labX - burW / 2, burTop, burW, burH);
    ctx.strokeRect(labX - burW / 2, burTop, burW, burH);

    const maxBur = isDip ? 26 : 20;
    const remFrac = Math.max(0.08, 1 - this.addedMl / maxBur);
    const liqH = (burH - 8) * remFrac;
    ctx.fillStyle = isDip ? 'rgba(251, 146, 60, 0.45)' : 'rgba(56, 189, 248, 0.38)';
    ctx.fillRect(labX - burW / 2 + 2, burTop + burH - liqH - 2, burW - 4, liqH);

    ctx.fillStyle = '#0f766e';
    ctx.fillRect(labX - 18, burTop + burH - 2, 36, 8);
    ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
    ctx.beginPath();
    ctx.moveTo(labX - 6, burTop + burH + 6);
    ctx.lineTo(labX + 6, burTop + burH + 6);
    ctx.lineTo(labX, burTop + burH + 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ビュレット', labX + 20, burTop + 16);
    ctx.fillStyle = isDip ? '#ea580c' : '#0d9488';
    ctx.fillText(isDip ? 'HCl (0.10 mol/L)' : 'NaOH (0.10 mol/L)', labX + 20, burTop + 34);

    ctx.fillStyle = isDip ? '#fb923c' : '#38bdf8';
    for (const d of this.droplets) {
      ctx.beginPath();
      ctx.arc(labX, d.y * h, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Beaker
    const bkW = 148;
    const bkH = Math.min(138, h * 0.37);
    const bkTop = h - bkH - 28 + shakeY;
    const bkLeft = labX - bkW / 2;

    let solColor = 'rgba(224, 242, 254, 0.55)';
    if (isDip) {
      if (this.addedMl < 9.7) solColor = 'rgba(232, 121, 249, 0.65)';
      else if (this.addedMl <= 10.3) solColor = 'rgba(224, 242, 254, 0.55)';
      else if (this.addedMl < 19.7) solColor = 'rgba(250, 204, 21, 0.55)';
      else solColor = 'rgba(239, 68, 68, 0.65)';
    } else if (this.overTitrated) {
      solColor = 'rgba(192, 38, 211, 0.78)';
    } else if (this.isEndpoint()) {
      solColor = 'rgba(249, 168, 212, 0.72)';
    }

    const fillLevel = Math.min(0.84, 0.48 + (this.addedMl / maxBur) * 0.32);
    const solH = bkH * fillLevel;
    ctx.fillStyle = solColor;
    ctx.beginPath();
    ctx.roundRect(bkLeft + 4, bkTop + bkH - solH, bkW - 8, solH - 4, [0, 0, 12, 12]);
    ctx.fill();

    // Monster face
    const mCx = labX;
    const mCy = bkTop + bkH - solH * 0.52 + Math.sin(this.time * 4) * 3;
    if (!this.defeated) {
      ctx.fillStyle = this.overTitrated ? '#fef08a' : '#0f172a';
      ctx.beginPath();
      ctx.arc(mCx - 18, mCy - 6, 5.5, 0, Math.PI * 2);
      ctx.arc(mCx + 18, mCy - 6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.overTitrated ? '#fef08a' : '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (this.overTitrated) {
        ctx.moveTo(mCx - 18, mCy + 14);
        ctx.lineTo(mCx - 8, mCy + 6);
        ctx.lineTo(mCx, mCy + 15);
        ctx.lineTo(mCx + 8, mCy + 6);
        ctx.lineTo(mCx + 18, mCy + 14);
      } else if (this.isEndpoint() || this.isDiproticEp1()) {
        ctx.arc(mCx, mCy + 11, 6, 0, Math.PI * 2);
      } else {
        ctx.arc(mCx, mCy + 6, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = '#15803d';
      ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('中和完了！', mCx, mCy + 4);
    }

    // Color-safe overlay badge right on the beaker (Step 52)
    if (colorSafe) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.beginPath();
      ctx.roundRect(bkLeft + 10, bkTop + 8, bkW - 20, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.getColorSafeTag(), labX, bkTop + 23);
    }

    // Beaker outline
    ctx.strokeStyle = this.overTitrated ? '#c026d3' : dark ? '#94a3b8' : '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bkLeft, bkTop);
    ctx.lineTo(bkLeft, bkTop + bkH - 12);
    ctx.quadraticCurveTo(bkLeft, bkTop + bkH, bkLeft + 12, bkTop + bkH);
    ctx.lineTo(bkLeft + bkW - 12, bkTop + bkH);
    ctx.quadraticCurveTo(bkLeft + bkW, bkTop + bkH, bkLeft + bkW, bkTop + bkH - 12);
    ctx.lineTo(bkLeft + bkW, bkTop);
    ctx.stroke();

    ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
    ctx.font = '700 11.5px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isDip ? 'Na₂CO₃ 10.0mL (PP + MO 2段階指示薬)' : `HCl ${this.hclVolMl.toFixed(1)}mL (フェノールフタレイン)`,
      labX,
      bkTop + bkH + 18
    );

    // ===== RIGHT: LIVE TITRATION CURVE (Step 41 Upgrade) =====
    const gX = w * 0.50;
    const gY = 22;
    const gW = w * 0.47;
    const gH = h - 46;

    ctx.fillStyle = dark ? '#1e293b' : '#ffffff';
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gX, gY, gW, gH, 12);
    ctx.fill();
    ctx.stroke();

    const pL = gX + 38;
    const pR = gX + gW - 16;
    const pT = gY + 34;
    const pB = gY + gH - 28;
    const pW = pR - pL;
    const pH = pB - pT;

    const maxPlotMl = isDip ? 26 : Math.max(16, Math.ceil((this.endpointMl + 5) / 2) * 2);
    const toGX = (v: number) => pL + (Math.min(maxPlotMl, v) / maxPlotMl) * pW;
    const toGY = (val: number) => pB - (val / 14) * pH;

    // Indicator bands & Buffer Region highlight
    ctx.fillStyle = 'rgba(244, 114, 182, 0.16)';
    ctx.fillRect(pL, toGY(9.8), pW, toGY(8.0) - toGY(9.8));
    if (isDip) {
      // Methyl Orange band (pH 3.1 - 4.4)
      ctx.fillStyle = 'rgba(251, 146, 60, 0.18)';
      ctx.fillRect(pL, toGY(4.4), pW, toGY(3.1) - toGY(4.4));

      // Buffer region highlight (12 mL .. 18 mL, HCO3- / H2CO3)
      const bufX1 = toGX(11.5);
      const bufX2 = toGX(18.5);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
      ctx.fillRect(bufX1, pT, bufX2 - bufX1, pH);
      ctx.fillStyle = dark ? '#7dd3fc' : '#0369a1';
      ctx.font = '700 10px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('緩衝液領域', (bufX1 + bufX2) / 2, pT + 14);
      ctx.fillText('(HCO₃⁻/H₂CO₃)', (bufX1 + bufX2) / 2, pT + 26);
    }

    // Axes
    ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pL, pT);
    ctx.lineTo(pL, pB);
    ctx.lineTo(pR, pB);
    ctx.stroke();

    // Ideal curve preview (dashed)
    ctx.strokeStyle = dark ? '#475569' : '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let v = 0; v <= maxPlotMl; v += 0.25) {
      const px = toGX(v);
      const py = toGY(this.computePH(v));
      if (v === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Equivalence point markers on live curve
    if (isDip) {
      const markEq = (vMl: number, phVal: number, label: string, col: string) => {
        const ex = toGX(vMl);
        const ey = toGY(phVal);
        ctx.strokeStyle = col;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex, pB);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 10px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, ex, ey - 8);
      };
      markEq(10.0, 8.3, '第1中和点', '#db2777');
      markEq(20.0, 3.8, '第2中和点', '#ea580c');
    }

    // Player traced curve
    ctx.strokeStyle = this.overTitrated ? '#c026d3' : '#0d9488';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const steps = Math.max(1, Math.round(this.addedMl * 10));
    for (let i = 0; i <= steps; i++) {
      const v = (this.addedMl * i) / steps;
      const px = toGX(v);
      const py = toGY(this.computePH(v));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current dot
    ctx.fillStyle = this.overTitrated ? '#c026d3' : this.isEndpoint() ? '#ec4899' : '#0d9488';
    ctx.beginPath();
    ctx.arc(toGX(this.addedMl), toGY(ph), 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      isDip ? 'リアルタイム2段階滴定曲線 (Na₂CO₃ + HCl)' : 'リアルタイム中和滴定曲線（pHジャンプ）',
      gX + 12,
      gY + 20
    );
    ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.fillText('pH14', gX + 6, pT + 6);
    ctx.fillText('pH7', gX + 10, toGY(7) + 4);
    ctx.fillText('0mL', pL, pB + 16);
    ctx.textAlign = 'right';
    ctx.fillText(`${maxPlotMl}mL`, pR, pB + 16);

    if (this.attackFlash > 0) {
      ctx.fillStyle = `rgba(20, 184, 166, ${this.attackFlash * 0.35})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      mode: this.mode,
      hclVolMl: this.hclVolMl,
      hclConc: this.hclConc,
      endpointMl: this.endpointMl,
      addedMl: this.addedMl,
      ph: Number(this.computePH().toFixed(2)),
      overTitrated: this.overTitrated,
      defeated: this.defeated,
      diproticSolved: this.diproticSolved,
    };
  }
}
