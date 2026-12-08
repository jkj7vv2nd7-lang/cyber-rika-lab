/**
 * Step 62: 物理・化学 定数シート（Quick Constants Drawer）
 */

export interface ConstantItem {
  id: string;
  subject: 'both' | 'physics' | 'chemistry';
  nameJa: string;
  symbol: string;
  value: string;
  unit: string;
  note: string;
}

export const EXAM_CONSTANTS: ConstantItem[] = [
  {
    id: 'na',
    subject: 'chemistry',
    nameJa: 'アボガドロ定数',
    symbol: 'N_A',
    value: '6.02 × 10²³',
    unit: '/mol (mol⁻¹)',
    note: '1 mol あたりの粒子数（共通テストは 6.0×10²³ の場合も確認）',
  },
  {
    id: 'r',
    subject: 'both',
    nameJa: '気体定数',
    symbol: 'R',
    value: '8.31',
    unit: 'J/(mol·K)',
    note: 'PV = nRT（Pa·L 単位では 8.31 × 10³ Pa·L/(mol·K)）',
  },
  {
    id: 'h',
    subject: 'physics',
    nameJa: 'プランク定数',
    symbol: 'h',
    value: '6.63 × 10⁻³⁴',
    unit: 'J·s',
    note: '光子のエネルギー E = hν = hc/λ',
  },
  {
    id: 'f',
    subject: 'chemistry',
    nameJa: 'ファラデー定数',
    symbol: 'F',
    value: '9.65 × 10⁴',
    unit: 'C/mol',
    note: '電子 1 mol の電気量（F = e · N_A）',
  },
  {
    id: 'g',
    subject: 'physics',
    nameJa: '重力加速度',
    symbol: 'g',
    value: '9.8',
    unit: 'm/s²',
    note: '地表付近の鉛直下向き加速度',
  },
  {
    id: 'e',
    subject: 'both',
    nameJa: '電気素量',
    symbol: 'e',
    value: '1.60 × 10⁻¹⁹',
    unit: 'C',
    note: '電子1個・陽子1個の電気量の大きさ（1 eV = 1.60×10⁻¹⁹ J）',
  },
  {
    id: 'G',
    subject: 'physics',
    nameJa: '万有引力定数',
    symbol: 'G',
    value: '6.67 × 10⁻¹¹',
    unit: 'N·m²/kg²',
    note: 'F = G Mm / r²',
  },
  {
    id: 'c',
    subject: 'physics',
    nameJa: '真空中の光速',
    symbol: 'c',
    value: '3.00 × 10⁸',
    unit: 'm/s',
    note: '電磁波・光の速さ（c = fλ）',
  },
  {
    id: 'vm',
    subject: 'chemistry',
    nameJa: '標準状態のモル体積',
    symbol: 'V_m',
    value: '22.4',
    unit: 'L/mol',
    note: '0℃ (273 K), 1.013×10⁵ Pa の理想気体 1 mol の体積',
  },
];

export function renderConstantsDrawerHtml(isOpen: boolean): string {
  const rows = EXAM_CONSTANTS.map((c) => {
    const tagCls = c.subject === 'physics' ? 'phys' : c.subject === 'chemistry' ? 'chem' : '';
    const tagText = c.subject === 'physics' ? '物理' : c.subject === 'chemistry' ? '化学' : '物・化';
    return `
      <div class="const-item">
        <div class="const-item-head">
          <span class="const-name">${c.nameJa}（<b>${c.symbol}</b>）</span>
          <span class="const-subj-tag ${tagCls}">${tagText}</span>
        </div>
        <div class="const-val-line">
          <span class="const-val">${c.value}</span>
          <span class="const-unit">${c.unit}</span>
        </div>
        <div class="const-note">${c.note}</div>
      </div>
    `;
  }).join('');

  return `
    <aside class="constants-drawer ${isOpen ? 'open' : ''}" id="constants-drawer" aria-label="物理・化学 定数シート">
      <button class="constants-tab-btn" id="btn-toggle-constants" type="button" title="物理・化学 定数シートを開閉">
        ${isOpen ? '✕ 閉じる' : '📐 定数シート'}
      </button>
      <div class="constants-drawer-body">
        <div class="constants-drawer-header">
          <strong>📐 物理・化学 定数シート（SI単位）</strong>
          <span style="font-size:11px; color:var(--ink-muted);">入試頻出クイック参照</span>
        </div>
        <div class="constants-list">${rows}</div>
      </div>
    </aside>
  `;
}
