import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type ReagentId = 'hcl' | 'h2s' | 'nh3' | 'naoh' | 'flame';

interface TestResult {
  reagentName: string;
  liquidColor: string;
  precipitateColor: string | null;
  precipitateLabel: string;
  flameColor?: string;
  note: string;
}

// Mystery mixture contains Ag+, Cu2+, Fe3+, Zn2+ (Na+ and Ba2+ are absent)
const PRESENT_IONS = ['Ag+', 'Cu2+', 'Fe3+', 'Zn2+'];
const CANDIDATE_IONS = ['Ag+', 'Cu2+', 'Fe3+', 'Zn2+', 'Na+', 'Ba2+'];

const REAGENT_EFFECTS: Record<ReagentId, TestResult> = {
  hcl: {
    reagentName: '希HCl 滴下',
    liquidColor: 'rgba(186, 230, 253, 0.55)',
    precipitateColor: '#f8fafc',
    precipitateLabel: '白色沈殿 AgCl↓',
    note: '白色沈殿(AgCl)が発生！ → Ag+ が存在する！',
  },
  h2s: {
    reagentName: 'H2S（酸性）通気',
    liquidColor: 'rgba(203, 213, 225, 0.5)',
    precipitateColor: '#0f172a',
    precipitateLabel: '黒色沈殿 CuS↓',
    note: '酸性条件で黒色沈殿(CuS)が発生！ → Cu2+ が存在する！',
  },
  nh3: {
    reagentName: '過剰のNH3水 投入',
    liquidColor: 'rgba(29, 78, 216, 0.78)',
    precipitateColor: '#9a3412',
    precipitateLabel: '赤褐色沈殿 Fe(OH)3↓ + 深青色 [Cu(NH3)4]2+ + 無色 [Zn(NH3)4]2+',
    note: '赤褐色沈殿(Fe(OH)3)が残り、Cu2+は深青色錯イオン・Zn2+は無色錯イオンで再溶解！',
  },
  naoh: {
    reagentName: '過剰のNaOH水 投入',
    liquidColor: 'rgba(224, 242, 254, 0.65)',
    precipitateColor: '#9a3412',
    precipitateLabel: 'Fe(OH)3(赤褐) / Cu(OH)2(青白) / Zn(OH)2は再溶解([Zn(OH)4]2-)',
    note: '両性金属イオン Zn2+ は過剰のNaOHで無色透明に再溶解！Fe3+は赤褐色沈殿のまま！',
  },
  flame: {
    reagentName: '炎色反応バーナー',
    liquidColor: 'rgba(186, 230, 253, 0.45)',
    precipitateColor: null,
    precipitateLabel: '青緑色の炎 (Cu2+)',
    flameColor: '#10b981',
    note: '青緑色の炎(Cu2+)を確認！黄色(Na+)や黄緑(Ba2+)の炎は観測されず。',
  },
};

export class StageChem5MetalIons implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private activeReagent: ReagentId | null = null;
  private testedReagents = new Set<ReagentId>();
  private selectedIons = new Set<string>();
  private solved = false;
  private time = 0;
  private settleAnim = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.activeReagent = null;
    this.testedReagents.clear();
    this.selectedIons.clear();
    this.solved = false;
    this.settleAnim = 0;
    this.sparks = [];
    this.renderControls();
  }

  private applyReagent(r: ReagentId): void {
    if (this.solved) return;
    this.activeReagent = r;
    this.testedReagents.add(r);
    this.settleAnim = 0;
    if (r === 'flame') {
      audio.playLaunch();
    } else if (r === 'h2s') {
      audio.playBubble();
    } else {
      audio.playDrop();
    }
    this.cb.showToast(REAGENT_EFFECTS[r].note, 'info', 2800);
    this.renderControls();
  }

  private toggleIon(ion: string): void {
    if (this.solved) return;
    audio.playClick();
    if (this.selectedIons.has(ion)) {
      this.selectedIons.delete(ion);
    } else {
      this.selectedIons.add(ion);
    }
    this.renderControls();
  }

  private checkSolve(): void {
    if (this.solved) return;
    const isExact =
      this.selectedIons.size === PRESENT_IONS.length &&
      PRESENT_IONS.every((ion) => this.selectedIons.has(ion));

    if (isExact) {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast(
        '系統分離ミステリー解決！未知イオンは Ag+, Cu2+, Fe3+, Zn2+ の4種！クイズへ！',
        'success',
        2600
      );
      this.cb.onSolve();
    } else {
      spawnSparks(this.sparks, this.lastW * 0.35, this.lastH * 0.55, 28);
      audio.playSpark();
      const hasWrong = Array.from(this.selectedIons).some((i) => !PRESENT_IONS.includes(i));
      const msg = hasWrong
        ? '含まれていないイオンが選ばれています！炎色反応で Na+(黄)・Ba2+(黄緑) の有無を確認しよう！'
        : 'まだ見落としているイオンがあります！HCl・H2S・過剰NH3・NaOH をすべて試して4種を特定しよう！';
      this.cb.showToast(msg, 'fail', 2800);
    }
  }

  private renderControls(): void {
    const reagentBtns: Array<{ id: ReagentId; label: string }> = [
      { id: 'hcl', label: '希HCl' },
      { id: 'h2s', label: 'H2S(酸性)' },
      { id: 'nh3', label: '過剰NH3水' },
      { id: 'naoh', label: '過剰NaOH水' },
      { id: 'flame', label: '炎色バーナー' },
    ];

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>試薬ラック（未知混合液に反応させる）</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">実験済 ${this.testedReagents.size}/5</span>
        </div>
        <div class="btn-row">
          ${reagentBtns
            .map(
              (b) =>
                `<button class="btn-secondary ${this.activeReagent === b.id ? 'active' : ''}" data-reagent="${b.id}">${b.label}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>検出したイオンをすべて選択</span>
          <span class="control-val">選択中 ${this.selectedIons.size}種</span>
        </div>
        <div class="btn-row">
          ${CANDIDATE_IONS.map(
            (ion) =>
              `<button class="btn-secondary ${this.selectedIons.has(ion) ? 'active' : ''}" data-ion="${ion}">${ion}</button>`
          ).join('')}
        </div>
      </div>
      <button class="btn-fire" id="c5-solve" style="background:linear-gradient(180deg,#0d9488 0%,#0f766e 100%); border-color:#115e59;">
        <span>特定完了（SOLVE!）</span>
        <small>未知混合液のイオン確定</small>
      </button>
    `;

    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-reagent]').forEach((btn) => {
      btn.addEventListener('click', () => this.applyReagent(btn.dataset.reagent as ReagentId));
    });
    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-ion]').forEach((btn) => {
      btn.addEventListener('click', () => this.toggleIon(btn.dataset.ion!));
    });
    this.controlsHost.querySelector('#c5-solve')?.addEventListener('click', () => this.checkSolve());
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.settleAnim < 1) {
      this.settleAnim = Math.min(1, this.settleAnim + dt * 1.4);
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    ctx.save();
    const effect = this.activeReagent ? REAGENT_EFFECTS[this.activeReagent] : null;

    // Left: Reaction Beaker / Flame Burner
    const cx = w * 0.28;
    const bkW = 148;
    const bkH = Math.min(168, h * 0.56);
    const bkTop = h - bkH - 36;
    const bkLeft = cx - bkW / 2;

    if (this.activeReagent === 'flame') {
      // Bunsen burner + blue-green Cu2+ flame
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 20, h - 78, 40, 44);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 52, h - 38, 104, 14);

      const flicker = Math.sin(this.time * 18) * 6;
      const grad = ctx.createRadialGradient(cx, h - 115, 8, cx, h - 135, 62);
      grad.addColorStop(0, '#ecfdf5');
      grad.addColorStop(0.45, '#10b981');
      grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - 28, h - 78);
      ctx.quadraticCurveTo(cx - 34, h - 145, cx + flicker * 0.6, h - 195 + flicker);
      ctx.quadraticCurveTo(cx + 34, h - 145, cx + 28, h - 78);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#065f46';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('炎色反応：青緑色（Cu2+ 陽性！）', cx, h - 12);
    } else {
      // Liquid inside beaker
      const solH = bkH * 0.66;
      ctx.fillStyle = effect ? effect.liquidColor : 'rgba(186, 230, 253, 0.45)';
      ctx.beginPath();
      ctx.roundRect(bkLeft + 4, bkTop + bkH - solH, bkW - 8, solH - 4, [0, 0, 12, 12]);
      ctx.fill();

      // Precipitate layer settling at bottom
      if (effect?.precipitateColor) {
        const pH = 26 * this.settleAnim;
        ctx.fillStyle = effect.precipitateColor;
        ctx.beginPath();
        ctx.roundRect(bkLeft + 6, bkTop + bkH - pH - 4, bkW - 12, pH, [4, 4, 10, 10]);
        ctx.fill();

        // Falling precipitate grains
        for (let i = 0; i < 12; i++) {
          const px = bkLeft + 18 + ((i * 23) % (bkW - 36));
          const py = bkTop + bkH - solH + 14 + (((this.time * 45 + i * 19) % Math.max(20, solH - 30)));
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Beaker outline
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bkLeft, bkTop);
      ctx.lineTo(bkLeft, bkTop + bkH - 12);
      ctx.quadraticCurveTo(bkLeft, bkTop + bkH, bkLeft + 12, bkTop + bkH);
      ctx.lineTo(bkLeft + bkW - 12, bkTop + bkH);
      ctx.quadraticCurveTo(bkLeft + bkW, bkTop + bkH, bkLeft + bkW, bkTop + bkH - 12);
      ctx.lineTo(bkLeft + bkW, bkTop);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(effect ? effect.reagentName : '未知金属イオン混合液（4種含有）', cx, bkTop - 12);
      ctx.fillStyle = '#475569';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText('※下の試薬ラックから試薬を選んで反応させよう', cx, bkTop + bkH + 20);
    }

    // Right: Observation Notebook
    const logX = w * 0.50;
    const logY = 20;
    const logW = w * 0.47;
    const logH = h - 40;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(logX, logY, logW, logH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('系統分離 観察ノート', logX + 16, logY + 26);

    const rows: Array<{ id: ReagentId; title: string; summary: string; color: string }> = [
      { id: 'hcl', title: '希HCl', summary: '白色沈殿 AgCl↓ → Ag+ 確定', color: '#475569' },
      { id: 'h2s', title: 'H2S(酸性)', summary: '黒色沈殿 CuS↓ → Cu2+ 確定', color: '#0f172a' },
      { id: 'nh3', title: '過剰NH3水', summary: '赤褐 Fe(OH)3↓ / 深青 Cu錯体 / 無色 Zn錯体', color: '#9a3412' },
      { id: 'naoh', title: '過剰NaOH水', summary: 'Zn(OH)2 再溶解（両性）→ Zn2+ 確定', color: '#0d9488' },
      { id: 'flame', title: '炎色反応', summary: '青緑炎(Cu2+) / Na+(黄)・Ba2+(黄緑)なし', color: '#059669' },
    ];

    let ry = logY + 52;
    for (const row of rows) {
      const done = this.testedReagents.has(row.id);
      ctx.fillStyle = done ? '#f0fdfa' : '#f8fafc';
      ctx.strokeStyle = done ? '#14b8a6' : '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(logX + 12, ry - 16, logW - 24, 34, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = done ? row.color : '#94a3b8';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(
        done ? `✓ [${row.title}] ${row.summary}` : `・ [${row.title}] 未実験`,
        logX + 20,
        ry + 5
      );
      ry += 42;
    }

    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      activeReagent: this.activeReagent,
      testedCount: this.testedReagents.size,
      selectedIons: Array.from(this.selectedIons),
      solved: this.solved,
    };
  }
}
