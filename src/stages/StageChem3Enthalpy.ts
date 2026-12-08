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

interface ReactionBlock {
  id: string;
  label: string;
  equationForward: string;
  equationReverse: string;
  deltaH: number; // kJ/mol for forward reaction (negative = exothermic)
  state: 'off' | 'forward' | 'reverse';
}

export class StageChem3Enthalpy implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  private blocks: ReactionBlock[] = [];
  private solved = false;
  private time = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.resetStage();
    this.renderControls();
  }

  private resetStage(): void {
    this.solved = false;
    this.sparks = [];
    this.blocks = [
      {
        id: 'b1',
        label: '① 黒鉛の完全燃焼',
        equationForward: 'C(黒鉛) + O2(気) → CO2(気)',
        equationReverse: 'CO2(気) → C(黒鉛) + O2(気)',
        deltaH: -394,
        state: 'off',
      },
      {
        id: 'b2',
        label: '② COの完全燃焼',
        equationForward: 'CO(気) + 1/2 O2(気) → CO2(気)',
        equationReverse: 'CO2(気) → CO(気) + 1/2 O2(気)',
        deltaH: -283,
        state: 'off',
      },
    ];
  }

  private getNetDeltaH(): number {
    let sum = 0;
    for (const b of this.blocks) {
      if (b.state === 'forward') sum += b.deltaH;
      else if (b.state === 'reverse') sum -= b.deltaH;
    }
    return sum;
  }

  private isTargetFormed(): boolean {
    const b1 = this.blocks[0];
    const b2 = this.blocks[1];
    // Target: C(黒鉛) + 1/2 O2(気) → CO(気), ΔH = -111 kJ/mol
    // Requires b1 forward (-394) + b2 reverse (+283) = -111 kJ/mol
    return b1.state === 'forward' && b2.state === 'reverse';
  }

  private cycleBlock(id: string, nextState: 'off' | 'forward' | 'reverse'): void {
    if (this.solved) return;
    const blk = this.blocks.find((b) => b.id === id);
    if (!blk) return;
    blk.state = nextState;
    audio.playClick();
    this.renderControls();
  }

  private checkHess(): void {
    if (this.solved) return;
    if (this.isTargetFormed()) {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast(
        'ヘスの法則 成立！ ΔH = (-394) + (+283) = -111 kJ/mol（発熱反応）！',
        'success',
        2600
      );
      this.cb.onSolve();
    } else {
      spawnSparks(this.sparks, this.lastW * 0.55, this.lastH * 0.5, 28);
      audio.playSpark();
      const b1 = this.blocks[0];
      const b2 = this.blocks[1];
      let hint = '①を正反応（下向き -394）、②を逆反応（上向き +283）にして CO2 を消去しよう！';
      if (b1.state === 'forward' && b2.state === 'forward') {
        hint = '②も正反応だと CO2 が消去できません！②を「逆反応（+283 kJ/mol）」に反転しよう！';
      } else if (b1.state === 'off' || b2.state === 'off') {
        hint = '①と②の両方のエネルギー矢印ブロックを配置して経路をつなげよう！';
      }
      this.cb.showToast(hint, 'fail', 2800);
    }
  }

  private renderControls(): void {
    const b1 = this.blocks[0];
    const b2 = this.blocks[1];
    const net = this.getNetDeltaH();
    const signStr = net > 0 ? `+${net}` : `${net}`;

    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>① C(黒鉛)+O2 → CO2</span>
          <span class="control-val" style="color:#dc2626; background:#fef2f2;">ΔH1 = -394 kJ/mol</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${b1.state === 'forward' ? 'active' : ''}" id="c3-b1-fwd">正反応 (↓ -394)</button>
          <button class="btn-secondary ${b1.state === 'reverse' ? 'active' : ''}" id="c3-b1-rev">逆反応 (↑ +394)</button>
          <button class="btn-secondary ${b1.state === 'off' ? 'active' : ''}" id="c3-b1-off">外す</button>
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>② CO+1/2O2 → CO2</span>
          <span class="control-val" style="color:#2563eb; background:#eff6ff;">ΔH2 = -283 kJ/mol</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary ${b2.state === 'forward' ? 'active' : ''}" id="c3-b2-fwd">正反応 (↓ -283)</button>
          <button class="btn-secondary ${b2.state === 'reverse' ? 'active' : ''}" id="c3-b2-rev">逆反応 (↑ +283)</button>
          <button class="btn-secondary ${b2.state === 'off' ? 'active' : ''}" id="c3-b2-off">外す</button>
        </div>
      </div>
      <button class="btn-fire" id="c3-solve" style="background:linear-gradient(180deg,#0d9488 0%,#0f766e 100%); border-color:#115e59;">
        <span>ヘスの法則で判定</span>
        <small>現在 ΔH = ${signStr} kJ/mol</small>
      </button>
    `;

    this.controlsHost.querySelector('#c3-b1-fwd')?.addEventListener('click', () => this.cycleBlock('b1', 'forward'));
    this.controlsHost.querySelector('#c3-b1-rev')?.addEventListener('click', () => this.cycleBlock('b1', 'reverse'));
    this.controlsHost.querySelector('#c3-b1-off')?.addEventListener('click', () => this.cycleBlock('b1', 'off'));
    this.controlsHost.querySelector('#c3-b2-fwd')?.addEventListener('click', () => this.cycleBlock('b2', 'forward'));
    this.controlsHost.querySelector('#c3-b2-rev')?.addEventListener('click', () => this.cycleBlock('b2', 'reverse'));
    this.controlsHost.querySelector('#c3-b2-off')?.addEventListener('click', () => this.cycleBlock('b2', 'off'));
    this.controlsHost.querySelector('#c3-solve')?.addEventListener('click', () => this.checkHess());
  }

  public update(dt: number): void {
    this.time += dt;
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    ctx.save();

    // Header target card
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(16, 12, w - 32, 42, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('目標反応:  C(黒鉛) + 1/2 O2(気) → CO(気)    ΔH = ? kJ/mol', 28, 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5eead4';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('※新課程表記：発熱 ΔH < 0 / 吸熱 ΔH > 0', w - 28, 37);

    // Energy axis on left
    const axisX = Math.max(66, w * 0.08);
    const topY = 78;
    const botY = h - 32;
    drawArrow(ctx, axisX, botY, axisX, topY, '#334155', 2.5, 10);
    ctx.fillStyle = '#334155';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('エンタルピー', axisX, topY - 8);
    ctx.textAlign = 'right';
    ctx.fillText('H (高)', axisX - 8, topY + 14);
    ctx.fillText('H (低)', axisX - 8, botY - 4);
    ctx.textAlign = 'center';

    // 3 Energy levels (proportional to 0, -111, -394)
    const span = botY - topY - 36;
    const yTopLevel = topY + 20; // 0 kJ/mol: C(黒鉛) + O2(気)
    const yMidLevel = yTopLevel + (111 / 394) * span; // -111 kJ/mol: CO(気) + 1/2 O2(気)
    const yBotLevel = yTopLevel + span; // -394 kJ/mol: CO2(気)

    const diagL = axisX + 34;
    const diagR = w * 0.68;

    const drawLevel = (y: number, label: string, sub: string, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(diagL, y);
      ctx.lineTo(diagR, y);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(diagL + 6, y - 14, 186, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, diagL + 14, y + 4);

      ctx.fillStyle = '#64748b';
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(sub, diagR - 6, y - 6);
    };

    drawLevel(yTopLevel, 'C(黒鉛) + O2(気)', '基準 0 kJ', '#0f172a');
    drawLevel(yMidLevel, 'CO(気) + 1/2 O2(気)', '目標状態', '#0d9488');
    drawLevel(yBotLevel, 'CO2(気)', '-394 kJ', '#475569');

    // Target dashed arrow (C + O2 -> CO + 1/2 O2)
    const targetX = diagL + 225;
    ctx.save();
    ctx.strokeStyle = this.isTargetFormed() ? '#16a34a' : '#f59e0b';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(targetX, yTopLevel + 4);
    ctx.lineTo(targetX, yMidLevel - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    drawArrow(
      ctx,
      targetX,
      yTopLevel + 4,
      targetX,
      yMidLevel - 4,
      this.isTargetFormed() ? '#16a34a' : '#f59e0b',
      3,
      9
    );
    ctx.fillStyle = this.isTargetFormed() ? '#15803d' : '#b45309';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      this.isTargetFormed() ? 'ΔH = -111 kJ/mol ✓' : '目標 ΔH = ?',
      targetX + 10,
      (yTopLevel + yMidLevel) / 2 + 4
    );
    ctx.restore();

    // Block 1 arrow (C + O2 <-> CO2)
    const b1 = this.blocks[0];
    const b1X = diagR - 110;
    if (b1.state !== 'off') {
      const isFwd = b1.state === 'forward';
      const color = isFwd ? '#dc2626' : '#2563eb';
      const yStart = isFwd ? yTopLevel + 5 : yBotLevel - 5;
      const yEnd = isFwd ? yBotLevel - 5 : yTopLevel + 5;
      drawArrow(ctx, b1X, yStart, b1X, yEnd, color, 5, 13);

      ctx.fillStyle = isFwd ? '#fef2f2' : '#eff6ff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b1X - 58, (yTopLevel + yBotLevel) / 2 - 14, 116, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isFwd ? '① -394 kJ/mol' : '① +394 kJ/mol', b1X, (yTopLevel + yBotLevel) / 2 + 4);
    }

    // Block 2 arrow (CO + 1/2 O2 <-> CO2)
    const b2 = this.blocks[1];
    const b2X = diagR - 28;
    if (b2.state !== 'off') {
      const isFwd = b2.state === 'forward';
      const color = isFwd ? '#dc2626' : '#2563eb';
      const yStart = isFwd ? yMidLevel + 5 : yBotLevel - 5;
      const yEnd = isFwd ? yBotLevel - 5 : yMidLevel + 5;
      drawArrow(ctx, b2X, yStart, b2X, yEnd, color, 5, 13);

      ctx.fillStyle = isFwd ? '#fef2f2' : '#eff6ff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b2X - 58, (yMidLevel + yBotLevel) / 2 - 14, 116, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isFwd ? '② -283 kJ/mol' : '② +283 kJ/mol', b2X, (yMidLevel + yBotLevel) / 2 + 4);
    }

    // Right side Hess calculation summary box
    const panelX = diagR + 18;
    const panelW = w - panelX - 16;
    const panelY = 68;
    const panelH = h - 84;
    if (panelW > 130) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(panelX, panelY, panelW, panelH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('ヘスの法則 計算パネル', panelX + 12, panelY + 24);

      let cy = panelY + 48;
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      for (const b of this.blocks) {
        if (b.state === 'off') {
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(`${b.label}: 未配置`, panelX + 12, cy);
        } else {
          const val = b.state === 'forward' ? b.deltaH : -b.deltaH;
          ctx.fillStyle = val < 0 ? '#dc2626' : '#2563eb';
          ctx.fillText(
            `${b.state === 'forward' ? b.equationForward : b.equationReverse}`,
            panelX + 12,
            cy
          );
          cy += 16;
          ctx.fillText(`  ΔH = ${val > 0 ? '+' : ''}${val} kJ/mol (${val < 0 ? '発熱' : '吸熱'})`, panelX + 12, cy);
        }
        cy += 26;
      }

      // Divider
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(panelX + 10, cy - 6);
      ctx.lineTo(panelX + panelW - 10, cy - 6);
      ctx.stroke();

      const net = this.getNetDeltaH();
      ctx.fillStyle = this.isTargetFormed() ? '#15803d' : '#0f172a';
      ctx.font = '700 15px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(`合計 ΔH = ${net > 0 ? '+' : ''}${net} kJ/mol`, panelX + 12, cy + 16);

      ctx.fillStyle = '#64748b';
      ctx.font = '700 11px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText(
        this.isTargetFormed() ? 'CO2 が両辺で相殺され目標反応が完成！' : '反応経路をつなげて CO2 を消去せよ',
        panelX + 12,
        cy + 36
      );
    }

    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      b1: this.blocks[0]?.state,
      b2: this.blocks[1]?.state,
      netDeltaH: this.getNetDeltaH(),
      targetFormed: this.isTargetFormed(),
      solved: this.solved,
    };
  }
}
