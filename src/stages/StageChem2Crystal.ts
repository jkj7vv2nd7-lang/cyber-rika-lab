import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type LatticeTarget = 'bcc' | 'fcc';

interface Socket3D {
  id: string;
  kind: 'corner' | 'body' | 'face';
  x: number; // -1..1
  y: number; // -1..1
  z: number; // -1..1
  filled: boolean;
}

export class StageChem2Crystal implements PhysicsStage {
  private canvas!: HTMLCanvasElement;
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private target: LatticeTarget = 'bcc';
  private bccSolved = false;
  private fccSolved = false;
  private quizTriggered = false;

  private sockets: Socket3D[] = [];
  private yaw = 0.62;
  private pitch = 0.42;
  private time = 0;

  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  private boundClick = (e: PointerEvent) => this.onCanvasClick(e);

  public mount(canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.canvas = canvas;
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.target = 'bcc';
    this.bccSolved = false;
    this.fccSolved = false;
    this.quizTriggered = false;
    this.yaw = 0.62;
    this.pitch = 0.42;
    this.sparks = [];
    this.initSockets();

    canvas.addEventListener('pointerdown', this.boundClick);
    this.renderControls();
  }

  private initSockets(): void {
    const list: Socket3D[] = [];
    // 8 corners
    let idx = 0;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          list.push({ id: `c${idx++}`, kind: 'corner', x: sx, y: sy, z: sz, filled: true });
        }
      }
    }
    // 1 body center
    list.push({ id: 'b0', kind: 'body', x: 0, y: 0, z: 0, filled: false });
    // 6 face centers
    const faces: [number, number, number][] = [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1],
    ];
    faces.forEach(([fx, fy, fz], i) => {
      list.push({ id: `f${i}`, kind: 'face', x: fx, y: fy, z: fz, filled: false });
    });
    this.sockets = list;
  }

  private project(x: number, y: number, z: number, cx: number, cy: number, scale: number): { sx: number; sy: number; depth: number } {
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;

    return {
      sx: cx + x1 * scale,
      sy: cy - y2 * scale,
      depth: z2,
    };
  }

  private onCanvasClick(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cx = this.lastW * 0.34;
    const cy = this.lastH * 0.54;
    const scale = Math.min(this.lastW * 0.16, this.lastH * 0.27);

    let best: Socket3D | null = null;
    let bestDist = 24;
    for (const s of this.sockets) {
      const p = this.project(s.x, s.y, s.z, cx, cy, scale);
      const d = Math.hypot(p.sx - mx, p.sy - my);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (best) {
      best.filled = !best.filled;
      audio.playClick();
      this.renderControls();
    }
  }

  private getMetrics(): { corners: number; body: number; faces: number; zAtoms: number; coord: number; packing: number; matchText: string } {
    const corners = this.sockets.filter((s) => s.kind === 'corner' && s.filled).length;
    const body = this.sockets.filter((s) => s.kind === 'body' && s.filled).length;
    const faces = this.sockets.filter((s) => s.kind === 'face' && s.filled).length;
    const zAtoms = corners * 0.125 + body * 1 + faces * 0.5;

    let coord = 0;
    let packing = 0;
    let matchText = '未完成';
    if (corners === 8 && body === 1 && faces === 0) {
      coord = 8;
      packing = 68;
      matchText = '体心立方格子 (BCC)';
    } else if (corners === 8 && body === 0 && faces === 6) {
      coord = 12;
      packing = 74;
      matchText = '面心立方格子 (FCC)';
    } else if (corners === 8 && body === 0 && faces === 0) {
      coord = 6;
      packing = 52;
      matchText = '単純立方格子';
    }
    return { corners, body, faces, zAtoms, coord, packing, matchText };
  }

  private toggleGroup(kind: 'corner' | 'body' | 'face'): void {
    const group = this.sockets.filter((s) => s.kind === kind);
    const allOn = group.every((s) => s.filled);
    group.forEach((s) => (s.filled = !allOn));
    audio.playClick();
    this.renderControls();
  }

  private renderControls(): void {
    const m = this.getMetrics();
    const bccMark = this.bccSolved ? ' ✓' : '';
    const fccMark = this.fccSolved ? ' ✓' : '';

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>目標結晶格子（2種完成でmolクイズ）</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">${(this.bccSolved ? 1 : 0) + (this.fccSolved ? 1 : 0)} / 2</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${this.target === 'bcc' ? 'active' : ''}" id="c2-tab-bcc">① 体心立方格子(BCC)${bccMark}</button>
          <button class="btn-secondary ${this.target === 'fcc' ? 'active' : ''}" id="c2-tab-fcc">② 面心立方格子(FCC)${fccMark}</button>
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>原子スロット配置（格子クリックまたは一括切替）</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">原子数 Z = ${m.zAtoms.toFixed(2)}</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${m.corners === 8 ? 'active' : ''}" id="c2-tog-corner">頂点 (${m.corners}/8)</button>
          <button class="btn-secondary ${m.body === 1 ? 'active' : ''}" id="c2-tog-body">体心 (${m.body}/1)</button>
          <button class="btn-secondary ${m.faces === 6 ? 'active' : ''}" id="c2-tog-face">面心 (${m.faces}/6)</button>
        </div>
      </div>
      <button class="btn-fire" id="c2-verify" style="background:linear-gradient(180deg,#14b8a6 0%,#0d9488 100%); border-color:#0f766e;">
        <span>格子構造を判定</span>
        <small>${this.target === 'bcc' ? '配位数8・充填率68%' : '配位数12・充填率74%'}</small>
      </button>
    `;

    this.controlsHost.querySelector('#c2-tab-bcc')?.addEventListener('click', () => {
      this.target = 'bcc';
      audio.playClick();
      this.renderControls();
    });
    this.controlsHost.querySelector('#c2-tab-fcc')?.addEventListener('click', () => {
      this.target = 'fcc';
      audio.playClick();
      this.renderControls();
    });
    this.controlsHost.querySelector('#c2-tog-corner')?.addEventListener('click', () => this.toggleGroup('corner'));
    this.controlsHost.querySelector('#c2-tog-body')?.addEventListener('click', () => this.toggleGroup('body'));
    this.controlsHost.querySelector('#c2-tog-face')?.addEventListener('click', () => this.toggleGroup('face'));

    this.controlsHost.querySelector('#c2-verify')?.addEventListener('click', () => {
      const cur = this.getMetrics();
      if (this.target === 'bcc') {
        if (cur.corners === 8 && cur.body === 1 && cur.faces === 0) {
          this.bccSolved = true;
          audio.playTargetHit();
          this.checkBothSolved('体心立方格子(BCC) 完成！Z=2, 配位数8, 充填率68%');
        } else {
          spawnSparks(this.sparks, this.lastW * 0.34, this.lastH * 0.54, 24);
          audio.playSpark();
          this.cb.showToast('体心立方格子(BCC)は「頂点8個＋体心1個（面心0個）」です！', 'fail', 2400);
        }
      } else {
        if (cur.corners === 8 && cur.body === 0 && cur.faces === 6) {
          this.fccSolved = true;
          audio.playTargetHit();
          this.checkBothSolved('面心立方格子(FCC) 完成！Z=4, 配位数12, 充填率74%');
        } else {
          spawnSparks(this.sparks, this.lastW * 0.34, this.lastH * 0.54, 24);
          audio.playSpark();
          this.cb.showToast('面心立方格子(FCC)は「頂点8個＋面心6個（体心0個）」です！', 'fail', 2400);
        }
      }
    });
  }

  private checkBothSolved(msg: string): void {
    if (this.bccSolved && this.fccSolved && !this.quizTriggered) {
      this.quizTriggered = true;
      this.cb.showToast('BCC＆FCC 結晶格子マスター！アボガドロ定数・molクイズへ！', 'success', 2300);
      this.cb.onSolve();
    } else if (!this.fccSolved) {
      this.cb.showToast(`${msg} 次は「② 面心立方格子(FCC)」を組もう！`, 'info', 2500);
      this.target = 'fcc';
      this.initSockets();
      this.renderControls();
    } else if (!this.bccSolved) {
      this.cb.showToast(`${msg} 次は「① 体心立方格子(BCC)」を組もう！`, 'info', 2500);
      this.target = 'bcc';
      this.initSockets();
      this.renderControls();
    }
  }

  public update(dt: number): void {
    this.time += dt;
    this.yaw = 0.62 + Math.sin(this.time * 0.55) * 0.24;
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    const cx = w * 0.34;
    const cy = h * 0.54;
    const scale = Math.min(w * 0.16, h * 0.27);

    // 8 cube vertices for wireframe edges
    const verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ].map(([x, y, z]) => this.project(x, y, z, cx, cy, scale));

    const edges: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    ctx.save();
    // Wireframe cube
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2.2;
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(verts[a].sx, verts[a].sy);
      ctx.lineTo(verts[b].sx, verts[b].sy);
      ctx.stroke();
    }

    // Painter's algorithm: sort sockets back-to-front by depth
    const projected = this.sockets
      .map((s) => ({ s, p: this.project(s.x, s.y, s.z, cx, cy, scale) }))
      .sort((a, b) => a.p.depth - b.p.depth);

    for (const { s, p } of projected) {
      const r = s.filled ? (s.kind === 'body' ? 20 : s.kind === 'face' ? 16 : 14) : 10;
      if (s.filled) {
        const baseCol = s.kind === 'body' ? '#f59e0b' : s.kind === 'face' ? '#0d9488' : '#2563eb';
        const lightCol = s.kind === 'body' ? '#fef08a' : s.kind === 'face' ? '#99f6e4' : '#bfdbfe';
        const grad = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.3, 2, p.sx, p.sy, r);
        grad.addColorStop(0, lightCol);
        grad.addColorStop(1, baseCol);
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.strokeStyle = '#94a3b8';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Right-side Crystal Data Panel
    const m = this.getMetrics();
    const panX = w * 0.60;
    const panY = 26;
    const panW = w * 0.36;
    const panH = h - 52;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(panX, panY, panW, panH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('結晶格子アナライザー', panX + 16, panY + 30);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(
      `現在のミッション: ${this.target === 'bcc' ? '体心立方格子 (BCC)' : '面心立方格子 (FCC)'}`,
      panX + 16,
      panY + 58
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(`認識構造: ${m.matchText}`, panX + 16, panY + 86);
    ctx.fillText(`単位格子中の原子数 Z = ${m.zAtoms.toFixed(2)} 個`, panX + 16, panY + 112);
    ctx.fillText(`配位数: ${m.coord > 0 ? m.coord : '---'}`, panX + 16, panY + 138);
    ctx.fillText(`充填率: ${m.packing > 0 ? `${m.packing}%` : '---'}`, panX + 16, panY + 164);

    // Packing efficiency bar
    const bW = panW - 32;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(panX + 16, panY + 176, bW, 14, 6);
    ctx.fill();
    ctx.fillStyle = m.packing >= 68 ? '#14b8a6' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(panX + 16, panY + 176, (m.packing / 100) * bW, 14, 6);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('頂点: 1/8個 × 8  |  体心: 1個  |  面心: 1/2個 × 6', panX + 16, panY + panH - 18);

    // Top-left legend
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('3D単位格子パズル（各スロットをタップして原子を配置）', 18, 28);
    ctx.restore();

    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.canvas.removeEventListener('pointerdown', this.boundClick);
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    const m = this.getMetrics();
    return {
      target: this.target,
      bccSolved: this.bccSolved,
      fccSolved: this.fccSolved,
      zAtoms: m.zAtoms,
      coord: m.coord,
      packing: m.packing,
    };
  }
}
