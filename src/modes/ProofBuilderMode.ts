import { audio } from '../audio';
import { SubjectId } from '../types';

export interface ProofCard {
  id: string;
  label: string;
  formula: string;
}

export interface ProofProblem {
  id: string;
  subject: SubjectId;
  universityTag: string;
  title: string;
  prompt: string;
  cards: ProofCard[];
  correctOrder: string[];
  finalAnswer: string;
  explanation: string;
}

export const PROOF_PROBLEMS: ProofProblem[] = [
  {
    id: 'proof_p1',
    subject: 'physics',
    universityTag: '難関国公立二次・力学',
    title: '弾丸の打ち込みと振り子の最高点',
    prompt:
      '質量 m の弾丸が速さ v₀ で静止した質量 M の木片（糸で吊るされた振り子）に水平に打ち込まれて一体となった。一体となった木片が達する最高点の高さ h を求める記述手順を正しい順に並べよ。',
    cards: [
      { id: 'c1', label: '① 水平方向の運動量保存則', formula: 'm v₀ = (m + M) V' },
      { id: 'c2', label: '② 衝突直後の共通速度 V を求める', formula: 'V = m v₀ / (m + M)' },
      { id: 'c3', label: '③ 衝突後の力学的エネルギー保存則', formula: '½(m + M)V² = (m + M) g h' },
      { id: 'c4', label: '④ 最高点の高さ h を導出', formula: 'h = V² / (2g) = m² v₀² / {2g(m + M)²}' },
    ],
    correctOrder: ['c1', 'c2', 'c3', 'c4'],
    finalAnswer: 'h = m² v₀² / {2g(m + M)²}',
    explanation:
      '完全非弾性衝突の瞬間は力学的エネルギーが保存されないため、まず「運動量保存則」で衝突直後の速度 V を求め、その後の上昇過程で「力学的エネルギー保存則」を適用するのが鉄則！',
  },
  {
    id: 'proof_p2',
    subject: 'physics',
    universityTag: '難関国公立二次・電磁気',
    title: '磁場中を滑る導体棒の終端速度',
    prompt:
      '磁束密度 B の一様な磁場中で、抵抗 R をつないだ幅 l のレール上を質量 m の導体棒が重力に引かれて滑り落ちる（傾斜角 θ）。終端速度 v_f を求める記述手順を正しい順に並べよ。',
    cards: [
      { id: 'e1', label: '① ファラデーの電磁誘導の法則', formula: '誘導起電力 V = v B l' },
      { id: 'e2', label: '② キルヒホッフ則（オームの法則）', formula: '誘導電流 I = V / R = v B l / R' },
      { id: 'e3', label: '③ 導体棒が磁場から受ける電磁力', formula: 'F = I B l = v B² l² / R' },
      { id: 'e4', label: '④ 終端速度での力のつり合い', formula: 'm g sinθ = v_f B² l² / R ⇒ v_f = m g R sinθ / (B² l²)' },
    ],
    correctOrder: ['e1', 'e2', 'e3', 'e4'],
    finalAnswer: 'v_f = m g R sinθ / (B² l²)',
    explanation:
      '導体棒の標準フローは「起電力 V=vBl → 電流 I=V/R → 電磁力 F=IBl → 運動方程式（終端ではつり合い）」の4ステップ！',
  },
  {
    id: 'proof_p3',
    subject: 'physics',
    universityTag: '最難関・熱力学',
    title: '単原子分子理想気体の定圧変化と熱効率',
    prompt:
      'n mol の単原子分子理想気体を定圧 P のまま体積 V₀ から 2V₀ まで膨張させた。吸収した熱量 Q を P, V₀ で表す記述手順を並べよ。',
    cards: [
      { id: 't1', label: '① 気体が外部にした仕事 W', formula: 'W = P ΔV = P(2V₀ - V₀) = P V₀' },
      { id: 't2', label: '② 理想気体の状態方程式から温度変化', formula: 'n R ΔT = P ΔV = P V₀' },
      { id: 't3', label: '③ 単原子分子の内部エネルギー変化 ΔU', formula: 'ΔU = (3/2) n R ΔT = (3/2) P V₀' },
      { id: 't4', label: '④ 熱力学第一法則 Q = ΔU + W', formula: 'Q = (3/2) P V₀ + P V₀ = (5/2) P V₀' },
    ],
    correctOrder: ['t1', 't2', 't3', 't4'],
    finalAnswer: 'Q = (5/2) P V₀',
    explanation:
      '定圧変化では W = PΔV と ΔU = (3/2)nRΔT = (3/2)PΔV をそれぞれ求めてから、熱力学第一法則 Q = ΔU + W に代入する。',
  },
  {
    id: 'proof_c1',
    subject: 'chemistry',
    universityTag: '難関国公立二次・理論化学',
    title: 'シュウ酸標準液による過マンガン酸カリウムの酸化還元滴定',
    prompt:
      '0.050 mol/L のシュウ酸 (H₂C₂O₄) 水溶液 10.0 mL に硫酸を加えて温め、未知濃度 c mol/L の KMnO₄ 水溶液で滴定したところ 8.0 mL で終点に達した。c を求める手順を並べよ。',
    cards: [
      { id: 'r1', label: '① 半反応式から電子の授受数を確認', formula: 'MnO₄⁻(+5e⁻) , H₂C₂O₄(-2e⁻) ⇒ 2MnO₄⁻ : 5H₂C₂O₄' },
      { id: 'r2', label: '② 電子の物質量（mol）の等式を立式', formula: '5 × c × (8.0/1000) = 2 × 0.050 × (10.0/1000)' },
      { id: 'r3', label: '③ 物質量比を整理して c について解く', formula: '40 c = 1.0 ⇒ c = 1.0 / 40' },
      { id: 'r4', label: '④ 有効数字2桁で濃度 c を確定', formula: 'c = 2.5 × 10⁻² mol/L' },
    ],
    correctOrder: ['r1', 'r2', 'r3', 'r4'],
    finalAnswer: 'c = 2.5 × 10⁻² mol/L',
    explanation:
      '酸化還元滴定は「半反応式でe⁻数確認 → 酸化剤が受け取るe⁻ = 還元剤が出すe⁻ → 計算 → 有効数字確認」の順で立式すればミスゼロ！',
  },
  {
    id: 'proof_c2',
    subject: 'chemistry',
    universityTag: '新課程対応・化学エネルギー',
    title: 'ヘスの法則（ΔH エンタルピー変化）による生成エンタルピー導出',
    prompt:
      'C(黒鉛), H₂(気), CH₄(気) の燃焼エンタルピー ΔH₁ = -394, ΔH₂ = -286, ΔH₃ = -890 kJ/mol から、CH₄(気) の生成エンタルピー ΔH_f を求める手順を並べよ。',
    cards: [
      { id: 'h1', label: '① 求める反応式（生成エンタルピー）を記述', formula: 'C(黒鉛) + 2H₂(気) → CH₄(気) , ΔH = ΔH_f' },
      { id: 'h2', label: '② 燃焼エンタルピーの基準式を揃える', formula: 'C+O₂→CO₂(ΔH₁), 2H₂+O₂→2H₂O(2ΔH₂), CH₄+2O₂→CO₂+2H₂O(ΔH₃)' },
      { id: 'h3', label: '③ ヘスの法則で反応物 − 生成物を計算', formula: 'ΔH_f = ΔH₁ + 2ΔH₂ - ΔH₃ = -394 + 2(-286) - (-890)' },
      { id: 'h4', label: '④ エンタルピー変化 ΔH_f を確定（発熱は負）', formula: 'ΔH_f = -76 kJ/mol' },
    ],
    correctOrder: ['h1', 'h2', 'h3', 'h4'],
    finalAnswer: 'ΔH_f = -76 kJ/mol（発熱反応）',
    explanation:
      '新課程のエンタルピー表記では「発熱が負 (ΔH < 0)」。燃焼エンタルピーを使うと ΔH_反応 = Σ(反応物の燃焼ΔH) − Σ(生成物の燃焼ΔH) で一発計算できる！',
  },
  {
    id: 'proof_c3',
    subject: 'chemistry',
    universityTag: '最難関・有機構造決定',
    title: '元素分析と分子量から分子式を決定する手順',
    prompt:
      'C, H, O からなる有機化合物の燃焼実験データ（CO₂ と H₂O の質量）と気体の状態方程式から分子式を決定する論理ステップを並べよ。',
    cards: [
      { id: 'o1', label: '① CO₂・H₂O の質量から C, H, O の質量を算出', formula: 'm_C = m_CO2×(12/44), m_H = m_H2O×(2/18), m_O = 試料 - m_C - m_H' },
      { id: 'o2', label: '② 原子量で割って組成式（最小整数比）を決定', formula: 'n_C : n_H : n_O = m_C/12 : m_H/1 : m_O/16' },
      { id: 'o3', label: '③ 気体の状態方程式 PV = (w/M)RT から分子量 M', formula: 'M = w R T / (P V)' },
      { id: 'o4', label: '④ 組成式量と分子量 M の比から分子式を確定', formula: '分子式 = (組成式) × (M / 組成式量)' },
    ],
    correctOrder: ['o1', 'o2', 'o3', 'o4'],
    finalAnswer: '元素質量 → 組成式 → 分子量M → 分子式',
    explanation:
      '有機構造決定の鉄板フロー！まず元素分析で組成式を出し、次に状態方程式（または凝固点降下）で分子量 M を求めて分子式を確定する。',
  },
];

export interface ProofBuilderCallbacks {
  onProblemCleared: (problemId: string) => void;
  onMistake: (summary: string, subject: SubjectId) => void;
}

export class ProofBuilderController {
  private container: HTMLElement;
  private cb: ProofBuilderCallbacks;
  private problemIdx = 0;
  private selectedIds: string[] = [];
  private shuffledCards: ProofCard[] = [];
  private solvedIds = new Set<string>();
  private feedbackHtml = '';

  constructor(container: HTMLElement, cb: ProofBuilderCallbacks) {
    this.container = container;
    this.cb = cb;
    this.loadProblem(0);
  }

  private loadProblem(idx: number): void {
    this.problemIdx = idx;
    this.selectedIds = [];
    this.feedbackHtml = '';
    const prob = PROOF_PROBLEMS[idx];
    // Deterministic non-trivial shuffle so cards aren't already in order
    this.shuffledCards = [prob.cards[2], prob.cards[0], prob.cards[3], prob.cards[1]];
    this.render();
  }

  private render(): void {
    const prob = PROOF_PROBLEMS[this.problemIdx];
    const isPhys = prob.subject === 'physics';
    const isSolved = this.solvedIds.has(prob.id);

    const tabsHtml = PROOF_PROBLEMS.map((p, i) => {
      const done = this.solvedIds.has(p.id);
      const active = i === this.problemIdx;
      return `
        <button class="btn-secondary ${active ? 'active' : ''}" data-pb-idx="${i}" style="font-size:12px;">
          ${done ? '✓ ' : ''}${p.subject === 'physics' ? '物理' : '化学'} #${i + 1}
        </button>
      `;
    }).join('');

    const slotsHtml = prob.correctOrder
      .map((_, stepIdx) => {
        const cardId = this.selectedIds[stepIdx];
        const card = cardId ? prob.cards.find((c) => c.id === cardId) : null;
        if (card) {
          return `
            <button class="proof-slot filled" data-remove-step="${stepIdx}">
              <span class="proof-step-num">STEP ${stepIdx + 1}</span>
              <div class="proof-card-body">
                <strong>${card.label}</strong>
                <code>${card.formula}</code>
              </div>
              <span class="proof-remove-hint">× 外す</span>
            </button>
          `;
        }
        return `
          <div class="proof-slot empty">
            <span class="proof-step-num">STEP ${stepIdx + 1}</span>
            <span class="proof-placeholder">下のロジックカードをタップして配置</span>
          </div>
        `;
      })
      .join('');

    const bankHtml = this.shuffledCards
      .map((card) => {
        const used = this.selectedIds.includes(card.id);
        return `
          <button class="proof-bank-card ${used ? 'used' : ''}" data-add-card="${card.id}" ${used ? 'disabled' : ''}>
            <strong>${card.label}</strong>
            <code>${card.formula}</code>
          </button>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="proof-layout">
        <div class="proof-top-bar">
          <div class="btn-row">${tabsHtml}</div>
          <span class="stat-chip">記述クリア <b>${this.solvedIds.size}/${PROOF_PROBLEMS.length}</b></span>
        </div>

        <section class="proof-problem-box ${isPhys ? 'phys' : 'chem'}">
          <div class="proof-meta-row">
            <span class="pill-badge ${isPhys ? 'phys' : 'chem'}">${prob.universityTag}</span>
            ${isSolved ? '<span class="stage-badge clear">記述完成 ✓</span>' : ''}
          </div>
          <h3>${prob.title}</h3>
          <p>${prob.prompt}</p>
        </section>

        <div class="proof-columns">
          <section class="proof-panel">
            <h4>📐 記述ステップ（論理順に並べよ）</h4>
            <div class="proof-slots-list">${slotsHtml}</div>
            <div class="btn-row" style="margin-top:8px;">
              <button class="btn-secondary" id="pb-clear">リセット</button>
              <button class="btn-primary" id="pb-verify" ${this.selectedIds.length < prob.correctOrder.length ? 'disabled' : ''} style="background:${isPhys ? '#2563eb' : '#0d9488'};">
                ✓ 記述ロジックを検証（VERIFY）
              </button>
            </div>
          </section>

          <section class="proof-panel">
            <h4>🃏 ロジック・公式カード（タップで追加）</h4>
            <div class="proof-bank-list">${bankHtml}</div>
          </section>
        </div>

        ${this.feedbackHtml}
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>('[data-pb-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.loadProblem(Number(btn.dataset.pbIdx));
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-add-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.addCard!;
        if (!this.selectedIds.includes(id) && this.selectedIds.length < prob.correctOrder.length) {
          this.selectedIds.push(id);
          audio.playTick();
          this.render();
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-remove-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.removeStep);
        this.selectedIds.splice(idx, 1);
        audio.playClick();
        this.render();
      });
    });

    this.container.querySelector('#pb-clear')?.addEventListener('click', () => {
      audio.playClick();
      this.selectedIds = [];
      this.feedbackHtml = '';
      this.render();
    });

    this.container.querySelector('#pb-verify')?.addEventListener('click', () => {
      const ok = prob.correctOrder.every((id, i) => this.selectedIds[i] === id);
      if (ok) {
        this.solvedIds.add(prob.id);
        audio.playStageClear();
        this.feedbackHtml = `
          <div class="quiz-feedback correct">
            <strong>🎯 記述ステップ完全一致！最終解答アンロック：<code>${prob.finalAnswer}</code></strong><br/>
            ${prob.explanation}
          </div>
        `;
        this.cb.onProblemCleared(prob.id);
      } else {
        audio.playQuizWrong();
        this.feedbackHtml = `
          <div class="quiz-feedback wrong">
            <strong>⚠ 論理順序に誤りがあります！</strong> どの法則を先に立てて未知数を消去するか見直そう。（ヒント：まず保存則・基本式からスタート！）
          </div>
        `;
        this.cb.onMistake(`記述ステップ順序ミス（${prob.title}）：${prob.explanation}`, prob.subject);
      }
      this.render();
    });
  }
}
