// custom_quiz_addon.js
// アプリ内から問題を追加・JSONインポート/エクスポート・テスト演習できる拡張モジュール
(function () {
  const CUSTOM_STORAGE_KEY = 'law_breaker_custom_quizzes_v1';

  const STAGE_OPTIONS = [
    { id: 'physics_1', label: '物理 1: 斜方投射と放物運動' },
    { id: 'physics_2', label: '物理 2: 剛体のつり合い・モーメント' },
    { id: 'physics_3', label: '物理 3: 運動量保存則と反発係数' },
    { id: 'physics_4', label: '物理 4: 円運動・万有引力・単振動' },
    { id: 'physics_5', label: '物理 5: 気体の状態変化とP-Vサイクル' },
    { id: 'physics_6', label: '物理 6: 波の干渉とドップラー効果' },
    { id: 'physics_7', label: '物理 7: 光波・レンズとヤングの干渉' },
    { id: 'physics_8', label: '物理 8: コンデンサー回路' },
    { id: 'physics_9', label: '物理 9: 直流回路とキルヒホッフ' },
    { id: 'physics_10', label: '物理 10: ローレンツ力と電磁誘導' },
    { id: 'physics_11', label: '物理 11: 交流回路とRLC共振' },
    { id: 'physics_12', label: '物理 12: 光電効果とボーア模型' },
    { id: 'chem_1', label: '化学 1: 中和滴定バトル' },
    { id: 'chem_2', label: '化学 2: 物質量(mol)と結晶格子' },
    { id: 'chem_3', label: '化学 3: 反応エンタルピー(ΔH)とヘス' },
    { id: 'chem_4', label: '化学 4: 化学平衡と電池・電気分解' },
    { id: 'chem_5', label: '化学 5: 金属イオン系統分離' },
    { id: 'chem_6', label: '化学 6: 気体の製法と捕集法' },
    { id: 'chem_7', label: '化学 7: 有機化合物クラフト・構造決定' },
    { id: 'chem_8', label: '化学 8: 芳香族化合物の分離フロー' },
    { id: 'chem_9', label: '化学 9: 合成・天然高分子パズル' }
  ];

  // law_breaker_quiz_bank.json の stage_id (phys_01 / chem_01) をアプリ内部IDへ正規化
  function normalizeStageId(rawId) {
    if (!rawId || typeof rawId !== 'string') return 'physics_1';
    const trimmed = rawId.trim();
    if (/^phys_0?(\d+)$/.test(trimmed)) {
      return 'physics_' + RegExp.$1;
    }
    if (/^chem_0?(\d+)$/.test(trimmed)) {
      return 'chem_' + RegExp.$1;
    }
    if (STAGE_OPTIONS.some((s) => s.id === trimmed)) return trimmed;
    return 'physics_1';
  }

  function loadCustomQuizzes() {
    try {
      const raw = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomQuizzes(list) {
    try {
      window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('localStorage save failed:', e);
    }
  }

  // 本編の pickQuizForStage から呼び出されるグローバルフック
  window.__getCustomQuizForStage = function (stageId, playCount) {
    const all = loadCustomQuizzes().filter((q) => q.stageId === stageId);
    if (all.length === 0) return null;
    // 3回目以降のプレイ、または奇数回にカスタム問題を混ぜて出題
    const idx = Math.abs(Number(playCount) || 0) % all.length;
    const item = all[idx];
    return {
      title: '追加問題：' + (item.title || getStageLabel(stageId)),
      question: item.question,
      choices: item.choices,
      correctIndex: item.correctIndex,
      correctExplanation: item.explanation || '正解です！',
      wrongExplanation: '正解は「' + (item.choices[item.correctIndex] || '') + '」。' + (item.explanation || ''),
      formulaHint: item.formulaHint || ''
    };
  };

  function getStageLabel(stageId) {
    const found = STAGE_OPTIONS.find((s) => s.id === stageId);
    return found ? found.label : stageId;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // スタイル注入
  const style = document.createElement('style');
  style.textContent = `
    .cq-fab {
      position: fixed;
      bottom: 14px;
      left: 14px;
      z-index: 950;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 9px 15px;
      border-radius: 999px;
      border: 2px solid var(--border-main, #1e293b);
      background: linear-gradient(135deg, #2563eb, #0d9488);
      color: #ffffff;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.25);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .cq-fab:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.35);
    }
    .cq-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2200;
      background: rgba(15, 23, 42, 0.62);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      backdrop-filter: blur(4px);
    }
    .cq-modal {
      width: min(760px, 100%);
      max-height: 90vh;
      overflow-y: auto;
      background: var(--bg-card, #ffffff);
      color: var(--ink-dark, #0f172a);
      border: 2px solid var(--border-main, #1e293b);
      border-radius: 18px;
      padding: 20px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    .cq-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid var(--border-soft, #cbd5e1);
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .cq-header h2 { font-size: 18px; font-weight: 700; }
    .cq-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .cq-tab {
      padding: 7px 14px;
      border-radius: 10px;
      border: 1.5px solid var(--border-soft, #cbd5e1);
      background: var(--bg-panel, #f8fafc);
      color: var(--ink-dark, #0f172a);
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
    .cq-tab.active {
      background: #2563eb;
      color: #ffffff;
      border-color: #1d4ed8;
    }
    .cq-field { margin-bottom: 11px; }
    .cq-field label {
      display: block;
      font-size: 12.5px;
      font-weight: 700;
      margin-bottom: 4px;
      color: var(--ink-mid, #334155);
    }
    .cq-field input, .cq-field select, .cq-field textarea {
      width: 100%;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1.5px solid var(--border-soft, #cbd5e1);
      background: var(--bg-base, #f4f7fb);
      color: var(--ink-dark, #0f172a);
      font-family: inherit;
      font-size: 13.5px;
    }
    .cq-grid2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    @media (max-width: 600px) { .cq-grid2 { grid-template-columns: 1fr; } }
    .cq-btn {
      padding: 9px 16px;
      border-radius: 10px;
      border: none;
      font-weight: 700;
      font-size: 13.5px;
      cursor: pointer;
    }
    .cq-btn-primary { background: #2563eb; color: #fff; }
    .cq-btn-teal { background: #0d9488; color: #fff; }
    .cq-btn-danger { background: #dc2626; color: #fff; padding: 5px 10px; font-size: 12px; }
    .cq-btn-ghost {
      background: var(--bg-panel, #f8fafc);
      color: var(--ink-dark, #0f172a);
      border: 1.5px solid var(--border-soft, #cbd5e1);
    }
    .cq-list-item {
      border: 1.5px solid var(--border-soft, #cbd5e1);
      border-radius: 12px;
      padding: 10px 12px;
      margin-bottom: 10px;
      background: var(--bg-panel, #f8fafc);
    }
    .cq-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: #dbeafe;
      color: #1e40af;
      margin-bottom: 4px;
    }
    .cq-msg {
      margin-top: 8px;
      font-size: 13px;
      font-weight: 700;
      color: #0d9488;
    }
  `;
  document.head.appendChild(style);

  // 常駐ボタン生成
  function mountFab() {
    if (document.getElementById('cq-fab-btn')) return;
    const fab = document.createElement('button');
    fab.id = 'cq-fab-btn';
    fab.className = 'cq-fab';
    fab.type = 'button';
    fab.innerHTML = '＋ 問題追加・管理';
    fab.addEventListener('click', () => openManagerModal('add'));
    document.body.appendChild(fab);
  }

  // JSONインポートパーサー（law_breaker_quiz_bank.json 形式 & 配列形式に対応）
  function parseImportedJson(rawText) {
    const data = JSON.parse(rawText);
    const imported = [];

    if (data && data.subjects && typeof data.subjects === 'object') {
      for (const subjKey of Object.keys(data.subjects)) {
        const stages = data.subjects[subjKey]?.stages || [];
        for (const st of stages) {
          const normId = normalizeStageId(st.stage_id || st.stageId);
          for (const q of st.questions || []) {
            if (!q.question || !Array.isArray(q.choices) || q.choices.length < 2) continue;
            imported.push({
              id: q.id || 'imp_' + Date.now() + '_' + imported.length,
              stageId: normId,
              title: st.stage_name || '',
              question: String(q.question),
              choices: q.choices.map(String),
              correctIndex: Number.isInteger(q.correct_index) ? q.correct_index : (Number.isInteger(q.correctIndex) ? q.correctIndex : 0),
              explanation: String(q.explanation || q.correctExplanation || ''),
              formulaHint: String(q.formulaHint || '')
            });
          }
        }
      }
    } else if (Array.isArray(data)) {
      for (const q of data) {
        if (!q.question || !Array.isArray(q.choices) || q.choices.length < 2) continue;
        imported.push({
          id: q.id || 'imp_' + Date.now() + '_' + imported.length,
          stageId: normalizeStageId(q.stageId || q.stage_id),
          title: String(q.title || ''),
          question: String(q.question),
          choices: q.choices.map(String),
          correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : (Number.isInteger(q.correct_index) ? q.correct_index : 0),
          explanation: String(q.explanation || q.correctExplanation || ''),
          formulaHint: String(q.formulaHint || '')
        });
      }
    } else {
      throw new Error('対応していないJSON形式です。');
    }
    return imported;
  }

  function openManagerModal(initialTab = 'add') {
    const existing = document.getElementById('cq-backdrop');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'cq-backdrop';
    backdrop.className = 'cq-backdrop';

    let currentTab = initialTab;

    function render() {
      const list = loadCustomQuizzes();
      const stageOptsHtml = STAGE_OPTIONS.map(
        (s) => `<option value="${s.id}">${escapeHtml(s.label)}</option>`
      ).join('');

      let bodyHtml = '';
      if (currentTab === 'add') {
        bodyHtml = `
          <form id="cq-add-form">
            <div class="cq-field">
              <label>対象ステージ（登録した問題は本編ステージクリア時にも出題されます）</label>
              <select id="cq-stage">${stageOptsHtml}</select>
            </div>
            <div class="cq-field">
              <label>問題文</label>
              <textarea id="cq-question" rows="2" required placeholder="例：初速 19.6 m/s、仰角 30° で投げた物体が最高点に達する時間は？"></textarea>
            </div>
            <div class="cq-grid2">
              <div class="cq-field"><label>選択肢 A（必須）</label><input id="cq-c0" required placeholder="例：1.0 s"></div>
              <div class="cq-field"><label>選択肢 B（必須）</label><input id="cq-c1" required placeholder="例：1.4 s"></div>
              <div class="cq-field"><label>選択肢 C（必須）</label><input id="cq-c2" required placeholder="例：2.0 s"></div>
              <div class="cq-field"><label>選択肢 D（任意・空欄なら3択）</label><input id="cq-c3" placeholder="例：4.9 s"></div>
            </div>
            <div class="cq-grid2">
              <div class="cq-field">
                <label>正解の選択肢</label>
                <select id="cq-correct">
                  <option value="0">選択肢 A</option>
                  <option value="1">選択肢 B</option>
                  <option value="2">選択肢 C</option>
                  <option value="3">選択肢 D</option>
                </select>
              </div>
              <div class="cq-field">
                <label>公式・ヒント（任意）</label>
                <input id="cq-hint" placeholder="例：v_y = v0 sinθ - gt">
              </div>
            </div>
            <div class="cq-field">
              <label>1行解説</label>
              <input id="cq-exp" required placeholder="例：鉛直初速度 9.8 m/s より t = 9.8 / 9.8 = 1.0 s です。">
            </div>
            <div style="display:flex; gap:10px; align-items:center;">
              <button type="submit" class="cq-btn cq-btn-primary">問題を保存する</button>
              <span id="cq-status" class="cq-msg"></span>
            </div>
          </form>
        `;
      } else if (currentTab === 'list') {
        const itemsHtml =
          list.length === 0
            ? '<p style="color:var(--ink-muted); font-size:13.5px;">まだ追加された問題はありません。「＋ 新規作成」または「JSON取込」から追加できます。</p>'
            : list
                .map(
                  (item, idx) => `
                  <div class="cq-list-item">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                      <div>
                        <span class="cq-badge">${escapeHtml(getStageLabel(item.stageId))}</span>
                        <div style="font-weight:700; font-size:14px; margin-bottom:4px;">${escapeHtml(item.question)}</div>
                        <div style="font-size:12px; color:var(--ink-mid);">正解: ${escapeHtml(item.choices[item.correctIndex] || '')} ／ ${escapeHtml(item.explanation)}</div>
                      </div>
                      <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button type="button" class="cq-btn cq-btn-teal" style="padding:5px 10px; font-size:12px;" data-play-idx="${idx}">解く</button>
                        <button type="button" class="cq-btn cq-btn-danger" data-del-idx="${idx}">削除</button>
                      </div>
                    </div>
                  </div>
                `
                )
                .join('');
        bodyHtml = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span style="font-size:13px; font-weight:700;">登録済み：${list.length} 問</span>
            <div style="display:flex; gap:8px;">
              ${list.length > 0 ? '<button type="button" id="cq-play-random" class="cq-btn cq-btn-teal" style="padding:6px 12px; font-size:12px;">追加問題からランダム演習</button>' : ''}
              ${list.length > 0 ? '<button type="button" id="cq-clear-all" class="cq-btn cq-btn-danger">全削除</button>' : ''}
            </div>
          </div>
          <div>${itemsHtml}</div>
        `;
      } else if (currentTab === 'json') {
        bodyHtml = `
          <div class="cq-field">
            <label>JSONファイルから読み込む（law_breaker_quiz_bank.json 等に対応）</label>
            <input type="file" id="cq-file-input" accept=".json,application/json">
          </div>
          <div class="cq-field">
            <label>またはJSONテキストを直接貼り付け</label>
            <textarea id="cq-json-text" rows="7" placeholder='{"subjects":{"physics":{"stages":[...]}}}'></textarea>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <button type="button" id="cq-import-btn" class="cq-btn cq-btn-primary">JSONを取り込む</button>
            <button type="button" id="cq-load-sample-btn" class="cq-btn cq-btn-teal">同梱42問バンクを読み込む</button>
            <button type="button" id="cq-export-btn" class="cq-btn cq-btn-ghost">現在の追加問題をJSON書き出し</button>
            <span id="cq-json-status" class="cq-msg"></span>
          </div>
        `;
      }

      backdrop.innerHTML = `
        <div class="cq-modal">
          <div class="cq-header">
            <h2>📝 カスタム問題追加・問題バンク管理</h2>
            <button type="button" id="cq-close-btn" class="cq-btn cq-btn-ghost" style="padding:5px 12px;">閉じる ✕</button>
          </div>
          <div class="cq-tabs">
            <button type="button" class="cq-tab ${currentTab === 'add' ? 'active' : ''}" data-tab="add">＋ 新規作成</button>
            <button type="button" class="cq-tab ${currentTab === 'list' ? 'active' : ''}" data-tab="list">📋 一覧・演習 (${list.length})</button>
            <button type="button" class="cq-tab ${currentTab === 'json' ? 'active' : ''}" data-tab="json">📥 JSON取込・書出</button>
          </div>
          ${bodyHtml}
        </div>
      `;

      backdrop.querySelector('#cq-close-btn').addEventListener('click', () => backdrop.remove());
      backdrop.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentTab = btn.getAttribute('data-tab');
          render();
        });
      });

      if (currentTab === 'add') {
        const form = backdrop.querySelector('#cq-add-form');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const stageId = backdrop.querySelector('#cq-stage').value;
          const question = backdrop.querySelector('#cq-question').value.trim();
          const c0 = backdrop.querySelector('#cq-c0').value.trim();
          const c1 = backdrop.querySelector('#cq-c1').value.trim();
          const c2 = backdrop.querySelector('#cq-c2').value.trim();
          const c3 = backdrop.querySelector('#cq-c3').value.trim();
          const choices = c3 ? [c0, c1, c2, c3] : [c0, c1, c2];
          let correctIndex = parseInt(backdrop.querySelector('#cq-correct').value, 10) || 0;
          if (correctIndex >= choices.length) correctIndex = 0;
          const formulaHint = backdrop.querySelector('#cq-hint').value.trim();
          const explanation = backdrop.querySelector('#cq-exp').value.trim();

          const current = loadCustomQuizzes();
          current.push({
            id: 'custom_' + Date.now(),
            stageId,
            title: getStageLabel(stageId),
            question,
            choices,
            correctIndex,
            explanation,
            formulaHint
          });
          saveCustomQuizzes(current);
          form.reset();
          const st = backdrop.querySelector('#cq-status');
          if (st) st.textContent = '✅ 追加しました！（現在 ' + current.length + ' 問）';
          const listTab = backdrop.querySelector('[data-tab="list"]');
          if (listTab) listTab.textContent = '📋 一覧・演習 (' + current.length + ')';
        });
      }

      if (currentTab === 'list') {
        backdrop.querySelectorAll('[data-del-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-del-idx'), 10);
            const cur = loadCustomQuizzes();
            cur.splice(idx, 1);
            saveCustomQuizzes(cur);
            render();
          });
        });
        backdrop.querySelectorAll('[data-play-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-play-idx'), 10);
            const cur = loadCustomQuizzes();
            if (cur[idx]) openQuickPlayModal(cur[idx]);
          });
        });
        const randBtn = backdrop.querySelector('#cq-play-random');
        if (randBtn) {
          randBtn.addEventListener('click', () => {
            const cur = loadCustomQuizzes();
            if (cur.length > 0) {
              openQuickPlayModal(cur[Math.floor(Math.random() * cur.length)]);
            }
          });
        }
        const clearBtn = backdrop.querySelector('#cq-clear-all');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            if (window.confirm('追加したカスタム問題をすべて削除しますか？')) {
              saveCustomQuizzes([]);
              render();
            }
          });
        }
      }

      if (currentTab === 'json') {
        const fileInput = backdrop.querySelector('#cq-file-input');
        const textArea = backdrop.querySelector('#cq-json-text');
        const statusEl = backdrop.querySelector('#cq-json-status');

        fileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            textArea.value = String(reader.result || '');
          };
          reader.readAsText(file, 'UTF-8');
        });

        backdrop.querySelector('#cq-import-btn').addEventListener('click', () => {
          try {
            const imported = parseImportedJson(textArea.value);
            if (imported.length === 0) throw new Error('有効な問題が見つかりませんでした。');
            const cur = loadCustomQuizzes();
            const merged = cur.concat(imported);
            saveCustomQuizzes(merged);
            statusEl.style.color = '#0d9488';
            statusEl.textContent = '✅ ' + imported.length + ' 問を取り込みました！（合計 ' + merged.length + ' 問）';
            const listTab = backdrop.querySelector('[data-tab="list"]');
            if (listTab) listTab.textContent = '📋 一覧・演習 (' + merged.length + ')';
          } catch (err) {
            statusEl.style.color = '#dc2626';
            statusEl.textContent = '❌ エラー: ' + err.message;
          }
        });

        backdrop.querySelector('#cq-load-sample-btn').addEventListener('click', async () => {
          try {
            const res = await fetch('./data/law_breaker_quiz_bank.json');
            if (!res.ok) throw new Error('data/law_breaker_quiz_bank.json が見つかりません');
            const text = await res.text();
            const imported = parseImportedJson(text);
            const cur = loadCustomQuizzes();
            const merged = cur.concat(imported);
            saveCustomQuizzes(merged);
            statusEl.style.color = '#0d9488';
            statusEl.textContent = '✅ 同梱42問バンクを取り込みました！（合計 ' + merged.length + ' 問）';
            const listTab = backdrop.querySelector('[data-tab="list"]');
            if (listTab) listTab.textContent = '📋 一覧・演習 (' + merged.length + ')';
          } catch (err) {
            statusEl.style.color = '#dc2626';
            statusEl.textContent = '❌ エラー: ' + err.message;
          }
        });

        backdrop.querySelector('#cq-export-btn').addEventListener('click', () => {
          const cur = loadCustomQuizzes();
          const blob = new Blob([JSON.stringify(cur, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'custom_quizzes_export.json';
          a.click();
          URL.revokeObjectURL(url);
        });
      }
    }

    document.body.appendChild(backdrop);
    render();
  }

  function openQuickPlayModal(item) {
    const playDrop = document.createElement('div');
    playDrop.className = 'cq-backdrop';
    playDrop.style.zIndex = '2300';
    playDrop.innerHTML = `
      <div class="cq-modal" style="max-width:560px;">
        <div class="cq-header">
          <h2>🎯 追加問題テスト：${escapeHtml(getStageLabel(item.stageId))}</h2>
          <button type="button" id="cqp-close" class="cq-btn cq-btn-ghost" style="padding:4px 10px;">✕</button>
        </div>
        <div style="font-size:15px; font-weight:700; margin-bottom:14px; line-height:1.5;">${escapeHtml(item.question)}</div>
        <div id="cqp-choices" style="display:flex; flex-direction:column; gap:8px;">
          ${item.choices
            .map(
              (c, i) =>
                `<button type="button" class="cq-btn cq-btn-ghost" style="text-align:left; padding:10px 14px;" data-ans="${i}">${escapeHtml(c)}</button>`
            )
            .join('')}
        </div>
        <div id="cqp-result" style="margin-top:14px; font-size:13.5px; font-weight:700;"></div>
      </div>
    `;
    document.body.appendChild(playDrop);
    playDrop.querySelector('#cqp-close').addEventListener('click', () => playDrop.remove());

    const btns = playDrop.querySelectorAll('[data-ans]');
    const resEl = playDrop.querySelector('#cqp-result');
    btns.forEach((b) => {
      b.addEventListener('click', () => {
        const picked = parseInt(b.getAttribute('data-ans'), 10);
        const ok = picked === item.correctIndex;
        btns.forEach((btn, idx) => {
          btn.disabled = true;
          if (idx === item.correctIndex) {
            btn.style.background = '#dcfce7';
            btn.style.borderColor = '#16a34a';
            btn.style.color = '#14532d';
          } else if (idx === picked && !ok) {
            btn.style.background = '#fee2e2';
            btn.style.borderColor = '#dc2626';
            btn.style.color = '#7f1d1d';
          }
        });
        resEl.style.color = ok ? '#16a34a' : '#dc2626';
        resEl.textContent = (ok ? '⭕ 正解！ ' : '❌ 不正解… ') + (item.explanation || '') + (item.formulaHint ? ' [' + item.formulaHint + ']' : '');
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountFab);
  } else {
    mountFab();
  }
})();
