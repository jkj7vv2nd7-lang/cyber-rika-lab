import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type PolymerTarget = 'nylon66' | 'pet';

export class StageChem9Polymer implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private phase: 'polymer' | 'electro' = 'polymer';
  // Part A: Polymerization
  private polymerTarget: PolymerTarget = 'nylon66';
  private monomerPair: 'nylon_pair' | 'pet_pair' | 'ethylene' = 'ethylene';
  private rxnType: 'addition' | 'condensation' = 'addition';
  private doneNylon = false;
  private donePET = false;

  // Part B: Amino acid electrophoresis
  private pH = 2.0; // Target: 6.0 (Alanine isoelectric point)
  private solved = false;

  private time = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.phase = 'polymer';
    this.polymerTarget = 'nylon66';
    this.monomerPair = 'ethylene';
    this.rxnType = 'addition';
    this.doneNylon = false;
    this.donePET = false;
    this.pH = 2.0;
    this.solved = false;
    this.sparks = [];
    this.renderControls();
  }

  private runPolymerization(): void {
    if (this.polymerTarget === 'nylon66') {
      if (this.monomerPair === 'nylon_pair' && this.rxnType === 'condensation') {
        this.doneNylon = true;
        this.polymerTarget = 'pet';
        this.monomerPair = 'ethylene';
        this.rxnType = 'addition';
        audio.playTargetHit();
        this.cb.showToast(
          'ナイロン6,6 合成成功！（アミド結合 -CONH- ＋ H2O脱離）次は PET を合成しよう！',
          'success',
          2600
        );
        this.renderControls();
      } else {
        spawnSparks(this.sparks, this.lastW * 0.5, this.lastH * 0.5, 24);
        audio.playSpark();
        this.cb.showToast(
          'ナイロン6,6 は「ヘキサメチレンジアミン＋アジピン酸」の「縮合重合」で合成するぞ！',
          'fail',
          2600
        );
      }
    } else {
      if (this.monomerPair === 'pet_pair' && this.rxnType === 'condensation') {
        this.donePET = true;
        this.phase = 'electro';
        audio.playTargetHit();
        this.cb.showToast(
          'PET 合成成功！（エステル結合 -COO-）Part B：アミノ酸の電気泳動パズルへ！',
          'success',
          2600
        );
        this.renderControls();
      } else {
        spawnSparks(this.sparks, this.lastW * 0.5, this.lastH * 0.5, 24);
        audio.playSpark();
        this.cb.showToast(
          'PET は「テレフタル酸＋エチレングリコール」の「縮合重合」で合成するぞ！',
          'fail',
          2600
        );
      }
    }
  }

  private checkElectrophoresis(): void {
    if (this.solved) return;
    if (Math.abs(this.pH - 6.0) <= 0.3) {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast(
        '等電点 pH 6.0 一致！アラニンは双性イオンで停止、グルタミン酸は陽極(+)、リシンは陰極(−)へ！クイズへ！',
        'success',
        2600
      );
      this.cb.onSolve();
    } else {
      spawnSparks(this.sparks, this.lastW * 0.5, this.lastH * 0.55, 24);
      audio.playSpark();
      this.cb.showToast(
        `現在 pH ${this.pH.toFixed(1)}！アラニン(等電点 pI = 6.0)が原点で静止する pH に合わせよう！`,
        'fail',
        2600
      );
    }
  }

  private renderControls(): void {
    if (this.phase === 'polymer') {
      const targetName =
        this.polymerTarget === 'nylon66' ? 'ナイロン6,6（ポリアミド）' : 'PET（ポリエステル）';
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>単量体（モノマー）を選択</span>
            <span class="control-val" style="color:#0f766e; background:#f0fdfa;">目標: ${targetName}</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.monomerPair === 'nylon_pair' ? 'active' : ''}" data-mono="nylon_pair">ヘキサメチレンジアミン＋アジピン酸</button>
            <button class="btn-secondary ${this.monomerPair === 'pet_pair' ? 'active' : ''}" data-mono="pet_pair">テレフタル酸＋エチレングリコール</button>
            <button class="btn-secondary ${this.monomerPair === 'ethylene' ? 'active' : ''}" data-mono="ethylene">エチレン (CH2=CH2)</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>重合様式を選択</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary ${this.rxnType === 'condensation' ? 'active' : ''}" id="c9-rxn-cond">縮合重合（H2O脱離）</button>
            <button class="btn-secondary ${this.rxnType === 'addition' ? 'active' : ''}" id="c9-rxn-add">付加重合（二重結合開裂）</button>
          </div>
        </div>
        <button class="btn-fire" id="c9-run-poly" style="background:linear-gradient(180deg,#0d9488 0%,#0f766e 100%); border-color:#115e59;">
          <span>重合反応を実行</span>
          <small>Part A: ${this.polymerTarget === 'nylon66' ? '1/2 ナイロン6,6' : '2/2 PET'}</small>
        </button>
      `;

      this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-mono]').forEach((b) => {
        b.addEventListener('click', () => {
          this.monomerPair = b.dataset.mono as 'nylon_pair' | 'pet_pair' | 'ethylene';
          audio.playClick();
          this.renderControls();
        });
      });
      this.controlsHost.querySelector('#c9-rxn-cond')?.addEventListener('click', () => {
        this.rxnType = 'condensation';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c9-rxn-add')?.addEventListener('click', () => {
        this.rxnType = 'addition';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c9-run-poly')?.addEventListener('click', () => this.runPolymerization());
    } else {
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>緩衝液の pH スライダー（電気泳動）</span>
            <span class="control-val" id="c9-ph-val">pH ${this.pH.toFixed(1)}</span>
          </div>
          <input type="range" class="cyber-slider" id="c9-ph" min="1.0" max="12.0" step="0.2" value="${this.pH}" />
          <div class="slider-bounds"><span>pH 1.0 (強酸性)</span><span>pH 6.0 (Ala等電点)</span><span>pH 12.0 (強塩基性)</span></div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>各アミノ酸の等電点 (pI)</span>
          </div>
          <div style="font-size:12px; font-weight:700; color:#475569;">
            Glu(pI=3.2) / Ala(pI=6.0) / Lys(pI=9.7) — Alaを原点に静止させよ！
          </div>
        </div>
        <button class="btn-fire" id="c9-solve-electro" style="background:linear-gradient(180deg,#2563eb 0%,#1d4ed8 100%); border-color:#1e40af;">
          <span>泳動判定（SOLVE!）</span>
          <small>Part B: アミノ酸の等電点</small>
        </button>
      `;

      const slider = this.controlsHost.querySelector<HTMLInputElement>('#c9-ph')!;
      const phVal = this.controlsHost.querySelector('#c9-ph-val')!;
      slider.addEventListener('input', () => {
        this.pH = Number(slider.value);
        phVal.textContent = `pH ${this.pH.toFixed(1)}`;
        audio.playTick();
      });
      this.controlsHost.querySelector('#c9-solve-electro')?.addEventListener('click', () => this.checkElectrophoresis());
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
    if (this.phase === 'polymer') {
      this.renderPolymer(ctx, w, h);
    } else {
      this.renderElectrophoresis(ctx, w, h);
    }
    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  private renderPolymer(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    const label =
      this.polymerTarget === 'nylon66'
        ? 'Part A (1/2): ナイロン6,6 を合成せよ（アミド結合 -CONH-）'
        : 'Part A (2/2): PET（ポリエチレンテレフタレート）を合成せよ（エステル結合 -COO-）';
    ctx.fillText(label, 28, 36);

    // Draw animated polymer chain preview
    const cy = h * 0.54;
    const count = 4;
    const unitW = Math.min(130, (w - 100) / count);
    const startX = w / 2 - (count * unitW) / 2;

    const aLabel =
      this.monomerPair === 'nylon_pair'
        ? 'H2N-(CH2)6-NH2'
        : this.monomerPair === 'pet_pair'
        ? 'HOOC-C6H4-COOH'
        : 'CH2=CH2';
    const bLabel =
      this.monomerPair === 'nylon_pair'
        ? 'HOOC-(CH2)4-COOH'
        : this.monomerPair === 'pet_pair'
        ? 'HO-(CH2)2-OH'
        : 'CH2=CH2';

    for (let i = 0; i < count; i++) {
      const ux = startX + i * unitW + 6;
      const isA = i % 2 === 0;
      ctx.fillStyle = isA ? '#0d9488' : '#2563eb';
      ctx.beginPath();
      ctx.roundRect(ux, cy - 26, unitW - 18, 52, 12);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isA ? aLabel : bLabel, ux + (unitW - 18) / 2, cy + 4);

      if (i < count - 1) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ux + unitW - 18, cy);
        ctx.lineTo(ux + unitW + 6, cy);
        ctx.stroke();

        // Floating H2O droplet if condensation selected
        if (this.rxnType === 'condensation') {
          const dropY = cy - 42 - Math.abs(Math.sin(this.time * 2.5 + i)) * 18;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ux + unitW - 6, dropY, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 9px "Chakra Petch", sans-serif';
          ctx.fillText('H2O', ux + unitW - 6, dropY + 3);
        }
      }
    }

    ctx.fillStyle = '#334155';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `選択中: ${this.rxnType === 'condensation' ? '縮合重合（水分子 H2O が脱離して結合）' : '付加重合（二重結合が開いて連結）'}`,
      w / 2,
      h - 24
    );
  }

  private renderElectrophoresis(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Part B: アミノ酸の電気泳動 — pHを調整してアラニン(pI=6.0)を原点で静止させよ！', 28, 36);

    const stripL = 70;
    const stripR = w - 70;
    const stripW = stripR - stripL;
    const midX = (stripL + stripR) / 2;

    // Anode (+) on left, Cathode (-) on right
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(18, 72, 44, h - 104, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('陽極', 40, h / 2 - 4);
    ctx.fillText('(+)', 40, h / 2 + 16);

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(w - 62, 72, 44, h - 104, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('陰極', w - 40, h / 2 - 4);
    ctx.fillText('(−)', w - 40, h / 2 + 16);

    // Filter paper strip
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.fillRect(stripL, 72, stripW, h - 104);
    ctx.strokeRect(stripL, 72, stripW, h - 104);

    // Origin line
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(midX, 72);
    ctx.lineTo(midX, h - 32);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('原点（滴下位置）', midX, 68);

    const acids = [
      { name: 'グルタミン酸 (Glu)', pI: 3.2, color: '#ef4444', y: 118 },
      { name: 'アラニン (Ala)', pI: 6.0, color: '#0d9488', y: 178 },
      { name: 'リシン (Lys)', pI: 9.7, color: '#2563eb', y: 238 },
    ];

    for (const a of acids) {
      // pH < pI -> cation (+) -> moves RIGHT toward Cathode (-)
      // pH > pI -> anion (-) -> moves LEFT toward Anode (+)
      const diff = a.pI - this.pH; // positive => move right (+), negative => move left (-)
      const clamped = Math.max(-1, Math.min(1, diff / 4.5));
      const posX = midX + clamped * (stripW * 0.38);
      const chargeLabel =
        Math.abs(this.pH - a.pI) <= 0.35
          ? '双性イオン (±0) 停止！'
          : this.pH < a.pI
          ? '陽イオン (+) → 陰極へ'
          : '陰イオン (−) → 陽極へ';

      // Track line
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(stripL + 16, a.y);
      ctx.lineTo(stripR - 16, a.y);
      ctx.stroke();

      // Spot
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(posX, a.y, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillText(Math.abs(this.pH - a.pI) <= 0.35 ? '±' : this.pH < a.pI ? '+' : '−', posX, a.y + 4);

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(`${a.name} [pI=${a.pI}] : ${chargeLabel}`, posX, a.y - 20);
    }
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      phase: this.phase,
      polymerTarget: this.polymerTarget,
      doneNylon: this.doneNylon,
      donePET: this.donePET,
      pH: this.pH,
      solved: this.solved,
    };
  }
}
