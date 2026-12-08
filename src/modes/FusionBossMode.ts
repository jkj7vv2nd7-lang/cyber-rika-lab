/**
 * Step 56: 物理×化学 融合ボス戦（Cross-Subject Boss）
 * Boss 1: 気体分子運動論 × 理想気体・実在気体のずれ（ファンデルワールス・圧縮因子 Z）
 * Boss 2: 光電効果 × 原子の電子配置・イオン化エネルギー（貴ガス閉殻 vs アルカリ金属）
 */

import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  isDarkThemeActive,
  spawnSparks,
  updateAndDrawSparks,
} from '../stages/StageBase';
import { QuizQuestion } from '../types';

export type FusionBossId = 'fusion_gas' | 'fusion_photo';

export interface FusionBossDef {
  id: FusionBossId;
  code: string;
  title: string;
  subjectsTag: string;
  mission: string;
  formula: string;
  quiz: QuizQuestion;
}

export const FUSION_BOSSES: FusionBossDef[] = [
  {
    id: 'fusion_gas',
    code: 'FUSION BOSS 01',
    title: '気体分子運動論 × 実在気体のずれ',
    subjectsTag: '物理(熱力学) × 化学(気体の状態方程式)',
    mission:
      '温度 T と圧力 P を調整し、実在気体(CO₂)の圧縮因子 Z = PV/nRT を理想気体(Z = 1.00 ± 0.04)に近づけて「解析アタック」を放て！',
    formula: 'PV = ⅓Nmv̄² ,  (P + a·n²/V²)(V - nb) = nRT ,  Z = PV/nRT',
    quiz: {
      title: '融合ボス確認クイズ：実在気体が理想気体に近づく条件',
      question:
        'ファンデルワールス状態方程式 (P + a n²/V²)(V - nb) = nRT に従う実在気体が、圧縮因子 Z = PV/nRT ≈ 1（理想気体）に最も近づく条件はどれ？',
      choices: [
        'A: 高温・低圧（分子の運動エネルギーが大きく分子間距離が広いため）',
        'B: 低温・高圧（分子間力と分子自身の体積の影響が最も小さくなるため）',
        'C: 低温・低圧（分子の二乗平均速度がゼロに近づくため）',
      ],
      correctIndex: 0,
      correctExplanation:
        '正解！高温では分子の熱運動エネルギー(3/2 kT)が分子間力(a)を振り切り、低圧では体積 V に対して分子自身の体積(nb)が無視できるため Z → 1 に近づきます！',
      wrongExplanation:
        '惜しい！低温では分子間力(a)の影響で Z < 1 にずれ、高圧では分子自身の体積(b)の影響で Z > 1 にずれます。理想気体に近づくのは「高温・低圧」です！',
      formulaHint: '高温・低圧 ⇒ 分子間力(a)も排除体積(b)も無視でき Z → 1',
    },
  },
  {
    id: 'fusion_photo',
    code: 'FUSION BOSS 02',
    title: '光電効果 × 電子配置・イオン化エネルギー',
    subjectsTag: '物理(原子・光量子) × 化学(周期表・電子配置)',
    mission:
      '第1イオン化エネルギーが最小の元素(Na: 1族)を選び、光の振動数 ν を調整して光電子の運動エネルギー K_max を 1.5〜2.5 eV の目標レンジに合わせて照射せよ！',
    formula: 'K_max = hν - I₁ (h = 6.63×10⁻³⁴ J·s) ,  18族貴ガス(Ne)は閉殻で I₁ 極大',
    quiz: {
      title: '融合ボス確認クイズ：光電効果と第1イオン化エネルギー',
      question:
        '同じ周期・近接原子番号の Ne（18族・貴ガス）と Na（1族・アルカリ金属）を比べたとき、光電子が飛び出すための限界振動数 ν₀ が小さい元素とその理由の正しい組は？',
      choices: [
        'A: Na ／ 最外殻(M殻)の価電子1個を放出して貴ガス(Ne)型閉殻になりやすく、イオン化エネルギーが小さいため',
        'B: Ne ／ 18族の貴ガスは最外殻電子が8個と多く、最も簡単に電子を1個放出するため',
        'C: 両方同じ ／ 限界振動数 ν₀ は入射光の強さだけで決まり元素の種類によらないため',
      ],
      correctIndex: 0,
      correctExplanation:
        '正解！Na(2,8,1)は最外殻の1個の電子を失うと安定な貴ガス(Ne: 2,8)型配置になるため第1イオン化エネルギーが極小（約5.1 eV）、限界振動数 ν₀ も小さくなります！',
      wrongExplanation:
        '惜しい！18族の貴ガス(Ne)は安定な閉殻構造のためイオン化エネルギーが極めて大きく、1族の Na は最外殻電子1個を放出しやすいため限界振動数 ν₀ が小さいです！',
      formulaHint: 'I₁(Na) ≈ 5.1 eV ≪ I₁(Ne) ≈ 21.6 eV ⇒ ν₀(Na) ≪ ν₀(Ne)',
    },
  },
];

interface GasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface ElementSpec {
  id: 'Na' | 'Mg' | 'Ne';
  label: string;
  shells: number[];
  i1Ev: number; // First ionization energy (eV)
  note: string;
  color: string;
}

const ELEMENTS: ElementSpec[] = [
  {
    id: 'Na',
    label: 'Na (11: 1族 アルカリ金属)',
    shells: [2, 8, 1],
    i1Ev: 5.14,
    note: 'M殻に価電子1個 → I₁ = 5.14 eV（最小）',
    color: '#2563eb',
  },
  {
    id: 'Mg',
    label: 'Mg (12: 2族 アルカリ土類金属)',
    shells: [2, 8, 2],
    i1Ev: 7.65,
    note: 'M殻に価電子2個 → I₁ = 7.65 eV',
    color: '#0d9488',
  },
  {
    id: 'Ne',
    label: 'Ne (10: 18族 貴ガス)',
    shells: [2, 8],
    i1Ev: 21.56,
    note: 'L殻閉殻(8個) → I₁ = 21.56 eV（極めて安定）',
    color: '#9333ea',
  },
];

export class FusionBossStage implements PhysicsStage {
  private bossId: FusionBossId;
  private controlsHost: HTMLElement | null = null;
  private cb: StageCallbacks | null = null;
  private time = 0;
  private sparks: SparkParticle[] = [];

  // Boss 1: Gas Kinetic + Real Gas (CO2)
  private tempK = 260;
  private pressAtm = 95;
  private gasType: 'CO2' | 'He' = 'CO2';
  private particles: GasParticle[] = [];

  // Boss 2: Photoelectric + Electron Configuration
  private elemId: 'Na' | 'Mg' | 'Ne' = 'Ne';
  private freq15 = 1.6; // × 10^15 Hz  (h*ν in eV ≈ 4.136 * freq15)
  private ejectedElectrons: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];
  private emitCooldown = 0;

  constructor(bossId: FusionBossId) {
    this.bossId = bossId;
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + 0.3;
      this.particles.push({
        x: 0.15 + (i % 6) * 0.14,
        y: 0.2 + Math.floor(i / 6) * 0.19,
        vx: Math.cos(ang) * 0.35,
        vy: Math.sin(ang) * 0.35,
      });
    }
  }

  private computeZ(tempK: number, pressAtm: number, gas: 'CO2' | 'He'): number {
    // Realistic phenomenological van der Waals compression factor Z = 1 + (b - a/RT)*P/RT
    const a = gas === 'CO2' ? 3.59 : 0.034; // L^2 atm / mol^2
    const b = gas === 'CO2' ? 0.0427 : 0.0237; // L / mol
    const R = 0.0821;
    const rt = R * tempK;
    const dip = -(a / (rt * rt)) * pressAtm;
    const rep = (b / rt) * pressAtm + (b * b * pressAtm * pressAtm) / (rt * rt) * 0.35;
    return Math.max(0.28, Math.min(2.15, 1 + dip + rep));
  }

  private getCurrentElement(): ElementSpec {
    return ELEMENTS.find((e) => e.id === this.elemId) ?? ELEMENTS[0];
  }

  private computePhotoKmaxEv(): number {
    // E_photon (eV) = h * nu / e = 4.136 * (nu in 10^15 Hz)
    const ePhoton = 4.136 * this.freq15;
    const el = this.getCurrentElement();
    return ePhoton - el.i1Ev;
  }

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.controlsHost = controlsHost;
    this.cb = cb;
    this.renderControls();
  }

  private renderControls(): void {
    if (!this.controlsHost) return;
    if (this.bossId === 'fusion_gas') {
      const z = this.computeZ(this.tempK, this.pressAtm, this.gasType);
      const isNearIdeal = Math.abs(z - 1) <= 0.04 && this.gasType === 'CO2';
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>🌡 温度 T（熱運動エネルギー ∝ T）</span>
            <span class="control-val" id="fb-t-val">${this.tempK} K</span>
          </div>
          <input type="range" class="cyber-slider" id="fb-t-slider" min="200" max="800" step="10" value="${this.tempK}" />
          <div class="slider-bounds"><span>200 K（低温）</span><span>800 K（高温）</span></div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>🗜 圧力 P（気体: ${this.gasType} / Z = <b id="fb-z-val">${z.toFixed(3)}</b>）</span>
            <span class="control-val" id="fb-p-val">${this.pressAtm} atm</span>
          </div>
          <input type="range" class="cyber-slider" id="fb-p-slider" min="1" max="200" step="1" value="${this.pressAtm}" />
          <div class="slider-bounds"><span>1 atm（低圧）</span><span>200 atm（高圧）</span></div>
        </div>
        <button class="btn-fire" id="fb-attack" style="background:linear-gradient(135deg,#2563eb 0%,#0d9488 100%); border-color:#0f172a;">
          <span>🔬 解析アタック</span>
          <small>${isNearIdeal ? 'Z ≈ 1.00 理想化OK！' : '高温・低圧で Z → 1.00 へ'}</small>
        </button>
      `;

      const tSlider = this.controlsHost.querySelector<HTMLInputElement>('#fb-t-slider')!;
      const pSlider = this.controlsHost.querySelector<HTMLInputElement>('#fb-p-slider')!;
      const updateVals = () => {
        this.tempK = Number(tSlider.value);
        this.pressAtm = Number(pSlider.value);
        const curZ = this.computeZ(this.tempK, this.pressAtm, this.gasType);
        const tEl = this.controlsHost?.querySelector('#fb-t-val');
        const pEl = this.controlsHost?.querySelector('#fb-p-val');
        const zEl = this.controlsHost?.querySelector('#fb-z-val');
        if (tEl) tEl.textContent = `${this.tempK} K`;
        if (pEl) pEl.textContent = `${this.pressAtm} atm`;
        if (zEl) zEl.textContent = curZ.toFixed(3);
        audio.playTick();
      };
      tSlider.addEventListener('input', updateVals);
      pSlider.addEventListener('input', updateVals);

      this.controlsHost.querySelector('#fb-attack')?.addEventListener('click', () => {
        const curZ = this.computeZ(this.tempK, this.pressAtm, this.gasType);
        if (Math.abs(curZ - 1.0) <= 0.045) {
          audio.playTargetHit();
          this.cb?.showToast(`🎯 圧縮因子 Z = ${curZ.toFixed(3)}！高温・低圧で理想気体化に成功！`, 'success', 2200);
          this.cb?.onSolve();
        } else {
          audio.playSpark();
          spawnSparks(this.sparks, 320, 150, 24);
          const hint =
            curZ < 1
              ? `Z = ${curZ.toFixed(2)} < 1（分子間力 a で収縮中）！温度 T を上げ、圧力 P を下げよう！`
              : `Z = ${curZ.toFixed(2)} > 1（分子自身の体積 b で反発中）！圧力 P を下げよう！`;
          this.cb?.showToast(hint, 'fail', 2600);
        }
      });
    } else {
      const kMax = this.computePhotoKmaxEv();
      const el = this.getCurrentElement();
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>⚛ ターゲット元素（電子配置・I₁）</span>
            <span class="control-val" id="fb-el-i1">I₁ = ${el.i1Ev.toFixed(2)} eV</span>
          </div>
          <div class="btn-row">
            ${ELEMENTS.map(
              (item) => `
              <button class="btn-secondary ${item.id === this.elemId ? 'active' : ''}" data-fb-el="${item.id}" style="font-size:12px; padding:5px 10px;">
                ${item.id} (${item.shells.join(',')})
              </button>
            `
            ).join('')}
          </div>
          <div class="slider-bounds"><span>${el.note}</span></div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>⚡ 入射光の振動数 ν（K_max = <b id="fb-k-val">${kMax > 0 ? kMax.toFixed(2) : '0.00'} eV</b>）</span>
            <span class="control-val" id="fb-f-val">${this.freq15.toFixed(2)} ×10¹⁵ Hz</span>
          </div>
          <input type="range" class="cyber-slider" id="fb-f-slider" min="0.80" max="3.00" step="0.05" value="${this.freq15}" />
          <div class="slider-bounds"><span>0.80×10¹⁵ Hz</span><span>目標 K_max: 1.5〜2.5 eV</span><span>3.00×10¹⁵ Hz</span></div>
        </div>
        <button class="btn-fire" id="fb-attack" style="background:linear-gradient(135deg,#2563eb 0%,#9333ea 100%); border-color:#0f172a;">
          <span>⚡ 光電子アタック</span>
          <small>Na選択 ＋ K_max 1.5〜2.5 eV</small>
        </button>
      `;

      this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-fb-el]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playClick();
          this.elemId = btn.dataset.fbEl as 'Na' | 'Mg' | 'Ne';
          this.renderControls();
        });
      });

      const fSlider = this.controlsHost.querySelector<HTMLInputElement>('#fb-f-slider')!;
      fSlider.addEventListener('input', () => {
        this.freq15 = Number(fSlider.value);
        const km = this.computePhotoKmaxEv();
        const fEl = this.controlsHost?.querySelector('#fb-f-val');
        const kEl = this.controlsHost?.querySelector('#fb-k-val');
        if (fEl) fEl.textContent = `${this.freq15.toFixed(2)} ×10¹⁵ Hz`;
        if (kEl) kEl.textContent = `${km > 0 ? km.toFixed(2) : '0.00'} eV`;
        audio.playTick();
      });

      this.controlsHost.querySelector('#fb-attack')?.addEventListener('click', () => {
        const km = this.computePhotoKmaxEv();
        if (this.elemId !== 'Na') {
          audio.playSpark();
          spawnSparks(this.sparks, 240, 140, 22);
          const msg =
            this.elemId === 'Ne'
              ? 'Ne（18族・貴ガス）は閉殻でイオン化エネルギーが21.6 eVと極めて大きく放出不可！最小の1族元素を選ぼう！'
              : 'Mg（2族）よりさらにイオン化エネルギーが小さい1族元素(Na)を選ぼう！';
          this.cb?.showToast(msg, 'fail', 2600);
          return;
        }
        if (km >= 1.5 && km <= 2.5) {
          audio.playTargetHit();
          this.cb?.showToast(`⚡ 光電子 K_max = ${km.toFixed(2)} eV！融合ボス装甲を突破！`, 'success', 2200);
          this.cb?.onSolve();
        } else {
          audio.playSpark();
          spawnSparks(this.sparks, 300, 150, 22);
          const msg =
            km <= 0
              ? 'hν < I₁ で光電子が飛び出さない！振動数 ν を上げよう！'
              : km < 1.5
              ? `K_max = ${km.toFixed(2)} eV（弱すぎ）！振動数 ν をもう少し上げよう（目安 1.65〜1.85×10¹⁵ Hz）`
              : `K_max = ${km.toFixed(2)} eV（強すぎ）！振動数 ν を少し下げよう（目標 1.5〜2.5 eV）`;
          this.cb?.showToast(msg, 'fail', 2600);
        }
      });
    }
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.bossId === 'fusion_gas') {
      const speedScale = Math.sqrt(this.tempK / 300) * 0.9;
      for (const p of this.particles) {
        p.x += p.vx * speedScale * dt;
        p.y += p.vy * speedScale * dt;
        if (p.x < 0.06) {
          p.x = 0.06;
          p.vx = Math.abs(p.vx);
        } else if (p.x > 0.94) {
          p.x = 0.94;
          p.vx = -Math.abs(p.vx);
        }
        if (p.y < 0.08) {
          p.y = 0.08;
          p.vy = Math.abs(p.vy);
        } else if (p.y > 0.92) {
          p.y = 0.92;
          p.vy = -Math.abs(p.vy);
        }
      }
    } else {
      const km = this.computePhotoKmaxEv();
      this.emitCooldown -= dt;
      if (km > 0 && this.emitCooldown <= 0) {
        this.emitCooldown = 0.28;
        this.ejectedElectrons.push({
          x: 0,
          y: 0,
          vx: 110 + km * 45,
          vy: (Math.random() - 0.5) * 45,
          life: 1.4,
        });
      }
      for (let i = this.ejectedElectrons.length - 1; i >= 0; i--) {
        const e = this.ejectedElectrons[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.life -= dt;
        if (e.life <= 0) this.ejectedElectrons.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    drawCyberGrid(ctx, w, h, 28);
    const dark = isDarkThemeActive();
    const ink = dark ? '#f1f5f9' : '#0f172a';
    const subInk = dark ? '#94a3b8' : '#475569';

    if (this.bossId === 'fusion_gas') {
      this.renderGasBoss(ctx, w, h, ink, subInk, dark);
    } else {
      this.renderPhotoBoss(ctx, w, h, ink, subInk, dark);
    }
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderGasBoss(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    ink: string,
    subInk: string,
    dark: boolean
  ): void {
    const pad = 18;
    const leftW = Math.min(w * 0.44, 380);
    const boxX = pad;
    const boxY = 44;
    const boxH = h - 62;

    // Header
    ctx.fillStyle = ink;
    ctx.font = '700 14px "Chakra Petch", sans-serif';
    ctx.fillText('FUSION BOSS 01：気体分子運動論 × 実在気体（CO₂）', pad, 26);

    // Left: Molecular chamber
    ctx.fillStyle = dark ? '#1e293b' : '#f8fafc';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, leftW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    const z = this.computeZ(this.tempK, this.pressAtm, this.gasType);
    const showAttraction = this.tempK < 450 && this.pressAtm > 30;
    const molecR = 4 + (this.pressAtm / 200) * 5;

    // Draw intermolecular attraction lines when cool/dense
    if (showAttraction) {
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < this.particles.length; i++) {
        for (let j = i + 1; j < this.particles.length; j++) {
          const ax = boxX + this.particles[i].x * leftW;
          const ay = boxY + this.particles[i].y * boxH;
          const bx = boxX + this.particles[j].x * leftW;
          const by = boxY + this.particles[j].y * boxH;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < 62) {
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }
      ctx.setLineDash([]);
    }

    // Draw molecules
    for (const p of this.particles) {
      const px = boxX + p.x * leftW;
      const py = boxY + p.y * boxH;
      ctx.fillStyle = this.tempK > 550 ? '#ef4444' : this.tempK > 380 ? '#f59e0b' : '#2563eb';
      ctx.beginPath();
      ctx.arc(px, py, molecR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = subInk;
    ctx.font = '700 11.5px "Chakra Petch", sans-serif';
    ctx.fillText(`v_rms ∝ √T (${this.tempK} K) / 圧力 ${this.pressAtm} atm`, boxX + 10, boxY + boxH - 10);

    // Right: Z vs P Graph
    const gx = boxX + leftW + 26;
    const gy = boxY + 12;
    const gw = Math.max(180, w - gx - 22);
    const gh = boxH - 26;

    ctx.fillStyle = dark ? '#111827' : '#ffffff';
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 10);
    ctx.fill();
    ctx.stroke();

    const plotX = gx + 42;
    const plotY = gy + 24;
    const plotW = gw - 58;
    const plotH = gh - 52;

    // Axes
    ctx.strokeStyle = subInk;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plotX, plotY);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.stroke();

    // Z = 1.0 ideal dashed line
    const yOfZ = (zv: number) => plotY + plotH - ((zv - 0.3) / 1.5) * plotH;
    const yIdeal = yOfZ(1.0);
    ctx.strokeStyle = '#16a34a';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plotX, yIdeal);
    ctx.lineTo(plotX + plotW, yIdeal);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#16a34a';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillText('Z = 1.0 (理想気体)', plotX + plotW - 105, yIdeal - 6);

    // Real gas curve at current T
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const pVal = 1 + (i / 40) * 199;
      const zVal = this.computeZ(this.tempK, pVal, this.gasType);
      const cx = plotX + (pVal / 200) * plotW;
      const cy = Math.max(plotY + 4, Math.min(plotY + plotH - 4, yOfZ(zVal)));
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Current operating point
    const curX = plotX + (this.pressAtm / 200) * plotW;
    const curY = Math.max(plotY + 4, Math.min(plotY + plotH - 4, yOfZ(z)));
    const ok = Math.abs(z - 1) <= 0.045;
    ctx.fillStyle = ok ? '#16a34a' : '#ea580c';
    ctx.beginPath();
    ctx.arc(curX, curY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Labels
    ctx.fillStyle = ink;
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillText('圧縮因子 Z = PV/nRT グラフ', plotX, gy + 16);
    ctx.fillText(`現在 Z = ${z.toFixed(3)} ${ok ? '✓ 理想範囲！' : ''}`, plotX + 6, plotY + plotH + 20);
    ctx.fillStyle = subInk;
    ctx.fillText('圧力 P (atm) →', plotX + plotW - 86, plotY + plotH + 20);
  }

  private renderPhotoBoss(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    ink: string,
    subInk: string,
    dark: boolean
  ): void {
    const el = this.getCurrentElement();
    const ePhoton = 4.136 * this.freq15;
    const kMax = ePhoton - el.i1Ev;

    ctx.fillStyle = ink;
    ctx.font = '700 14px "Chakra Petch", sans-serif';
    ctx.fillText('FUSION BOSS 02：光電効果 × 電子配置・第1イオン化エネルギー', 18, 26);

    const cx = w * 0.34;
    const cy = h * 0.54;

    // Incoming photon wave from left
    const waveColor =
      this.freq15 < 1.3 ? '#ef4444' : this.freq15 < 1.9 ? '#2563eb' : '#9333ea';
    ctx.strokeStyle = waveColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    const startX = 24;
    const endX = cx - 76;
    for (let x = startX; x <= endX; x += 3) {
      const phase = (x - startX) * (0.06 + this.freq15 * 0.06) - this.time * 9;
      const y = cy + Math.sin(phase) * 14;
      if (x === startX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = waveColor;
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillText(`光子 hν = ${ePhoton.toFixed(2)} eV`, startX, cy - 26);

    // Atom nucleus & electron shells (K, L, M)
    el.shells.forEach((count, shellIdx) => {
      const r = 28 + shellIdx * 24;
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.4)' : 'rgba(100,116,139,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + this.time * (1.2 - shellIdx * 0.3);
        const ex = cx + Math.cos(ang) * r;
        const ey = cy + Math.sin(ang) * r;
        const isValence = shellIdx === el.shells.length - 1;
        ctx.fillStyle = isValence ? el.color : '#64748b';
        ctx.beginPath();
        ctx.arc(ex, ey, isValence ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Nucleus
    ctx.fillStyle = el.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(el.id, cx, cy + 4);
    ctx.textAlign = 'left';

    // Ejected photoelectrons flying right
    for (const pe of this.ejectedElectrons) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx + 68 + pe.x, cy + pe.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Right panel: Energy bar readout
    const rx = Math.max(w * 0.58, cx + 115);
    const rw = Math.max(170, w - rx - 20);
    const ry = 46;
    const rh = h - 66;

    ctx.fillStyle = dark ? '#111827' : '#ffffff';
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillText(`選択元素: ${el.label}`, rx + 12, ry + 24);
    ctx.fillStyle = subInk;
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.fillText(`電子配置: K=${el.shells[0]}, L=${el.shells[1]}${el.shells[2] ? `, M=${el.shells[2]}` : ''}`, rx + 12, ry + 46);
    ctx.fillText(`第1イオン化エネルギー I₁ = ${el.i1Ev.toFixed(2)} eV`, rx + 12, ry + 66);
    ctx.fillText(`入射光子エネルギー hν = ${ePhoton.toFixed(2)} eV`, rx + 12, ry + 86);

    const ok = this.elemId === 'Na' && kMax >= 1.5 && kMax <= 2.5;
    ctx.fillStyle = ok ? '#16a34a' : kMax > 0 ? '#2563eb' : '#dc2626';
    ctx.font = '700 16px "Chakra Petch", sans-serif';
    ctx.fillText(
      kMax > 0 ? `K_max = ${kMax.toFixed(2)} eV` : '光電子放出なし (hν < I₁)',
      rx + 12,
      ry + 118
    );

    ctx.fillStyle = subInk;
    ctx.font = '700 11.5px "Chakra Petch", sans-serif';
    ctx.fillText('目標：Na選択 ＆ K_max ∈ [1.5, 2.5] eV', rx + 12, ry + 142);
  }

  public unmount(): void {
    this.controlsHost = null;
    this.cb = null;
  }

  public getDebugState(): Record<string, unknown> {
    return {
      bossId: this.bossId,
      tempK: this.tempK,
      pressAtm: this.pressAtm,
      elemId: this.elemId,
      freq15: this.freq15,
    };
  }
}
