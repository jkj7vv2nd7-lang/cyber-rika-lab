import { audio } from '../audio';
import { SubjectId } from '../types';

interface ChatLine {
  speaker: 'アオイ' | 'レント';
  text: string;
  isBug: boolean;
}

interface DialogueScenario {
  id: string;
  subject: SubjectId;
  topic: string;
  lines: ChatLine[];
  fixChoices: [string, string, string];
  correctFixIdx: number;
  explanation: string;
}

const SCENARIOS: DialogueScenario[] = [
  {
    id: 'dlg1',
    subject: 'physics',
    topic: '浮力と作用・反作用（力学）',
    lines: [
      { speaker: 'アオイ', text: '水が入ったビーカーを電子天秤にのせて、糸で吊るしたおもりを水中に沈めたよ。', isBug: false },
      { speaker: 'レント', text: 'おもりは水から上向きに浮力 F = ρVg を受けるよね。', isBug: false },
      { speaker: 'アオイ', text: 'でもおもりはビーカーの底に触れていないから、電子天秤の目盛りは変わらないはずだよ！', isBug: true },
      { speaker: 'レント', text: '本当にそうかな？水がおもりを押し上げるなら、反作用が働きそうだけど…', isBug: false },
    ],
    fixChoices: [
      '浮力の反作用（下向き F）を水が受けるため、天秤の目盛りは浮力 F の分だけ増える！',
      'おもりの重力 mg の分だけ必ず目盛りが増える（体積に関係ない）。',
      'おもりが底に触れなければ浮力は0なので、目盛りは変わらない。',
    ],
    correctFixIdx: 0,
    explanation: '作用・反作用の法則により、水はおもりから下向きに浮力と同サイズ F = ρVg の力を受けるため、天秤の示度は F だけ増加する！',
  },
  {
    id: 'dlg2',
    subject: 'chemistry',
    topic: '電気分解と陽極の反応（理論化学）',
    lines: [
      { speaker: 'レント', text: '硫酸銅(II)水溶液を、陽極・陰極ともに銅板（Cu）を使って電気分解してみよう。', isBug: false },
      { speaker: 'アオイ', text: '陰極では Cu²⁺ が電子を受け取って銅が析出するね。', isBug: false },
      { speaker: 'レント', text: '陽極では水溶液中の水が酸化されて、酸素ガス O₂ が発生するよ！', isBug: true },
      { speaker: 'アオイ', text: 'あれ？電極が白金（Pt）じゃなくて銅（Cu）のときは違う反応だったような…', isBug: false },
    ],
    fixChoices: [
      '陽極が Cu（や Ag）の場合、水や陰イオンより先に電極の Cu 自身が溶け出す（Cu → Cu²⁺ + 2e⁻）！',
      '陽極では SO₄²⁻ が電子を失って SO₂ ガスが発生する。',
      '陽極では H⁺ が電子を受け取って水素ガス H₂ が発生する。',
    ],
    correctFixIdx: 0,
    explanation: '陽極の優先順位は「① 電極が Pt, C 以外なら電極自身が溶解（Cu → Cu²⁺ + 2e⁻）」。O₂ が発生するのは Pt・C 電極のとき！',
  },
  {
    id: 'dlg3',
    subject: 'physics',
    topic: 'ドップラー効果と音速（波動）',
    lines: [
      { speaker: 'アオイ', text: '救急車がサイレンを鳴らしながら、静止している私たちに向かって近づいてくるよ。', isBug: false },
      { speaker: 'レント', text: '音源が近づくから、前方の波面が押し縮められて波長 λ が短くなるんだね。', isBug: false },
      { speaker: 'アオイ', text: 'さらに音源の速さ v_s が足されて、空気中を伝わる音速 V も速くなるから音が高く聞こえるんだ！', isBug: true },
      { speaker: 'レント', text: 'えっ、波の伝わる速さは媒質（空気の温度など）だけで決まるんじゃなかったっけ？', isBug: false },
    ],
    fixChoices: [
      '空気中を伝わる音速 V は音源の運動によらず一定！波長 λ が縮むことで振動数 f\' = V/λ\' が大きくなる。',
      '音速は V − v_s に遅くなり、その分だけ振動数が高くなる。',
      '近づくときは波長は変わらず、振幅が大きくなることで音が高く聞こえる。',
    ],
    correctFixIdx: 0,
    explanation: '音速 V は媒質のみで決まり音源の速度にはよらない！波長が λ\' = (V − v_s)/f と縮む結果、振動数 f\' = f·V/(V − v_s) が高くなる。',
  },
  {
    id: 'dlg4',
    subject: 'chemistry',
    topic: '化学平衡と触媒の役割（理論化学）',
    lines: [
      { speaker: 'レント', text: 'ハーバー・ボッシュ法（N₂ + 3H₂ ⇄ 2NH₃, ΔH < 0）でアンモニアを合成するとき、鉄触媒を使うよね。', isBug: false },
      { speaker: 'アオイ', text: '触媒を加えると活性化エネルギーが下がって、正反応の速度が大きくなるよ。', isBug: false },
      { speaker: 'レント', text: 'だから触媒をたくさん入れれば、平衡定数 K も大きくなってアンモニアの最終収率が上がるんだ！', isBug: true },
      { speaker: 'アオイ', text: 'ちょっと待って、逆反応の活性化エネルギーも同時に下がるんじゃなかった？', isBug: false },
    ],
    fixChoices: [
      '触媒は正・逆両反応の速度を同じ割合で速めるため、平衡到達時間は短縮するが平衡状態（Kや収率）は変わらない！',
      '触媒を入れると ΔH がさらに負になり、発熱量が増える。',
      '触媒は逆反応だけを止めるため、100% アンモニアになる。',
    ],
    correctFixIdx: 0,
    explanation: '触媒は活性化エネルギーを下げて平衡に達する時間を早めるが、平衡定数 K（温度のみで決まる）や反応エンタルピー ΔH は一切変えない！',
  },
];

export interface DialogueHunterCallbacks {
  onScenarioCleared: (id: string) => void;
  onMistake: (summary: string, subject: SubjectId) => void;
}

export class DialogueBugHunterController {
  private container: HTMLElement;
  private cb: DialogueHunterCallbacks;
  private sIdx = 0;
  private step: 'pick_bug' | 'pick_fix' | 'done' = 'pick_bug';
  private clearedIds = new Set<string>();
  private feedback = '';

  constructor(container: HTMLElement, cb: DialogueHunterCallbacks) {
    this.container = container;
    this.cb = cb;
    this.render();
  }

  private selectScenario(idx: number): void {
    this.sIdx = idx;
    this.step = 'pick_bug';
    this.feedback = '';
    this.render();
  }

  private render(): void {
    const sc = SCENARIOS[this.sIdx];
    const isPhys = sc.subject === 'physics';

    const tabsHtml = SCENARIOS.map((s, i) => {
      const done = this.clearedIds.has(s.id);
      return `
        <button class="btn-secondary ${i === this.sIdx ? 'active' : ''}" data-dlg-idx="${i}" style="font-size:12px;">
          ${done ? '✓ ' : ''}${s.subject === 'physics' ? '物理' : '化学'}：${s.topic.split('（')[0]}
        </button>
      `;
    }).join('');

    const chatHtml = sc.lines
      .map((line, i) => {
        const isAoi = line.speaker === 'アオイ';
        let extraCls = '';
        if (this.step !== 'pick_bug' && line.isBug) extraCls = 'bug-found';
        return `
          <button class="chat-bubble ${isAoi ? 'left' : 'right'} ${extraCls}" data-line-idx="${i}" ${
            this.step !== 'pick_bug' ? 'disabled' : ''
          }>
            <div class="chat-speaker">${isAoi ? '🧑‍🔬 アオイ' : '🧑‍💻 レント'}</div>
            <div class="chat-text">${line.text}</div>
          </button>
        `;
      })
      .join('');

    const fixHtml =
      this.step === 'pick_fix' || this.step === 'done'
        ? `
          <div class="proof-panel" style="margin-top:6px;">
            <h4>🔧 STEP 2：科学的に正しい訂正を選べ！</h4>
            <div class="quiz-choices">
              ${sc.fixChoices
                .map((c, idx) => {
                  let cls = 'quiz-choice-btn';
                  if (this.step === 'done' && idx === sc.correctFixIdx) cls += ' correct';
                  return `<button class="${cls}" data-fix-idx="${idx}" ${this.step === 'done' ? 'disabled' : ''}>${c}</button>`;
                })
                .join('')}
            </div>
          </div>
        `
        : '';

    this.container.innerHTML = `
      <div class="proof-layout">
        <div class="proof-top-bar">
          <div class="btn-row">${tabsHtml}</div>
          <span class="stat-chip">誤り指摘クリア <b>${this.clearedIds.size}/${SCENARIOS.length}</b></span>
        </div>

        <section class="proof-problem-box ${isPhys ? 'phys' : 'chem'}">
          <div class="proof-meta-row">
            <span class="pill-badge ${isPhys ? 'phys' : 'chem'}">共通テスト会話文対策</span>
            <span class="stage-badge play">${
              this.step === 'pick_bug'
                ? 'STEP 1：誤っている発言をタップ！'
                : this.step === 'pick_fix'
                ? 'STEP 2：正しい訂正を選ぼう！'
                : 'CLEAR ✓'
            }</span>
          </div>
          <h3>💬 テーマ：${sc.topic}</h3>
        </section>

        <div class="chat-thread">${chatHtml}</div>

        ${fixHtml}
        ${this.feedback}
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>('[data-dlg-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.selectScenario(Number(btn.dataset.dlgIdx));
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-line-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.lineIdx);
        const line = sc.lines[idx];
        if (line.isBug) {
          audio.playQuizCorrect();
          this.step = 'pick_fix';
          this.feedback = `<div class="quiz-feedback correct">🎯 誤りの発言を特定！続けて正しい訂正を選ぼう！</div>`;
        } else {
          audio.playQuizWrong();
          this.feedback = `<div class="quiz-feedback wrong">❌ その発言は科学的に正しいです。別の吹き出しをよく読もう！</div>`;
        }
        this.render();
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-fix-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.fixIdx);
        if (idx === sc.correctFixIdx) {
          this.step = 'done';
          this.clearedIds.add(sc.id);
          audio.playStageClear();
          this.feedback = `<div class="quiz-feedback correct">🏆 完全論破！ ${sc.explanation}</div>`;
          this.cb.onScenarioCleared(sc.id);
        } else {
          audio.playQuizWrong();
          this.feedback = `<div class="quiz-feedback wrong">❌ 訂正内容が違います！基本原理を思い出そう。</div>`;
          this.cb.onMistake(`会話文誤り指摘ミス（${sc.topic}）：${sc.explanation}`, sc.subject);
        }
        this.render();
      });
    });
  }
}
