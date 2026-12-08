import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

interface GasMission {
  gasFormula: string;
  gasName: string;
  gasColor: string;
  correctReactant: string;
  correctCollection: 'upward' | 'downward' | 'water';
  correctDryer: 'soda_lime' | 'conc_h2so4' | 'cacl2';
  hint: string;
}

const MISSIONS: GasMission[] = [
  {
    gasFormula: 'NH3',
    gasName: 'アンモニア（塩基性・空気より軽い・水に易溶）',
    gasColor: 'rgba(147, 197, 253, 0.55)',
    correctReactant: 'nh4cl_caoh2',
    correctCollection: 'upward',
    correctDryer: 'soda_lime',
    hint: 'NH4Cl + Ca(OH)2(加熱)で発生。塩基性なのでソーダ石灰で乾燥、上方置換で捕集！',
  },
  {
    gasFormula: 'NO2',
    gasName: '二酸化窒素（赤褐色・酸性・空気より重い・水に溶ける）',
    gasColor: 'rgba(180, 83, 9, 0.65)',
    correctReactant: 'cu_conc_hno3',
    correctCollection: 'downward',
    correctDryer: 'conc_h2so4',
    hint: 'Cu + 濃HNO3 で発生。空気より重く水に溶けるため下方置換、酸性の濃硫酸で乾燥！',
  },
];

export class StageChem6GasLab implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private missionIdx = 0;
  private reactant = 'nh4cl_caoh2';
  private collection: 'upward' | 'downward' | 'water' = 'water';
  private dryer: 'soda_lime' | 'conc_h2so4' | 'cacl2' = 'conc_h2so4';
  private leakTimer = 0;
  private leakReason = '';
  private solved = false;
  private time = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.missionIdx = 0;
    this.reactant = 'nh4cl_caoh2';
    this.collection = 'water';
    this.dryer = 'conc_h2so4';
    this.leakTimer = 0;
    this.leakReason = '';
    this.solved = false;
    this.sparks = [];
    this.renderControls();
  }

  private runExperiment(): void {
    if (this.solved) return;
    const m = MISSIONS[this.missionIdx];

    if (this.reactant !== m.correctReactant) {
      this.triggerFail('反応物の組み合わせが違います！目的の気体が発生しません！');
      return;
    }

    // Special neutralization failure check for NH3 + conc H2SO4 or CaCl2
    if (m.gasFormula === 'NH3' && this.dryer === 'conc_h2so4') {
      this.triggerFail('中和反応エラー！塩基性のNH3が濃硫酸に吸収されてしまった！');
      return;
    }
    if (m.gasFormula === 'NH3' && this.dryer === 'cacl2') {
      this.triggerFail('付加化合物エラー！NH3はCaCl2と反応(CaCl2·8NH3)してしまう！ソーダ石灰を使おう！');
      return;
    }
    if (m.gasFormula === 'NO2' && this.dryer === 'soda_lime') {
      this.triggerFail('中和反応エラー！酸性のNO2が塩基性のソーダ石灰に吸収されてしまった！');
      return;
    }

    if (this.collection !== m.correctCollection) {
      this.triggerFail(
        this.collection === 'water'
          ? 'ガス吸収エラー！水に溶けやすい気体なので水上置換では捕集できない！'
          : 'ガス漏れ警報！空気との密度差を確認して上方置換／下方置換を選び直そう！'
      );
      return;
    }

    if (this.dryer !== m.correctDryer && !(m.gasFormula === 'NO2' && this.dryer === 'cacl2')) {
      this.triggerFail('乾燥剤が不適切です！気体の液性（酸性・塩基性）を確認しよう！');
      return;
    }

    // Success!
    audio.playBubble();
    if (this.missionIdx === 0) {
      this.missionIdx = 1;
      this.reactant = 'cu_conc_hno3';
      this.collection = 'upward';
      this.dryer = 'soda_lime';
      this.leakTimer = 0;
      audio.playTargetHit();
      this.cb.showToast(
        'Mission 1 完了！NH3を安全に捕集！次は Mission 2：二酸化窒素 NO2 を発生・捕集せよ！',
        'success',
        2600
      );
      this.renderControls();
    } else {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast('全ミッション達成！気体の製法・乾燥・捕集を完全マスター！クイズへ！', 'success', 2600);
      this.cb.onSolve();
    }
  }

  private triggerFail(msg: string): void {
    this.leakTimer = 1.6;
    this.leakReason = msg;
    spawnSparks(this.sparks, this.lastW * 0.56, this.lastH * 0.45, 34);
    audio.playSpark();
    this.cb.showToast(msg, 'fail', 2900);
  }

  private renderControls(): void {
    const m = MISSIONS[this.missionIdx];
    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>① 発生装置の反応物</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">目標: ${m.gasFormula}</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${this.reactant === 'nh4cl_caoh2' ? 'active' : ''}" data-react="nh4cl_caoh2">NH4Cl + Ca(OH)2</button>
          <button class="btn-secondary ${this.reactant === 'cu_conc_hno3' ? 'active' : ''}" data-react="cu_conc_hno3">Cu + 濃HNO3</button>
          <button class="btn-secondary ${this.reactant === 'zn_hcl' ? 'active' : ''}" data-react="zn_hcl">Zn + 希HCl</button>
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>② 捕集法 ＆ ③ 乾燥剤</span>
        </div>
        <div class="btn-row" style="margin-bottom:4px;">
          <button class="btn-secondary ${this.collection === 'upward' ? 'active' : ''}" data-col="upward">上方置換</button>
          <button class="btn-secondary ${this.collection === 'downward' ? 'active' : ''}" data-col="downward">下方置換</button>
          <button class="btn-secondary ${this.collection === 'water' ? 'active' : ''}" data-col="water">水上置換</button>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${this.dryer === 'soda_lime' ? 'active' : ''}" data-dry="soda_lime">ソーダ石灰</button>
          <button class="btn-secondary ${this.dryer === 'conc_h2so4' ? 'active' : ''}" data-dry="conc_h2so4">濃硫酸</button>
          <button class="btn-secondary ${this.dryer === 'cacl2' ? 'active' : ''}" data-dry="cacl2">塩化カルシウム</button>
        </div>
      </div>
      <button class="btn-fire" id="c6-run" style="background:linear-gradient(180deg,#0d9488 0%,#0f766e 100%); border-color:#115e59;">
        <span>気体発生・捕集</span>
        <small>Mission ${this.missionIdx + 1} / 2</small>
      </button>
    `;

    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-react]').forEach((b) => {
      b.addEventListener('click', () => {
        this.reactant = b.dataset.react!;
        audio.playClick();
        this.renderControls();
      });
    });
    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-col]').forEach((b) => {
      b.addEventListener('click', () => {
        this.collection = b.dataset.col as 'upward' | 'downward' | 'water';
        audio.playClick();
        this.renderControls();
      });
    });
    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-dry]').forEach((b) => {
      b.addEventListener('click', () => {
        this.dryer = b.dataset.dry as 'soda_lime' | 'conc_h2so4' | 'cacl2';
        audio.playClick();
        this.renderControls();
      });
    });
    this.controlsHost.querySelector('#c6-run')?.addEventListener('click', () => this.runExperiment());
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.leakTimer > 0) this.leakTimer = Math.max(0, this.leakTimer - dt);
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const m = MISSIONS[this.missionIdx];
    ctx.save();

    // Top banner
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Mission ${this.missionIdx + 1}/2: ${m.gasFormula} — ${m.gasName}`, 28, 36);

    const cy = h * 0.58;
    const x1 = w * 0.18; // Generator flask
    const x2 = w * 0.48; // Drying tube
    const x3 = w * 0.78; // Collector jar

    // Connecting glass tubes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1 + 36, cy - 36);
    ctx.lineTo(x2 - 44, cy - 36);
    ctx.moveTo(x2 + 44, cy - 36);
    ctx.lineTo(x3, cy - 36);
    ctx.lineTo(x3, cy - 8);
    ctx.stroke();

    // Animated gas bubbles moving through tube
    ctx.fillStyle = m.gasColor;
    for (let i = 0; i < 6; i++) {
      const t = ((this.time * 0.6 + i / 6) % 1);
      const gx = x1 + 40 + (x3 - x1 - 40) * t;
      ctx.beginPath();
      ctx.arc(gx, cy - 36, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. Generator Flask
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x1, cy + 16, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = this.reactant === 'cu_conc_hno3' ? 'rgba(180,83,9,0.45)' : 'rgba(56,189,248,0.35)';
    ctx.beginPath();
    ctx.arc(x1, cy + 20, 38, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    const reactLabel =
      this.reactant === 'nh4cl_caoh2'
        ? 'NH4Cl + Ca(OH)2'
        : this.reactant === 'cu_conc_hno3'
        ? 'Cu + 濃HNO3'
        : 'Zn + 希HCl';
    ctx.fillText('① 発生フラスコ', x1, cy + 82);
    ctx.fillStyle = '#0f766e';
    ctx.fillText(reactLabel, x1, cy + 18);

    // 2. Drying Chamber
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = this.leakTimer > 0 ? '#dc2626' : '#0d9488';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x2 - 48, cy - 58, 96, 56, 12);
    ctx.fill();
    ctx.stroke();

    const dryLabel =
      this.dryer === 'soda_lime' ? 'ソーダ石灰' : this.dryer === 'conc_h2so4' ? '濃硫酸' : 'CaCl2';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('③ 乾燥管', x2, cy + 18);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillText(dryLabel, x2, cy - 26);

    // 3. Collection Jar
    ctx.fillStyle = this.collection === 'water' ? 'rgba(56,189,248,0.22)' : '#ffffff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x3 - 42, cy - 28, 84, 92, 10);
    ctx.fill();
    ctx.stroke();

    const colLabel =
      this.collection === 'upward' ? '上方置換 ↑' : this.collection === 'downward' ? '下方置換 ↓' : '水上置換 💧';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`② ${colLabel}`, x3, cy + 82);

    // Gas leak cloud if failed
    if (this.leakTimer > 0) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      for (let i = 0; i < 6; i++) {
        const lx = x2 + Math.cos(this.time * 4 + i) * 45;
        const ly = cy - 45 - i * 10;
        ctx.beginPath();
        ctx.arc(lx, ly, 20 + i * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#b91c1c';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText('WARNING: ガス漏れ / 中和異常発生！', w * 0.5, h - 14);
    }

    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      missionIdx: this.missionIdx,
      reactant: this.reactant,
      collection: this.collection,
      dryer: this.dryer,
      solved: this.solved,
    };
  }
}
