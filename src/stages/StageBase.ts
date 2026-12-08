export interface StageCallbacks {
  showToast: (text: string, kind: 'fail' | 'success' | 'info', durationMs?: number) => void;
  onSolve: (opts?: { peekCanvas?: boolean; customQuizQuestion?: string }) => void;
  onBonus?: (kind: 'slowmo' | 'isomer' | 'diprotic' | 'decay', label: string) => void;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface PhysicsStage {
  mount(canvas: HTMLCanvasElement, controlsHost: HTMLElement, cb: StageCallbacks): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D, w: number, h: number): void;
  unmount(): void;
  getDebugState(): Record<string, unknown>;
}

export function isDarkThemeActive(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
}

export function isColorSafeActive(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.colorSafe === 'true';
}

export function drawCyberGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  step = 32
): void {
  const dark = isDarkThemeActive();
  ctx.save();
  ctx.fillStyle = dark ? '#0f172a' : '#fbfdff';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = dark ? 'rgba(96, 165, 250, 0.12)' : 'rgba(37, 99, 235, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function spawnSparks(
  list: SparkParticle[],
  x: number,
  y: number,
  count = 28
): void {
  const colors = ['#f97316', '#ef4444', '#facc15', '#fb923c', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 70 + Math.random() * 220;
    const maxLife = 0.35 + Math.random() * 0.45;
    list.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: maxLife,
      maxLife,
      color: colors[i % colors.length],
      size: 2.5 + Math.random() * 3.5,
    });
  }
}

export function updateAndDrawSparks(
  ctx: CanvasRenderingContext2D,
  list: SparkParticle[],
  dt: number
): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.vy += 380 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 3,
  headLen = 10
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(ang - 0.45), y2 - headLen * Math.sin(ang - 0.45));
  ctx.lineTo(x2 - headLen * Math.cos(ang + 0.45), y2 - headLen * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
