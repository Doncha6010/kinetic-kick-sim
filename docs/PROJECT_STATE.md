# 現在地 — Project Foundation 1.0

2026-12-02時点。当時の安定版は v26.3.1、Foundationの実装基準は [main の固定コミット](https://github.com/Doncha6010/kinetic-kick-sim/tree/6fb5dc3f560d2809ed10e40de3d94e576bc851fd)。Foundation 1.0の4段階は [PR #16](https://github.com/Doncha6010/kinetic-kick-sim/pull/16) でmainへ統合済み。統合コミットは `75e9eb76c0ef1880598b9a0dd422dd0e79312c6e`。各段階のPRと成果は [CHANGELOG.md](CHANGELOG.md) を参照。この文書は現在地の入口。タスク開始時に最新の参照を確認する。

## 実装済み

| ページ | 現行機能 |
|---|---|
| [index.html](../index.html) | GK/MF/FWの比較表・単体レーダー・詳細、役職攻略、CT/コンボの絞り込み、3v3/4v4の編成・敵味方診断、チーム振り分け・共有、アラート、ボードへの転送。v26.3.1でAndroidのフィードバックに基づき比較UIを改善し、起動時に必要なチーム状態の宣言を復元 |
| [tactical-board.html](../tactical-board.html) | SVGコート、配置、矢印と向き、3枠のスキル範囲、拡大・回転、2D壁反射、JSON/SVG出力。機能・レイアウト基準はv26.2.1、表示版はv26.3 |
| [stats.html](../stats.html) | 8必須列のCSVをブラウザ内で集計。実人数で形式を判定し、日時で試合をまとめ、勝敗と重複を確認。OGは未参照 |

GKは合意済みの定性8軸（4役職）。MF/FWは試用了承済みの定性8軸（112項目、うち推定53）。v26.4の編成診断は研究に基づく定性診断。旧版の加重モデルとプリセットは廃止。合意済み評価・暫定評価・推定の区分は [EVALUATION.md](EVALUATION.md) と [FIELD_RESEARCH.md](FIELD_RESEARCH.md) を参照。

## 正式な参照先

| 確認したいこと | 正本・参照先 |
|---|---|
| 現在地・次の段階 | この文書、次期作業の順序は [ROADMAP.md](ROADMAP.md) |
| 有効な要件と保護対象 | [REQUIREMENTS.md](REQUIREMENTS.md) |
| 仕様を選んだ理由と証拠の範囲 | [DECISIONS.md](DECISIONS.md)、[SOURCE_INDEX.md](SOURCE_INDEX.md) |
| ゲームルール・CT・コート | [GAME_SPEC.md](GAME_SPEC.md)。実測・画像近似・未測定の区分も参照 |
| 攻略と研究本文 | [GK_GROWTH.md](GK_GROWTH.md)、[FIELD_RESEARCH.md](FIELD_RESEARCH.md)、定性的な戦術背景は [TACTICS.md](TACTICS.md) |
| 評価値・編成計算 | GK値・編成式は [EVALUATION.md](EVALUATION.md)。MF/FWの値・確度・根拠は [FIELD_RESEARCH.md](FIELD_RESEARCH.md)。EVALUATIONのフィールド表は照合用。実装済み処理の確認は基準SHAのHTML |
| 保存・データ契約 | [SYSTEM_SPEC.md](SYSTEM_SPEC.md)。ロガーと提示GASの照合証跡は [DATA_CONTRACT_AUDIT.md](DATA_CONTRACT_AUDIT.md) |
| 現行UI・検証 | [UI_GUIDELINES.md](UI_GUIDELINES.md)、[TEST_PLAN.md](TEST_PLAN.md)。画像資料と候補は [DESIGN_BASELINE.md](DESIGN_BASELINE.md) |
| 変更履歴・旧判断 | [CHANGELOG.md](CHANGELOG.md)、[HISTORICAL_RECONCILIATION.md](HISTORICAL_RECONCILIATION.md) |

仕様とコードの食い違いは、両方の参照と影響を記録して運営者と確認する。試用・推定・旧仕様・未確認の扱いは [REQUIREMENTS.md](REQUIREMENTS.md) を参照。

## 次の作業と未確認事項

- 運営者の承認を受け、監査・知識基盤・共同レビュー・自動テストをコミット履歴ごとmainへ統合した。HTML3件はv26.3.1と一致。[統合PRのCI](https://github.com/Doncha6010/kinetic-kick-sim/actions/runs/46897347436) は成功。配信の確認結果はCIと区別する。
- 共同レビューは [依頼テンプレート](REVIEW_REQUEST.md) から開始する。Codexが差分と確認結果を整理し、ChatGPTが仕様、[Gemini](../GEMINI.md) がUIを確認する。運営者は共有内容と、仕様変更・統合・公開の可否を判断する。指摘の採否と確認結果は [レビュー記録](REVIEW_LOG.md) を参照。
- v26.4は基本仕様10項目、統合UI、既存GK4役職限定を承認済み。[正式仕様](V26_4_SPEC.md)・[研究台帳](V26_4_RESEARCH_LEDGER.md)・[受け入れ条件](V26_4_ACCEPTANCE.md) を運営者が最終承認済み。実装の統合・公開は運営者承認済み。v27の統計は旧8列／新9列、OG不明と0、負得点、分単位の日時衝突を扱う。現行の日時シリアル値の表示変換は実装済み。
- フェーズ4の基準結果は静的8件・Chromiumの操作20件が成功、既知の失敗1件、想定外の失敗0件。主要画面の起動、比較、編成、転送、保存復元、合成CSVをカバーする。矢印・反射など未自動化の機能、Android Chrome・Discord実機、他ブラウザ、公開配信は未検証。[TEST_PLAN.md](TEST_PLAN.md) に対応表と実行手順を記録した。監査で示した入力処理の安全性レビューも未完了。
- **UI-01** は360×800で戦術ボードの射程入力が初期画面に収まらない既知課題。スクロール後の操作と保存は確認済み。改善は別作業として扱う。
- ロガー原本と提示GAS、Excelエクスポートは既存監査で照合済み。ライブSheetsの式・列・権限、実デプロイとの一致、記録成功、重複制御の実環境挙動は未確認。
- コート測定・概略図・SVG実装は実施済み。再提出・再測定はFoundationの前提から外す。未測定の射程・CT短縮条件、ゲーム更新時の差、過去分析の完全再現は未確認として保持する。

課題の詳細は [FOUNDATION_AUDIT.md](FOUNDATION_AUDIT.md) の AUD-01〜15 と後段の追補を参照。

## v26.4 正式リリース

[PR #19](https://github.com/Doncha6010/kinetic-kick-sim/pull/19) で編成刷新と対策ボタン配置を正式採用。正式版はmainを配信元とする [GitHub Pages](https://doncha6010.github.io/kinetic-kick-sim/) を参照。[正式仕様](V26_4_SPEC.md)・[研究IDの対応](V26_4_IMPLEMENTATION_MAP.md)・[検証結果](V26_4_VERIFICATION.md) を参照。

Android・Discord実機と、AC264-E03・U02〜U06のうち残る実機操作は未確認。既知のUI-01を維持。利用時に見つかった問題はv26.4.xの修正候補として記録する。

### v26.4.1 リリース候補

[PR #20](https://github.com/Doncha6010/kinetic-kick-sim/pull/20) は運営者の公開承認待ち。現在の公開版はv26.4。連携ラインの識別性などは実際の利用後に改善を判断する。

添付の「コート直結・ワンタップ試行錯誤スタジオ」を参考に、コートの選手枠と常設の役職パレットを接続。空き枠を埋めると次の空き枠へ進み、入力済みの役職変更では対象枠を維持する。A/Bはページ内で味方編成を一時保存し、人数・役職・ポジション・モードと研究に基づく特徴の違いを表示する。正式診断・評価の参照元はv26.4と共通。

試用は対象ブランチで `node tests/server.mjs` を起動し、[通常画面](http://127.0.0.1:4173/index.html) または [小窓の再現画面](http://127.0.0.1:4173/frame-formation) から「編成シミュ」を開く。Android・Discord実機は別途確認。
