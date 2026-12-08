import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  isDarkThemeActive,
  updateAndDrawSparks,
} from './StageBase';

type BaseSkeleton = 'benzene' | 'chain_ch3';
type FuncGroup = '-CH3' | '-OH' | '-CHO' | '-COOH' | '-NH2' | '-COOCH3';
type ReactionTest = 'ester' | 'silver' | 'iodoform' | 'fecl3';
type Chem7SubMode = 'craft' | 'isomer';

const FUNC_GROUPS: FuncGroup[] = ['-CH3', '-OH', '-CHO', '-COOH', '-NH2', '-COOCH3'];

interface Atom3D {
  x: number;
  y: number;
  z: number;
  label: string;
  color: string;
  r: number;
}

interface IsomerPuzzle {
  id: string;
  title: string;
  subtitle: string;
  kind: 'chiral' | 'cistrans';
  atomsA: Atom3D[];
  atomsB: Atom3D[];
  bonds: [number, number, boolean?][]; // [i, j, isDouble]
  canOverlap: boolean;
  explanation: string;
}

const ISOMER_PUZZLES: IsomerPuzzle[] = [
  {
    id: 'iso_lactic',
    title: '乳酸の鏡像異性体（不斉炭素原子 C*）',
    subtitle: '右の分子Bを3D回転させて、左の分子Aと完全に重ね合わせられるか検証せよ！',
    kind: 'chiral',
    atomsA: [
      { x: 0, y: 0, z: 0, label: 'C*', color: '#334155', r: 16 },
      { x: 0, y: -1.15, z: 0, label: 'COOH', color: '#ef4444', r: 17 },
      { x: -1.0, y: 0.45, z: 0.6, label: 'OH', color: '#2563eb', r: 15 },
      { x: 1.0, y: 0.45, z: 0.6, label: 'CH3', color: '#16a34a', r: 16 },
      { x: 0, y: 0.45, z: -1.05, label: 'H', color: '#94a3b8', r: 12 },
    ],
    // Mirror image across YZ plane (x -> -x)
    atomsB: [
      { x: 0, y: 0, z: 0, label: 'C*', color: '#334155', r: 16 },
      { x: 0, y: -1.15, z: 0, label: 'COOH', color: '#ef4444', r: 17 },
      { x: 1.0, y: 0.45, z: 0.6, label: 'OH', color: '#2563eb', r: 15 },
      { x: -1.0, y: 0.45, z: 0.6, label: 'CH3', color: '#16a34a', r: 16 },
      { x: 0, y: 0.45, z: -1.05, label: 'H', color: '#94a3b8', r: 12 },
    ],
    bonds: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
    canOverlap: false,
    explanation: '4つの異なる原子団が結合した不斉炭素原子をもつため、鏡像（L体とD体）はどう回転しても重ならない光学異性体です！',
  },
  {
    id: 'iso_butene',
    title: '2-ブテンのシス・トランス異性体（C=C 二重結合）',
    subtitle: '左はシス形、右はトランス形。3D回転で重ね合わせられるか確認しよう！',
    kind: 'cistrans',
    atomsA: [
      { x: -0.55, y: 0, z: 0, label: 'C', color: '#334155', r: 15 },
      { x: 0.55, y: 0, z: 0, label: 'C', color: '#334155', r: 15 },
      { x: -1.15, y: -0.78, z: 0.1, label: 'CH3', color: '#16a34a', r: 16 },
      { x: 1.15, y: -0.78, z: 0.1, label: 'CH3', color: '#16a34a', r: 16 },
      { x: -1.15, y: 0.78, z: -0.1, label: 'H', color: '#94a3b8', r: 12 },
      { x: 1.15, y: 0.78, z: -0.1, label: 'H', color: '#94a3b8', r: 12 },
    ],
    atomsB: [
      { x: -0.55, y: 0, z: 0, label: 'C', color: '#334155', r: 15 },
      { x: 0.55, y: 0, z: 0, label: 'C', color: '#334155', r: 15 },
      { x: -1.15, y: -0.78, z: 0.1, label: 'CH3', color: '#16a34a', r: 16 },
      { x: 1.15, y: 0.78, z: -0.1, label: 'CH3', color: '#16a34a', r: 16 },
      { x: -1.15, y: 0.78, z: -0.1, label: 'H', color: '#94a3b8', r: 12 },
      { x: 1.15, y: -0.78, z: 0.1, label: 'H', color: '#94a3b8', r: 12 },
    ],
    bonds: [
      [0, 1, true],
      [0, 2],
      [1, 3],
      [0, 4],
      [1, 5],
    ],
    canOverlap: false,
    explanation: 'C=C 二重結合は自由に回転できないため、同じ側(cis)と反対側(trans)は決して重ならない立体異性体（幾何異性体）です！',
  },
  {
    id: 'iso_same',
    title: '同一分子の回転判定（アラニン模型）',
    subtitle: '右の分子Bは左の分子Aを回転させただけの「同一分子」か、それとも「鏡像異性体」か？',
    kind: 'chiral',
    atomsA: [
      { x: 0, y: 0, z: 0, label: 'C*', color: '#334155', r: 16 },
      { x: 0, y: -1.15, z: 0, label: 'COOH', color: '#ef4444', r: 17 },
      { x: -1.0, y: 0.45, z: 0.6, label: 'NH2', color: '#7c3aed', r: 16 },
      { x: 1.0, y: 0.45, z: 0.6, label: 'CH3', color: '#16a34a', r: 16 },
      { x: 0, y: 0.45, z: -1.05, label: 'H', color: '#94a3b8', r: 12 },
    ],
    // Same molecule rotated 120 deg around Y axis!
    atomsB: [
      { x: 0, y: 0, z: 0, label: 'C*', color: '#334155', r: 16 },
      { x: 0, y: -1.15, z: 0, label: 'COOH', color: '#ef4444', r: 17 },
      { x: 1.0, y: 0.45, z: 0.6, label: 'NH2', color: '#7c3aed', r: 16 },
      { x: 0, y: 0.45, z: -1.05, label: 'CH3', color: '#16a34a', r: 16 },
      { x: -1.0, y: 0.45, z: 0.6, label: 'H', color: '#94a3b8', r: 12 },
    ],
    bonds: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
    canOverlap: true,
    explanation: 'Y軸まわりに約120°回転するとすべての置換基が一致する「同一分子」です！3D回転で立体配置を見抜くのが有機化学の極意！',
  },
];

export class StageChem7OrganicCraft implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;
  private canvasEl: HTMLCanvasElement | null = null;

  private subMode: Chem7SubMode = 'craft';
  private skeleton: BaseSkeleton = 'benzene';
  private group: FuncGroup = '-CH3';
  private lastTest: ReactionTest | null = null;
  private lastTestResult = '';
  private lastTestPositive = false;

  private donePhenol = false;
  private doneAcetaldehyde = false;
  private solved = false;

  // Step 40: 3D Isomer Puzzle state
  private isoIdx = 0;
  private isoSolvedCount = 0;
  private rotY = 0.45;
  private rotX = 0.2;
  private dragging = false;
  private lastPtrX = 0;
  private lastPtrY = 0;

  private time = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  private onPointerDown = (e: PointerEvent) => {
    if (this.subMode !== 'isomer') return;
    this.dragging = true;
    this.lastPtrX = e.clientX;
    this.lastPtrY = e.clientY;
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.subMode !== 'isomer') return;
    const dx = e.clientX - this.lastPtrX;
    const dy = e.clientY - this.lastPtrY;
    this.lastPtrX = e.clientX;
    this.lastPtrY = e.clientY;
    this.rotY += dx * 0.014;
    this.rotX = Math.max(-1.2, Math.min(1.2, this.rotX + dy * 0.012));
  };
  private onPointerUp = () => {
    this.dragging = false;
  };

  public mount(canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.canvasEl = canvas;
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.subMode = 'craft';
    this.skeleton = 'benzene';
    this.group = '-CH3';
    this.lastTest = null;
    this.lastTestResult = '骨格と官能基を組み合わせて定性反応を実行しよう！';
    this.lastTestPositive = false;
    this.donePhenol = false;
    this.doneAcetaldehyde = false;
    this.solved = false;
    this.isoIdx = 0;
    this.isoSolvedCount = 0;
    this.rotY = 0.45;
    this.rotX = 0.2;
    this.sparks = [];

    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.renderControls();
  }

  private getMoleculeName(): string {
    if (this.skeleton === 'benzene') {
      switch (this.group) {
        case '-CH3': return 'トルエン (C6H5-CH3)';
        case '-OH': return 'フェノール (C6H5-OH)';
        case '-CHO': return 'ベンズアルデヒド (C6H5-CHO)';
        case '-COOH': return '安息香酸 (C6H5-COOH)';
        case '-NH2': return 'アニリン (C6H5-NH2)';
        case '-COOCH3': return '安息香酸メチル (C6H5-COOCH3)';
      }
    } else {
      switch (this.group) {
        case '-CH3': return 'エタン (CH3-CH3)';
        case '-OH': return 'メタノール (CH3-OH)';
        case '-CHO': return 'アセトアルデヒド (CH3-CHO)';
        case '-COOH': return '酢酸 (CH3-COOH)';
        case '-NH2': return 'メチルアミン (CH3-NH2)';
        case '-COOCH3': return '酢酸メチル (CH3-COOCH3)';
      }
    }
  }

  private runReaction(test: ReactionTest): void {
    if (this.solved) return;
    this.lastTest = test;
    let positive = false;
    let msg = '';

    if (test === 'fecl3') {
      if (this.skeleton === 'benzene' && this.group === '-OH') {
        positive = true;
        msg = 'FeCl3呈色 陽性！赤紫色に呈色（フェノール性ヒドロキシ基を確認！）';
        if (!this.donePhenol) {
          this.donePhenol = true;
          audio.playTargetHit();
        }
      } else {
        msg = 'FeCl3呈色 陰性（変化なし）。ベンゼン環に直接 -OH が結合したフェノール類のみ呈色！';
      }
    } else if (test === 'silver') {
      if (this.group === '-CHO') {
        positive = true;
        msg = '銀鏡反応 陽性！試験管内壁に美しい銀鏡(Ag)が析出（-CHOの還元性）！';
        if (this.skeleton === 'chain_ch3' && !this.doneAcetaldehyde) {
          this.doneAcetaldehyde = true;
          audio.playTargetHit();
        }
      } else {
        msg = '銀鏡反応 陰性。還元性をもつホルミル基 (-CHO) が必要！';
      }
    } else if (test === 'iodoform') {
      if (this.skeleton === 'chain_ch3' && this.group === '-CHO') {
        positive = true;
        msg = 'ヨードホルム反応 陽性！黄色沈殿 CHI3↓ が発生（CH3-CO- 構造）！';
        if (!this.doneAcetaldehyde) {
          this.doneAcetaldehyde = true;
          audio.playTargetHit();
        }
      } else {
        msg = 'ヨードホルム反応 陰性。CH3-CO- または CH3-CH(OH)- 構造（例: アセトアルデヒド）が必要！';
      }
    } else if (test === 'ester') {
      if (this.group === '-COOH' || this.group === '-OH') {
        positive = true;
        msg = 'エステル化反応 陽性！果実のような芳香をもつエステル(-COO-)が生成！';
      } else {
        msg = 'エステル化 陰性。カルボン酸(-COOH)やアルコール/フェノール(-OH)が必要！';
      }
    }

    this.lastTestPositive = positive;
    this.lastTestResult = msg;

    if (positive) {
      audio.playBubble();
      this.cb.showToast(msg, 'success', 2600);
    } else {
      audio.playDrop();
      this.cb.showToast(msg, 'info', 2400);
    }

    if (this.donePhenol && this.doneAcetaldehyde && !this.solved) {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast('有機化合物クラフト＆定性反応 2ミッション完全制覇！クイズへ！', 'success', 2600);
      this.cb.onSolve();
    }

    this.renderControls();
  }

  private renderControls(): void {
    if (this.subMode === 'isomer') {
      const pz = ISOMER_PUZZLES[this.isoIdx];
      this.controlsHost.innerHTML = `
        <div class="control-box">
          <div class="control-label-row">
            <span>🧬 3D立体異性体ビューワー（ドラッグ回転可）</span>
            <span class="control-val">${this.isoIdx + 1}/${ISOMER_PUZZLES.length}（正解 ${this.isoSolvedCount}）</span>
          </div>
          <div class="btn-row">
            <button class="btn-secondary" id="c7-tab-craft" style="font-size:11px; padding:5px 8px;">① 合成クラフト</button>
            <button class="btn-secondary active" id="c7-tab-iso" style="font-size:11px; padding:5px 8px;">② 3D立体異性体</button>
            <button class="btn-secondary" id="c7-rot-l" style="font-size:11px; padding:5px 8px;">◀ Y回転</button>
            <button class="btn-secondary" id="c7-rot-r" style="font-size:11px; padding:5px 8px;">Y回転 ▶</button>
            <button class="btn-secondary" id="c7-rot-x" style="font-size:11px; padding:5px 8px;">↕ X傾き</button>
          </div>
        </div>
        <div class="control-box">
          <div class="control-label-row">
            <span>分子Aと分子Bは回転して重なり合うか？</span>
            <span class="control-val">${pz.kind === 'chiral' ? '鏡像・不斉C' : 'シス/トランス'}</span>
          </div>
          <div class="btn-row">
            <button class="btn-primary" id="c7-ans-same" style="background:#0d9488; font-size:12px;">○ 重なり合う（同一分子）</button>
            <button class="btn-primary" id="c7-ans-diff" style="background:#7c3aed; font-size:12px;">✕ 重ならない（立体異性体）</button>
          </div>
        </div>
        <button class="btn-fire" id="c7-iso-next" style="background:linear-gradient(180deg,#7c3aed 0%,#6d28d9 100%); border-color:#5b21b6;">
          <span>次の3D分子へ</span>
          <small>全3問でボーナス</small>
        </button>
      `;

      this.controlsHost.querySelector('#c7-tab-craft')?.addEventListener('click', () => {
        this.subMode = 'craft';
        audio.playClick();
        this.renderControls();
      });
      this.controlsHost.querySelector('#c7-rot-l')?.addEventListener('click', () => {
        this.rotY -= 0.55;
        audio.playTick();
      });
      this.controlsHost.querySelector('#c7-rot-r')?.addEventListener('click', () => {
        this.rotY += 0.55;
        audio.playTick();
      });
      this.controlsHost.querySelector('#c7-rot-x')?.addEventListener('click', () => {
        this.rotX = this.rotX > 0.4 ? -0.4 : this.rotX + 0.4;
        audio.playTick();
      });

      const judge = (playerSaysOverlap: boolean) => {
        if (playerSaysOverlap === pz.canOverlap) {
          this.isoSolvedCount = Math.min(ISOMER_PUZZLES.length, this.isoSolvedCount + 1);
          audio.playTargetHit();
          this.cb.showToast(`🎯 正解！${pz.explanation}`, 'success', 3200);
          if (this.isoSolvedCount >= ISOMER_PUZZLES.length) {
            this.cb.onBonus?.('isomer', '3D分子＆立体異性体パズルを完全制覇！');
          }
          this.isoIdx = (this.isoIdx + 1) % ISOMER_PUZZLES.length;
          this.rotY = 0.45;
          this.rotX = 0.2;
          this.renderControls();
        } else {
          audio.playQuizWrong();
          this.cb.showToast(`❌ 不正解！${pz.explanation}`, 'fail', 3000);
        }
      };

      this.controlsHost.querySelector('#c7-ans-same')?.addEventListener('click', () => judge(true));
      this.controlsHost.querySelector('#c7-ans-diff')?.addEventListener('click', () => judge(false));
      this.controlsHost.querySelector('#c7-iso-next')?.addEventListener('click', () => {
        this.isoIdx = (this.isoIdx + 1) % ISOMER_PUZZLES.length;
        this.rotY = 0.45;
        this.rotX = 0.2;
        audio.playClick();
        this.renderControls();
      });
      return;
    }

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>骨格 ＆ 官能基パレット</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">${this.getMoleculeName()}</span>
        </div>
        <div class="btn-row" style="margin-bottom:4px;">
          <button class="btn-secondary ${this.skeleton === 'benzene' ? 'active' : ''}" id="c7-sk-benz" style="font-size:11px; padding:4px 8px;">ベンゼン環</button>
          <button class="btn-secondary ${this.skeleton === 'chain_ch3' ? 'active' : ''}" id="c7-sk-ch3" style="font-size:11px; padding:4px 8px;">炭素鎖 (CH3-)</button>
          <button class="btn-secondary" id="c7-tab-iso" style="font-size:11px; padding:4px 8px; border-color:#7c3aed; color:#6d28d9;">🧬 3D立体異性体へ</button>
        </div>
        <div class="btn-row">
          ${FUNC_GROUPS.map(
            (g) =>
              `<button class="btn-secondary ${this.group === g ? 'active' : ''}" data-grp="${g}" style="font-size:11px; padding:4px 7px;">${g}</button>`
          ).join('')}
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>定性・合成反応テストを実行</span>
          <span class="control-val">達成 ${(this.donePhenol ? 1 : 0) + (this.doneAcetaldehyde ? 1 : 0)}/2</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary" data-test="fecl3" style="font-size:11px; padding:5px 8px;">FeCl3呈色</button>
          <button class="btn-secondary" data-test="silver" style="font-size:11px; padding:5px 8px;">銀鏡反応</button>
          <button class="btn-secondary" data-test="iodoform" style="font-size:11px; padding:5px 8px;">ヨードホルム</button>
          <button class="btn-secondary" data-test="ester" style="font-size:11px; padding:5px 8px;">エステル化</button>
        </div>
      </div>
      <button class="btn-fire" id="c7-hint" style="background:linear-gradient(180deg,#0d9488 0%,#0f766e 100%); border-color:#115e59;">
        <span>任務ガイド</span>
        <small>①フェノール ②アセトアルデヒド</small>
      </button>
    `;

    this.controlsHost.querySelector('#c7-tab-iso')?.addEventListener('click', () => {
      this.subMode = 'isomer';
      audio.playClick();
      this.renderControls();
    });
    this.controlsHost.querySelector('#c7-sk-benz')?.addEventListener('click', () => {
      this.skeleton = 'benzene';
      audio.playClick();
      this.renderControls();
    });
    this.controlsHost.querySelector('#c7-sk-ch3')?.addEventListener('click', () => {
      this.skeleton = 'chain_ch3';
      audio.playClick();
      this.renderControls();
    });
    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-grp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.group = btn.dataset.grp as FuncGroup;
        audio.playClick();
        this.renderControls();
      });
    });
    this.controlsHost.querySelectorAll<HTMLButtonElement>('[data-test]').forEach((btn) => {
      btn.addEventListener('click', () => this.runReaction(btn.dataset.test as ReactionTest));
    });
    this.controlsHost.querySelector('#c7-hint')?.addEventListener('click', () => {
      audio.playClick();
      this.cb.showToast(
        '①ベンゼン環+-OH で FeCl3呈色、②炭素鎖(CH3-)+-CHO で 銀鏡またはヨードホルム反応を成功させよう！',
        'info',
        3200
      );
    });
  }

  public update(dt: number): void {
    this.time += dt;
  }

  private render3DMolecule(
    ctx: CanvasRenderingContext2D,
    atoms: Atom3D[],
    bonds: [number, number, boolean?][],
    cx: number,
    cy: number,
    scale: number,
    ry: number,
    rx: number
  ): void {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);

    const projected = atoms.map((a, idx) => {
      const x1 = a.x * cosY - a.z * sinY;
      const z1 = a.x * sinY + a.z * cosY;
      const y2 = a.y * cosX - z1 * sinX;
      const z2 = a.y * sinX + z1 * cosX;
      const persp = 4.2 / (4.2 - z2);
      return {
        idx,
        sx: cx + x1 * scale * persp,
        sy: cy + y2 * scale * persp,
        z: z2,
        r: a.r * persp,
        label: a.label,
        color: a.color,
      };
    });

    // Draw bonds first
    ctx.save();
    for (const [i, j, isDouble] of bonds) {
      const a = projected[i];
      const b = projected[j];
      ctx.strokeStyle = isDarkThemeActive() ? '#94a3b8' : '#475569';
      ctx.lineWidth = isDouble ? 3 : 4.5;
      if (isDouble) {
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy - 4);
        ctx.lineTo(b.sx, b.sy - 4);
        ctx.moveTo(a.sx, a.sy + 4);
        ctx.lineTo(b.sx, b.sy + 4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    // Painter's algorithm sort back-to-front
    projected.sort((a, b) => a.z - b.z);
    for (const p of projected) {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gloss highlight
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.arc(p.sx - p.r * 0.28, p.sy - p.r * 0.28, p.r * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.sx, p.sy + 3.5);
    }
    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    if (this.subMode === 'isomer') {
      const pz = ISOMER_PUZZLES[this.isoIdx];
      const dark = isDarkThemeActive();
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(14, 10, w - 28, 42, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`🧬 3D立体異性体パズル：${pz.title}`, 26, 29);
      ctx.fillStyle = '#a5f3fc';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(pz.subtitle, 26, 45);

      const scale = Math.min(w * 0.12, h * 0.26, 68);
      const cy = h * 0.57;

      // Mirror / divider line
      ctx.strokeStyle = 'rgba(124, 58, 237, 0.4)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2, 62);
      ctx.lineTo(w / 2, h - 22);
      ctx.stroke();
      ctx.setLineDash([]);

      // Left: Reference Molecule A (slow gentle sway)
      this.render3DMolecule(ctx, pz.atomsA, pz.bonds, w * 0.26, cy, scale, Math.sin(this.time * 0.7) * 0.18, 0.18);
      // Right: Interactive Molecule B (user-rotatable)
      this.render3DMolecule(ctx, pz.atomsB, pz.bonds, w * 0.74, cy, scale, this.rotY, this.rotX);

      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('基準分子 A（固定）', w * 0.26, h - 14);
      ctx.fillStyle = '#7c3aed';
      ctx.fillText('検証分子 B（ドラッグまたはボタンで3D回転）', w * 0.74, h - 14);
      ctx.restore();
      return;
    }

    ctx.save();
    // Top Mission Checklist
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    const m1 = this.donePhenol ? '✓ ①フェノール + FeCl3呈色' : '□ ①フェノールを合成し FeCl3呈色';
    const m2 = this.doneAcetaldehyde ? '✓ ②アセトアルデヒド + 銀鏡/ヨードホルム' : '□ ②アセトアルデヒドを合成し 銀鏡/ヨードホルム';
    ctx.fillText(`${m1}    |    ${m2}`, 28, 36);

    const cx = w * 0.34;
    const cy = h * 0.56;
    const dark = isDarkThemeActive();

    if (this.skeleton === 'benzene') {
      const r = 54;
      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx - 40 + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx - 40, cy, r * 0.58, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 40 + r * Math.cos(-Math.PI / 6), cy + r * Math.sin(-Math.PI / 6));
      ctx.lineTo(cx + 46, cy - 27);
      ctx.stroke();

      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.roundRect(cx + 44, cy - 48, 96, 42, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.group, cx + 92, cy - 21);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(cx - 105, cy - 24, 92, 48, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CH3', cx - 59, cy + 6);

      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy);
      ctx.lineTo(cx + 35, cy);
      ctx.stroke();

      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(cx + 35, cy - 24, 102, 48, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(this.group, cx + 86, cy + 6);
    }

    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    ctx.font = '700 15px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.getMoleculeName(), cx, h - 22);

    const tx = w * 0.74;
    const ty = 72;
    const tw = w * 0.22;
    const th = h - 98;

    ctx.fillStyle = dark ? '#1e293b' : '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx - tw / 2, ty, tw, th, 14);
    ctx.fill();
    ctx.stroke();

    const tubeW = 46;
    const tubeH = Math.min(130, th - 64);
    const tubeX = tx - tubeW / 2;
    const tubeY = ty + 24;

    let tubeFill = 'rgba(224, 242, 254, 0.55)';
    if (this.lastTestPositive) {
      if (this.lastTest === 'fecl3') tubeFill = 'rgba(126, 34, 206, 0.78)';
      else if (this.lastTest === 'silver') tubeFill = 'rgba(203, 213, 225, 0.92)';
      else if (this.lastTest === 'iodoform') tubeFill = 'rgba(250, 204, 21, 0.85)';
      else if (this.lastTest === 'ester') tubeFill = 'rgba(251, 146, 60, 0.55)';
    }

    ctx.fillStyle = tubeFill;
    ctx.beginPath();
    ctx.roundRect(tubeX + 3, tubeY + tubeH * 0.35, tubeW - 6, tubeH * 0.65 - 3, [0, 0, 20, 20]);
    ctx.fill();

    ctx.strokeStyle = this.lastTest === 'silver' && this.lastTestPositive ? '#94a3b8' : dark ? '#94a3b8' : '#1e293b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(tubeX, tubeY, tubeW, tubeH, [4, 4, 22, 22]);
    ctx.stroke();

    ctx.fillStyle = this.lastTestPositive ? '#15803d' : dark ? '#cbd5e1' : '#475569';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      this.lastTestPositive ? '陽性反応 (+)' : this.lastTest ? '陰性 (−)' : '反応試験管',
      tx,
      tubeY + tubeH + 22
    );

    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
    this.canvasEl?.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
  }

  public getDebugState(): Record<string, unknown> {
    return {
      subMode: this.subMode,
      skeleton: this.skeleton,
      group: this.group,
      molecule: this.getMoleculeName(),
      donePhenol: this.donePhenol,
      doneAcetaldehyde: this.doneAcetaldehyde,
      isoSolvedCount: this.isoSolvedCount,
      solved: this.solved,
    };
  }
}
