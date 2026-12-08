import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type SubMode = 'photo' | 'bohr' | 'decay';

const WORK_FUNC_EV = 2.5; // Metal work function W = 2.5 eV (threshold ~496 nm)
const HC_EV_NM = 1240; // h*c ≈ 1240 eV·nm

const ELEMENT_BY_Z: Record<number, string> = {
  82: 'Pb', 83: 'Bi', 84: 'Po', 85: 'At', 86: 'Rn',
  87: 'Fr', 88: 'Ra', 89: 'Ac', 90: 'Th', 91: 'Pa',
  92: 'U', 93: 'Np', 94: 'Pu',
};

function nmToColor(nm: number): string {
  if (nm < 380) return '#a855f7'; // UV violet glow
  if (nm < 440) return '#7c3aed';
  if (nm < 490) return '#2563eb';
  if (nm < 520) return '#06b6d4';
  if (nm < 565) return '#22c55e';
  if (nm < 595) return '#eab308';
  if (nm < 630) return '#f97316';
  return '#ef4444';
}

export class Stage12Atomic implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private mode: SubMode = 'photo';
  private photoSolved = false;
  private bohrSolved = false;
  private decaySolved = false;
  private quizTriggered = false;

  // Part A: Photoelectric effect
  private lambdaNm = 620; // 300 (UV) to 700 (Red) nm
  private intensity = 3;  // 1 to 5
  private electrons: { x: number; y: number; vx: number }[] = [];
  private time = 0;

  // Part B: Bohr model orbit jump (Target: H-alpha 656 nm => n=3 -> n=2)
  private nInit = 4;
  private nFinal = 2;
  private jumpAnim = 0; // 0..1
  private emittedNm: number | null = null;

  // Part C: Step 42 Nuclear Decay Chain (U-238 (Z=92,A=238) -> Ra-226 (Z=88,A=226): 3 alpha + 2 beta)
  private curZ = 92;
  private curA = 238;
  private readonly targetZ = 88;
  private readonly targetA = 226;
  private decayHistory: { z: number; a: number; step: string }[] = [];

  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.mode = 'photo';
    this.photoSolved = false;
    this.bohrSolved = false;
    this.decaySolved = false;
    this.quizTriggered = false;
    this.lambdaNm = 620;
    this.intensity = 3;
    this.electrons = [];
    this.nInit = 4;
    this.nFinal = 2;
    this.emittedNm = null;
    this.resetDecay();
    this.sparks = [];
    this.renderControls();
  }

  private resetDecay(): void {
    this.curZ = 92;
    this.curA = 238;
    this.decayHistory = [{ z: 92, a: 238, step: 'START' }];
  }

  private getPhotonEv(): number {
    return HC_EV_NM / this.lambdaNm;
  }

  private renderControls(): void {
    const pMark = this.photoSolved ? ' ✓' : '';
    const bMark = this.bohrSolved ? ' ✓' : '';
    const dMark = this.decaySolved ? ' ✓' : '';

    if (this.mode === 'photo') {
      const hv = this.getPhotonEv();
      const kMax = Math.max(0, hv - WORK_FUNC_EV);
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>光の波長 λ / 振動数 ν（仕事関数 W = ${WORK_FUNC_EV.toFixed(1)} eV）</span>
            <span class="control-val" id="s12-lam-val">${this.lambdaNm} nm (hν=${hv.toFixed(2)}eV)</span>
          </div>
          <input type="range" class="cyber-slider" id="s12-lam" min="300" max="700" step="10" value="${this.lambdaNm}" />
          <div class="slider-bounds"><span>300nm (紫外・高ν)</span><span>500nm</span><span>700nm (赤・低ν)</span></div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>光の強さ（光量） / ミッション切替</span>
            <span class="control-val" id="s12-int-val">強さ ${this.intensity} / Kmax=${kMax.toFixed(2)}eV</span>
          </div>
          <input type="range" class="cyber-slider" id="s12-int" min="1" max="5" step="1" value="${this.intensity}" />
          <div class="btn-row">
            <button class="btn-secondary active" id="s12-tab-photo" style="font-size:11px; padding:5px 8px;">① 光電効果${pMark}</button>
            <button class="btn-secondary" id="s12-tab-bohr" style="font-size:11px; padding:5px 8px;">② ボーア模型${bMark}</button>
            <button class="btn-secondary" id="s12-tab-decay" style="font-size:11px; padding:5px 8px;">③ 核崩壊チェーン${dMark}</button>
          </div>
        </div>
        <button class="btn-fire" id="s12-lock-photo">
          <span>光電子検出</span>
          <small>hν > W を突破</small>
        </button>
      `;

      const lamSlider = this.controlsHost.querySelector<HTMLInputElement>('#s12-lam')!;
      const intSlider = this.controlsHost.querySelector<HTMLInputElement>('#s12-int')!;
      const lamVal = this.controlsHost.querySelector('#s12-lam-val')!;
      const intVal = this.controlsHost.querySelector('#s12-int-val')!;

      const refresh = () => {
        const e = this.getPhotonEv();
        const k = Math.max(0, e - WORK_FUNC_EV);
        lamVal.textContent = `${this.lambdaNm} nm (hν=${e.toFixed(2)}eV)`;
        intVal.textContent = `強さ ${this.intensity} / Kmax=${k.toFixed(2)}eV`;
      };

      lamSlider.addEventListener('input', () => {
        this.lambdaNm = Number(lamSlider.value);
        refresh();
        audio.playTick();
      });
      intSlider.addEventListener('input', () => {
        this.intensity = Number(intSlider.value);
        refresh();
        audio.playTick();
      });

      this.controlsHost.querySelector('#s12-lock-photo')?.addEventListener('click', () => {
        const e = this.getPhotonEv();
        if (e > WORK_FUNC_EV + 0.15) {
          this.photoSolved = true;
          audio.playTargetHit();
          this.checkBothSolved('光電効果・光電子放出クリア！');
        } else {
          spawnSparks(this.sparks, this.lastW * 0.28, this.lastH * 0.5, 20);
          audio.playSpark();
          this.cb.showToast(
            `振動数不足（hν=${e.toFixed(2)}eV < W=2.5eV）！光を強くしても電子は出ません。波長を短く（青〜紫外）しよう！`,
            'fail',
            2600
          );
        }
      });
    } else if (this.mode === 'bohr') {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>遷移前の上位軌道 n_i（目標: 赤色 Hα線 656 nm）</span>
            <span class="control-val">n_i = ${this.nInit}</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.nInit === 2 ? 'active' : ''}" data-ni="2" style="font-size:11px; padding:5px 8px;">n = 2</button>
            <button class="btn-secondary ${this.nInit === 3 ? 'active' : ''}" data-ni="3" style="font-size:11px; padding:5px 8px;">n = 3</button>
            <button class="btn-secondary ${this.nInit === 4 ? 'active' : ''}" data-ni="4" style="font-size:11px; padding:5px 8px;">n = 4</button>
            <button class="btn-secondary" id="s12-tab-photo" style="font-size:11px; padding:5px 8px;">① 光電${pMark}</button>
            <button class="btn-secondary" id="s12-tab-decay" style="font-size:11px; padding:5px 8px;">③ 核崩壊${dMark}</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>遷移後の下位軌道 n_f（n_i > n_f で発光）</span>
            <span class="control-val">n_f = ${this.nFinal}</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.nFinal === 1 ? 'active' : ''}" data-nf="1" style="font-size:11px; padding:5px 8px;">n=1 (ライマン)</button>
            <button class="btn-secondary ${this.nFinal === 2 ? 'active' : ''}" data-nf="2" style="font-size:11px; padding:5px 8px;">n=2 (バルマー)</button>
            <button class="btn-secondary ${this.nFinal === 3 ? 'active' : ''}" data-nf="3" style="font-size:11px; padding:5px 8px;">n=3 (パッシェン)</button>
          </div>
        </div>
        <button class="btn-fire" id="s12-jump">
          <span>遷移実行 (JUMP!)</span>
          <small>656nm 赤色光を放出</small>
        </button>
      `;

      this.controlsHost.querySelectorAll('[data-ni]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.nInit = Number((btn as HTMLElement).dataset.ni);
          audio.playClick();
          this.renderControls();
        });
      });
      this.controlsHost.querySelectorAll('[data-nf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.nFinal = Number((btn as HTMLElement).dataset.nf);
          audio.playClick();
          this.renderControls();
        });
      });

      this.controlsHost.querySelector('#s12-jump')?.addEventListener('click', () => {
        if (this.nInit <= this.nFinal) {
          audio.playSpark();
          this.cb.showToast('発光させるには上位軌道から下位軌道（n_i > n_f）へ遷移させよう！', 'fail', 2200);
          return;
        }
        const eDiff = 13.6 * (1 / (this.nFinal * this.nFinal) - 1 / (this.nInit * this.nInit));
        const nm = Math.round(HC_EV_NM / eDiff);
        this.emittedNm = nm;
        this.jumpAnim = 0.01;
        audio.playLaunch();

        if (this.nInit === 3 && this.nFinal === 2) {
          this.bohrSolved = true;
          audio.playTargetHit();
          this.checkBothSolved(`バルマー系列 Hα線（${nm} nm）放出成功！`);
        } else {
          audio.playSpark();
          this.cb.showToast(
            `放出波長 λ = ${nm} nm（n=${this.nInit}→${this.nFinal}）！目標はバルマー系列の赤い Hα線（656 nm）です！`,
            'fail',
            2600
          );
        }
      });
    } else {
      const sym = ELEMENT_BY_Z[this.curZ] ?? `X(${this.curZ})`;
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>☢ 原子核崩壊チェーン（現在: ²³⁸U → 目標: ²²⁶₈₈Ra）</span>
            <span class="control-val">A=${this.curA}, Z=${this.curZ} (${sym})</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary" id="s12-tab-photo" style="font-size:11px; padding:5px 8px;">① 光電${pMark}</button>
            <button class="btn-secondary" id="s12-tab-bohr" style="font-size:11px; padding:5px 8px;">② ボーア${bMark}</button>
            <button class="btn-secondary active" id="s12-tab-decay" style="font-size:11px; padding:5px 8px;">③ 核崩壊${dMark}</button>
            <button class="btn-secondary" id="s12-decay-reset" style="font-size:11px; padding:5px 8px;">リセット</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>崩壊ステップを発動（質量数 A と原子番号 Z を追跡）</span>
            <span class="control-val">手順 ${this.decayHistory.length - 1}</span>
          </div>
          <div class="btn-row">
            <button class="btn-primary" id="s12-alpha" style="background:#ea580c; font-size:12px;">α崩壊 (A-4, Z-2)</button>
            <button class="btn-primary" id="s12-beta" style="background:#2563eb; font-size:12px;">β崩壊 (A±0, Z+1)</button>
          </div>
        </div>
        <button class="btn-fire" id="s12-decay-hint" style="background:linear-gradient(180deg,#7c3aed 0%,#6d28d9 100%); border-color:#5b21b6;">
          <span>崩壊ヒント</span>
          <small>α3回・β2回でRa-226</small>
        </button>
      `;

      const checkDecay = () => {
        if (this.curZ === this.targetZ && this.curA === this.targetA) {
          this.decaySolved = true;
          audio.playTargetHit();
          this.cb.onBonus?.('decay', '²³⁸₉₂U → ²²⁶₈₈Ra の原子核崩壊チェーンを完全制覇！');
          this.cb.showToast('☢ 原子核崩壊チェーン達成！²³⁸₉₂U → ²²⁶₈₈Ra（α崩壊3回＋β崩壊2回）！', 'success', 2800);
        } else if (this.curA < this.targetA || this.curZ < 82 || this.curZ > 94) {
          audio.playSpark();
          spawnSparks(this.sparks, this.lastW * 0.32, this.lastH * 0.52, 20);
          this.cb.showToast('目標の質量数Aを下回りました！リセットして α・β 回数を計算し直そう！', 'fail', 2400);
        }
        this.renderControls();
      };

      this.controlsHost.querySelector('#s12-alpha')?.addEventListener('click', () => {
        this.curA -= 4;
        this.curZ -= 2;
        this.decayHistory.push({ z: this.curZ, a: this.curA, step: 'α' });
        audio.playLaunch();
        spawnSparks(this.sparks, this.lastW * 0.30, this.lastH * 0.52, 12);
        checkDecay();
      });
      this.controlsHost.querySelector('#s12-beta')?.addEventListener('click', () => {
        this.curZ += 1;
        this.decayHistory.push({ z: this.curZ, a: this.curA, step: 'β' });
        audio.playClick();
        checkDecay();
      });
      this.controlsHost.querySelector('#s12-decay-reset')?.addEventListener('click', () => {
        audio.playClick();
        this.resetDecay();
        this.renderControls();
      });
      this.controlsHost.querySelector('#s12-decay-hint')?.addEventListener('click', () => {
        audio.playClick();
        this.cb.showToast('質量数 A は α崩壊でのみ4減る！238→226 は ΔA=-12 ⇒ α崩壊3回、次に Z を88に合わせるため β崩壊2回！', 'info', 3000);
      });
    }

    this.controlsHost.querySelector('#s12-tab-photo')?.addEventListener('click', () => {
      if (this.mode !== 'photo') {
        this.mode = 'photo';
        audio.playClick();
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#s12-tab-bohr')?.addEventListener('click', () => {
      if (this.mode !== 'bohr') {
        this.mode = 'bohr';
        audio.playClick();
        this.renderControls();
      }
    });
    this.controlsHost.querySelector('#s12-tab-decay')?.addEventListener('click', () => {
      if (this.mode !== 'decay') {
        this.mode = 'decay';
        audio.playClick();
        this.renderControls();
      }
    });
  }

  private checkBothSolved(msg: string): void {
    if (this.photoSolved && this.bohrSolved && !this.quizTriggered) {
      this.quizTriggered = true;
      this.cb.showToast('原子物理学ミッション完全突破！立式・確認クイズへ！', 'success', 2200);
      this.cb.onSolve();
    } else if (!this.bohrSolved) {
      this.cb.showToast(`${msg} 次は「② ボーア模型」に挑戦！`, 'info', 2500);
      this.mode = 'bohr';
      this.renderControls();
    } else if (!this.photoSolved) {
      this.cb.showToast(`${msg} 次は「① 光電効果」に挑戦！`, 'info', 2500);
      this.mode = 'photo';
      this.renderControls();
    }
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.mode === 'photo') {
      const hv = this.getPhotonEv();
      const kMax = hv - WORK_FUNC_EV;
      if (kMax > 0) {
        if (Math.random() < this.intensity * 4.5 * dt) {
          this.electrons.push({
            x: 0.29,
            y: 0.34 + Math.random() * 0.36,
            vx: 0.22 + kMax * 0.16,
          });
        }
      }
      for (let i = this.electrons.length - 1; i >= 0; i--) {
        this.electrons[i].x += this.electrons[i].vx * dt;
        if (this.electrons[i].x > 0.76) {
          this.electrons.splice(i, 1);
        }
      }
    } else if (this.mode === 'bohr' && this.jumpAnim > 0 && this.jumpAnim < 1) {
      this.jumpAnim = Math.min(1, this.jumpAnim + dt * 2.0);
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    if (this.mode === 'photo') {
      this.renderPhoto(ctx, w, h);
    } else if (this.mode === 'bohr') {
      this.renderBohr(ctx, w, h);
    } else {
      this.renderDecay(ctx, w, h);
    }
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderDecay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Header
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('③ 原子核崩壊チェーンパズル（α崩壊: ⁴₂He放出 ／ β崩壊: e⁻放出）', 18, 28);

    // Left: Current Nucleus glow orb
    const cx = w * 0.28;
    const cy = h * 0.54;
    const sym = ELEMENT_BY_Z[this.curZ] ?? 'X';
    const pulse = 1 + Math.sin(this.time * 5) * 0.05;
    const isMatch = this.curZ === this.targetZ && this.curA === this.targetA;

    ctx.fillStyle = isMatch ? 'rgba(34, 197, 94, 0.25)' : 'rgba(234, 88, 12, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, 62 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isMatch ? '#16a34a' : '#ea580c';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '700 28px "Chakra Petch", sans-serif';
    ctx.fillText(sym, cx + 10, cy + 10);
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillText(String(this.curA), cx - 22, cy - 8);
    ctx.fillText(String(this.curZ), cx - 22, cy + 14);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(`現在: 質量数 A=${this.curA} / 原子番号 Z=${this.curZ}`, cx, cy + 76);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`目標: ²²⁶₈₈Ra (A=${this.targetA}, Z=${this.targetZ})`, cx, cy + 96);

    // Right: Live (Z, A) Decay Path Diagram
    const gX = w * 0.52;
    const gY = 44;
    const gW = w * 0.44;
    const gH = h - 70;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = isMatch ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gX, gY, gW, gH, 12);
    ctx.fill();
    ctx.stroke();

    const pL = gX + 42;
    const pR = gX + gW - 18;
    const pT = gY + 26;
    const pB = gY + gH - 28;
    const toX = (z: number) => pL + ((z - 86) / (94 - 86)) * (pR - pL);
    const toY = (a: number) => pB - ((a - 222) / (240 - 222)) * (pB - pT);

    // Axes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pL, pT);
    ctx.lineTo(pL, pB);
    ctx.lineTo(pR, pB);
    ctx.stroke();

    // Target marker
    const tx = toX(this.targetZ);
    const ty = toY(this.targetA);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(tx, ty, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GOAL ²²⁶Ra', tx + 10, ty + 4);

    // Path polyline
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    this.decayHistory.forEach((pt, idx) => {
      const px = toX(pt.z);
      const py = toY(pt.a);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    this.decayHistory.forEach((pt) => {
      ctx.fillStyle = pt.step === 'α' ? '#fb923c' : pt.step === 'β' ? '#38bdf8' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(toX(pt.z), toY(pt.a), 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('A=240', gX + 6, pT + 8);
    ctx.fillText('A=222', gX + 6, pB);
    ctx.fillText('Z=86', pL, pB + 16);
    ctx.textAlign = 'right';
    ctx.fillText('Z=94 (原子番号)', pR, pB + 16);

    ctx.restore();
  }

  private renderPhoto(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const hv = this.getPhotonEv();
    const kMax = Math.max(0, hv - WORK_FUNC_EV);
    const lightCol = nmToColor(this.lambdaNm);
    const tubeX = w * 0.20;
    const tubeY = h * 0.22;
    const tubeW = w * 0.62;
    const tubeH = h * 0.60;

    // Vacuum glass tube
    ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tubeX, tubeY, tubeW, tubeH, 48);
    ctx.fill();
    ctx.stroke();

    // Metal cathode plate (left)
    const plateX = w * 0.28;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(plateX - 8, tubeY + 34, 16, tubeH - 68);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('金属板 (W=2.5eV)', plateX, tubeY + tubeH - 12);

    // Anode collector (right)
    const anodeX = w * 0.76;
    ctx.fillStyle = kMax > 0 ? '#22c55e' : '#475569';
    ctx.fillRect(anodeX - 6, tubeY + 38, 12, tubeH - 76);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('陽極コレクター', anodeX, tubeY + tubeH - 12);

    // Incoming light rays (count scales with intensity)
    ctx.strokeStyle = lightCol;
    ctx.lineWidth = 2.5 + this.intensity * 0.5;
    for (let i = 0; i < this.intensity; i++) {
      const offset = (i - (this.intensity - 1) / 2) * 14;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(w * 0.44 + offset, 16);
      ctx.lineTo(plateX + 6, h * 0.50 + offset);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Ejected photoelectrons
    for (const el of this.electrons) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(el.x * w, el.y * h, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 9px "Chakra Petch", sans-serif';
      ctx.fillText('-', el.x * w, el.y * h + 3);
    }

    // Status HUD
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = kMax > 0 ? '#22c55e' : lightCol;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(14, 14, 290, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('① 光電効果 (K_max = hν - W)', 24, 33);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`光子エネルギー hν = ${hv.toFixed(2)} eV / 仕事関数 W = 2.50 eV`, 24, 51);
    ctx.fillStyle = kMax > 0 ? '#4ade80' : '#f87171';
    ctx.fillText(
      kMax > 0 ? `光電子放出中！ K_max = ${kMax.toFixed(2)} eV` : '放出なし（振動数 ν が限界振動数未満）',
      24,
      68
    );
    ctx.restore();
  }

  private renderBohr(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.34;
    const cy = h * 0.54;
    const baseR = Math.min(w * 0.16, h * 0.38);
    const radii = [0, baseR * 0.24, baseR * 0.50, baseR * 0.75, baseR * 1.0];

    // Orbits n=1..4
    for (let n = 1; n <= 4; n++) {
      const isInit = n === this.nInit;
      const isFinal = n === this.nFinal;
      ctx.strokeStyle = isInit ? '#facc15' : isFinal ? '#38bdf8' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = isInit || isFinal ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radii[n], 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`n=${n}`, cx + radii[n] + 4, cy + 4);
    }

    // Hydrogen nucleus
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('H+', cx, cy + 3);

    // Electron orbiting
    const rCur =
      this.jumpAnim > 0
        ? radii[this.nInit] + (radii[this.nFinal] - radii[this.nInit]) * this.jumpAnim
        : radii[this.nInit];
    const ang = this.time * 2.2;
    const ex = cx + Math.cos(ang) * rCur;
    const ey = cy + Math.sin(ang) * rCur;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(ex, ey, 7, 0, Math.PI * 2);
    ctx.fill();

    // Right panel: Spectrometer
    const spX = w * 0.58;
    const spY = 48;
    const spW = w * 0.38;
    const spH = h - 84;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = this.bohrSolved ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(spX, spY, spW, spH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('水素原子スペクトル分光器', spX + 14, spY + 26);

    // Visible spectrum bar (380..720 nm)
    const barX = spX + 14;
    const barY = spY + 48;
    const barW = spW - 28;
    const barH = 38;
    ctx.fillStyle = '#020617';
    ctx.fillRect(barX, barY, barW, barH);

    // Target H-alpha line at 656 nm
    const targetFrac = (656 - 380) / (720 - 380);
    const targetPx = barX + targetFrac * barW;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(targetPx, barY - 6);
    ctx.lineTo(targetPx, barY + barH + 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Emitted line if visible
    if (this.emittedNm !== null) {
      if (this.emittedNm >= 380 && this.emittedNm <= 720) {
        const f = (this.emittedNm - 380) / (720 - 380);
        ctx.fillStyle = nmToColor(this.emittedNm);
        ctx.fillRect(barX + f * barW - 3, barY, 6, barH);
      }
      ctx.fillStyle = '#facc15';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(`放出波長: λ = ${this.emittedNm} nm`, barX, barY + 64);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText('遷移を実行して波長を測定しよう', barX, barY + 64);
    }

    ctx.fillStyle = '#fca5a5';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('目標: バルマー系列 Hα (赤 656 nm)', barX, barY + 90);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillText('E_n = -13.6 / n² [eV]', barX, barY + 112);

    // Top-left title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('② ボーアの原子模型（軌道遷移とスペクトル）', 18, 30);
    ctx.restore();
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      mode: this.mode,
      photoSolved: this.photoSolved,
      bohrSolved: this.bohrSolved,
      lambdaNm: this.lambdaNm,
      nInit: this.nInit,
      nFinal: this.nFinal,
      emittedNm: this.emittedNm,
    };
  }
}
