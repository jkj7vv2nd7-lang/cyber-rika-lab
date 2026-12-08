# LAW BREAKER（サイバー理科ラボ）

日本の理系大学受験生（令和9年度／2027年度・新課程入試対応）向けの、物理・化学インタラクティブ学習ゲームです。公式を丸暗記するのではなく、物理法則や化学反応そのものを操作してギミックを突破し、直後の立式・実験考察クイズで得点力を定着させます。

## 主な特徴と収録範囲

- **物理ルート（全12ステージ）**: 斜方投射・剛体のモーメント・運動量保存と反発係数・円運動と単振動・熱力学P-Vサイクル・波の干渉とドップラー効果・レンズとヤングの干渉・コンデンサー・直流回路とキルヒホッフ・ローレンツ力と電磁誘導・交流とRLC共振・光電効果とボーア模型
- **化学ルート（全9ステージ）**: 中和滴定・結晶格子とmol・反応エンタルピー（ΔH表記統一）・化学平衡と電池電気分解・金属イオン系統分離・気体の製法と捕集法・有機構造決定クラフト・芳香族分離・合成/天然高分子（等電点）
- **入試実践モード**: 共通テスト実験グラフ考察、60秒タイムアタック、記述ステップビルド、単位次元解析、会話文誤り指摘、物理×化学融合ボス、マークシート入力切替
- **問題追加＆バンク管理機能（拡張実装）**: 画面左下の「＋ 問題追加・管理」ボタンから、いつでも新規4択問題の作成・JSON一括取込（`data/law_breaker_quiz_bank.json` 同梱）・書き出しが可能

## ファイル構成

```text
cyber-rika-lab/
├── index.html                   # エントリーポイント
├── dist/bundle.js               # アプリ本体バンドル
├── custom_quiz_addon.js         # カスタム問題追加・JSON管理アドオン
├── data/
│   └── law_breaker_quiz_bank.json # 42問収録の標準問題バンクJSON
├── assets/fonts/                # 同梱フォント
├── src/                         # TypeScriptソース一式
├── README.md                    # 本ファイル
├── MANUAL.md                    # 操作説明書
├── .nojekyll                    # GitHub Pages用設定
└── LICENSES.txt
```

## GitHub Pages へのデプロイ手順

1. GitHub上で新しいリポジトリ（例：`cyber-rika-lab`）を作成します。
2. このフォルダ内のすべてのファイル（`.nojekyll` を含む）をリポジトリのルートへアップロード、または `git push` します。
   ```bash
   git init
   git add .
   git commit -m "Deploy LAW BREAKER (cyber-rika-lab)"
   git branch -M main
   git remote add origin https://github.com/<あなたのユーザー名>/cyber-rika-lab.git
   git push -u origin main
   ```
3. リポジトリの **Settings → Pages** を開き、Source を **Deploy from a branch**、Branch を **main / (root)** に設定して **Save** をクリックします。
4. 数分後に `https://<あなたのユーザー名>.github.io/cyber-rika-lab/` で公開されます。

## ローカルでの動作確認方法

ブラウザのセキュリティ制限（CORS）により、`index.html` の直接ダブルクリックでは外部JSON読み込み機能が動作しません。ローカルで確認する場合は、フォルダ内で簡易HTTPサーバーを起動してください。

```bash
python3 -m http.server 8000
```

起動後、ブラウザで `http://localhost:8000` にアクセスしてください。
