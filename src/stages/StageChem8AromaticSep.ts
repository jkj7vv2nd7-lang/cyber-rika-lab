import { audio } from '../audio';
import {
  PhysicsStage,
  SparkParticle,
  StageCallbacks,
  drawCyberGrid,
  spawnSparks,
  updateAndDrawSparks,
} from './StageBase';

type SepReagent = 'hcl' | 'nahco3' | 'naoh';

export class StageChem8AromaticSep implements PhysicsStage {
  private cb!: StageCallbacks;
  private controlsHost!: HTMLElement;

  // Remaining in Ether layer
  private etherLayer: string[] = [];
  // Extracted beakers
  private extracted: Array<{ label: string; reagent: string; compound: string; color: string }> = [];
  private shakeTimer = 0;
  private solved = false;
  private time = 0;
  private sparks: SparkParticle[] = [];
  private lastW = 800;
  private lastH = 380;

  public mount(_canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void {
    this.cb = cb;
    this.controlsHost = controlsHost;
    this.resetFunnel();
    this.renderControls();
  }

  private resetFunnel(): void {
    this.etherLayer = ['アニリン (塩基)', '安息香酸 (強めの酸)', 'フェノール (弱酸)', 'ニトロベンゼン (中性)'];
    this.extracted = [];
    this.shakeTimer = 0;
    this.solved = false;
    this.sparks = [];
  }

  private addReagent(r: SepReagent): void {
    if (this.solved) return;
    audio.playDrop();
    this.shakeTimer = 0.55;

    if (r === 'hcl') {
      if (this.etherLayer.includes('アニリン (塩基)')) {
        this.etherLayer = this.etherLayer.filter((c) => c !== 'アニリン (塩基)');
        this.extracted.push({
          label: '水層① (HCl)',
          reagent: '希HCl',
          compound: 'アニリン塩酸塩 (C6H5-NH3+Cl-)',
          color: '#3b82f6',
        });
        audio.playBubble();
        this.cb.showToast('希HCl で塩基性のアニリンを水層へ分離抽出成功！', 'success', 2400);
      } else {
        this.cb.showToast('アニリンはすでに分離済みです！次は酸性物質を分離しよう！', 'info', 2000);
      }
    } else if (r === 'nahco3') {
      if (this.etherLayer.includes('安息香酸 (強めの酸)')) {
        this.etherLayer = this.etherLayer.filter((c) => c !== '安息香酸 (強めの酸)');
        this.extracted.push({
          label: '水層② (NaHCO3)',
          reagent: 'NaHCO3水',
          compound: '安息香酸Na (C6H5-COONa)',
          color: '#0d9488',
        });
        audio.playBubble();
        this.cb.showToast('NaHCO3水でカルボン酸の安息香酸だけを水層へ分離抽出成功！（CO2発生）', 'success', 2500);
      } else {
        this.cb.showToast('安息香酸はすでに分離済みです！', 'info', 2000);
      }
    } else if (r === 'naoh') {
      const hasBenzoic = this.etherLayer.includes('安息香酸 (強めの酸)');
      const hasPhenol = this.etherLayer.includes('フェノール (弱酸)');

      if (hasBenzoic && hasPhenol) {
        // Classic mistake! NaOH extracts BOTH benzoic acid and phenol together!
        spawnSparks(this.sparks, this.lastW * 0.32, this.lastH * 0.52, 34);
        audio.playSpark();
        this.cb.showToast(
          '分離失敗！NaOHを先に加えると安息香酸とフェノールが両方水層に移ってしまう！先に NaHCO3水 を使おう！',
          'fail',
          3200
        );
        return;
      }

      if (hasPhenol) {
        this.etherLayer = this.etherLayer.filter((c) => c !== 'フェノール (弱酸)');
        this.extracted.push({
          label: '水層③ (NaOH)',
          reagent: 'NaOH水',
          compound: 'ナトリウムフェノキシド (C6H5-ONa)',
          color: '#a855f7',
        });
        audio.playBubble();
        this.cb.showToast('NaOH水で弱酸のフェノールを水層へ分離抽出成功！', 'success', 2400);
      } else {
        this.cb.showToast('フェノールはすでに分離済みです！', 'info', 2000);
      }
    }

    // Check completion: only Nitrobenzene left in ether layer + 3 extracted
    if (this.etherLayer.length === 1 && this.etherLayer[0].startsWith('ニトロベンゼン') && this.extracted.length === 3) {
      this.solved = true;
      audio.playTargetHit();
      this.cb.showToast(
        '4種すべての芳香族化合物を完全分離！（エーテル層にニトロベンゼン残留）クイズへ！',
        'success',
        2600
      );
      this.cb.onSolve();
    }

    this.renderControls();
  }

  private renderControls(): void {
    this.controlsHost.innerHTML = `
      <div class="control-box">
        <div class="control-label-row">
          <span>分液漏斗に加える試薬（順番が重要！）</span>
          <span class="control-val" style="color:#0f766e; background:#f0fdfa;">分離済 ${this.extracted.length}/3</span>
        </div>
        <div class="btn-row">
          <button class="btn-secondary" id="c8-hcl">＋ 希HCl（塩基を抽出）</button>
          <button class="btn-secondary" id="c8-nahco3">＋ NaHCO3水（炭酸より強い酸）</button>
          <button class="btn-secondary" id="c8-naoh">＋ NaOH水（弱酸を抽出）</button>
        </div>
      </div>
      <div class="control-box">
        <div class="control-label-row">
          <span>酸の強さの序列</span>
          <span class="control-val">安息香酸 > 炭酸 > フェノール</span>
        </div>
        <div style="font-size:12px; font-weight:700; color:#475569;">
          エーテル層残留: ${this.etherLayer.length}種（最終的にニトロベンゼンのみにする）
        </div>
      </div>
      <button class="btn-fire" id="c8-reset" style="background:linear-gradient(180deg,#475569 0%,#334155 100%); border-color:#1e293b;">
        <span>やり直す</span>
        <small>分液漏斗をリセット</small>
      </button>
    `;

    this.controlsHost.querySelector('#c8-hcl')?.addEventListener('click', () => this.addReagent('hcl'));
    this.controlsHost.querySelector('#c8-nahco3')?.addEventListener('click', () => this.addReagent('nahco3'));
    this.controlsHost.querySelector('#c8-naoh')?.addEventListener('click', () => this.addReagent('naoh'));
    this.controlsHost.querySelector('#c8-reset')?.addEventListener('click', () => {
      audio.playClick();
      this.resetFunnel();
      this.renderControls();
    });
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.lastW = w;
    this.lastH = h;
    drawCyberGrid(ctx, w, h, 32);

    ctx.save();
    const shakeX = this.shakeTimer > 0 ? Math.sin(this.time * 45) * 6 : 0;

    // Left: Separatory Funnel
    const fx = w * 0.27 + shakeX;
    const fy = h * 0.44;

    // Funnel pear shape
    ctx.beginPath();
    ctx.moveTo(fx - 18, fy - 92);
    ctx.lineTo(fx + 18, fy - 92);
    ctx.bezierCurveTo(fx + 86, fy - 42, fx + 72, fy + 38, fx + 8, fy + 82);
    ctx.lineTo(fx + 8, fy + 115);
    ctx.lineTo(fx - 8, fy + 115);
    ctx.lineTo(fx - 8, fy + 82);
    ctx.bezierCurveTo(fx - 72, fy + 38, fx - 86, fy - 42, fx - 18, fy - 92);
    ctx.closePath();

    ctx.save();
    ctx.clip();
    // Upper Ether layer (pale yellow)
    ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.fillRect(fx - 90, fy - 52, 180, 62);
    // Lower Aqueous layer (light blue)
    ctx.fillStyle = 'rgba(125, 211, 252, 0.58)';
    ctx.fillRect(fx - 90, fy + 10, 180, 90);
    ctx.restore();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Stopcock
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(fx - 20, fy + 92, 40, 9);

    // Layer labels
    ctx.fillStyle = '#854d0e';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('エーテル層 (上層)', fx, fy - 20);
    ctx.fillStyle = '#0369a1';
    ctx.fillText('水層 (下層)', fx, fy + 44);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('分液漏斗', fx, fy + 134);

    // Right: Ether Contents & Separated Aqueous Beakers
    const rx = w * 0.50;
    const rw = w * 0.46;

    // Ether box
    ctx.fillStyle = '#fefce8';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rx, 20, rw, 108, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#854d0e';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('現在のエーテル層の中身:', rx + 14, 42);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    this.etherLayer.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      ctx.fillText(`・${item}`, rx + 14 + col * (rw * 0.48), 68 + row * 24);
    });

    // Extracted water layers
    const extTop = 142;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rx, extTop, rw, h - extTop - 20, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f766e';
    ctx.font = '700 13px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText('分離抽出された水層ビーカー:', rx + 14, extTop + 24);

    if (this.extracted.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
      ctx.fillText('まだ抽出されていません（HCl → NaHCO3 → NaOH の順で分離しよう）', rx + 14, extTop + 56);
    } else {
      this.extracted.forEach((ex, i) => {
        const y = extTop + 48 + i * 36;
        ctx.fillStyle = '#f0fdfa';
        ctx.strokeStyle = ex.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(rx + 12, y - 16, rw - 24, 28, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ex.color;
        ctx.font = '700 12px "Chakra Petch", "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.fillText(`✓ [${ex.reagent}] ${ex.compound}`, rx + 20, y + 3);
      });
    }

    ctx.restore();
    updateAndDrawSparks(ctx, this.sparks, 1 / 60);
  }

  public unmount(): void {
    this.sparks = [];
  }

  public getDebugState(): Record<string, unknown> {
    return {
      etherLayer: this.etherLayer,
      extractedCount: this.extracted.length,
      solved: this.solved,
    };
  }
}
