# 出典索引

出典IDは監査にあるものを引き継ぎ、未採番の資料に追加した。非公開原資料の保管先や原文は運営者の管理下に置く。確認範囲は過去の監査・記録を含み、追加照合の有無は各PRで報告する。

| ID | 出典 | 確認範囲と不足情報 |
|---|---|---|
| SRC-CODE-2631 | [v26.3.1の3HTML](https://github.com/Doncha6010/kinetic-kick-sim/tree/6fb5dc3f560d2809ed10e40de3d94e576bc851fd)、[PR #11](https://github.com/Doncha6010/kinetic-kick-sim/pull/11) | 実装、起動修正、評価・契約の比較基準。全機能の実機・配信は未確認 |
| SRC-CODE-2630 | [v26.3](https://github.com/Doncha6010/kinetic-kick-sim/tree/fd68511f6c7392bc695cafec9b5421872804614d) | フィールド評価・攻略の導入版。現行比較UIは2631を参照 |
| SRC-CODE-2621 | [v26.2.1のボード](https://github.com/Doncha6010/kinetic-kick-sim/blob/a9e53414797cfa4c6b4cb0f0897aa484e448715b/tactical-board.html) | ボード機能・レイアウトの比較基準。後続の版表記・ナビ差は監査参照 |
| SRC-CODE-021 | [v21 index](https://github.com/Doncha6010/kinetic-kick-sim/blob/4497029c10cf52999fe5bfbab5bba99557487685/index.html) | 歴史照合用。初期会話の意図は一部未確認 |
| SRC-CODE-022 | [v22 index](https://github.com/Doncha6010/kinetic-kick-sim/blob/57f46934470b7b3fb0c42e4acf2f0337e79530d3/index.html) | 旧外観と操作の参照。リンク追加後などの版は監査の復元表を参照 |
| SRC-SPEC-001 | [EVALUATION](EVALUATION.md)、[FIELD_RESEARCH](FIELD_RESEARCH.md)、[GK_GROWTH](GK_GROWTH.md)、[TACTICS](TACTICS.md) | 評価と攻略の根拠。GKの合意値とMF/FWの試用・推定を区別。公式性能や成功率の測定資料は未取得 |
| SRC-COURT-001 | [GAME_SPEC](GAME_SPEC.md)、[監査の追補](FOUNDATION_AUDIT.md) | 利用者測定、画像近似、概略図、SVG実装を記録済み。元画像の細かな対応、未測定項目、ゲーム更新時点は要確認 |
| SRC-AUD-001 | [FOUNDATION_AUDIT](FOUNDATION_AUDIT.md)、[監査PR #12](https://github.com/Doncha6010/kinetic-kick-sim/pull/12) | AUD-01〜15。原資料の状態は後段の追補まで参照 |
| SRC-AUD-002 | [DATA_CONTRACT_AUDIT](DATA_CONTRACT_AUDIT.md) | DATA-01〜06。ロガー原本と提示GASを照合。実デプロイ・本番送信は未確認 |
| SRC-AUD-003 | [SHEET_AUDIT](SHEET_AUDIT.md) | SHEET-01〜06。Excelエクスポートを確認。ライブSheetsとは確認範囲が異なる |
| SRC-AUD-004 | [DESIGN_BASELINE](DESIGN_BASELINE.md) | UI-A01〜07。現行コードと静止画の対応、改善候補 |
| SRC-AUD-005 | [HISTORICAL_RECONCILIATION](HISTORICAL_RECONCILIATION.md) | HIST-01〜19。旧判断、置換・撤回、未確定の研究候補を追跡 |
| SRC-HIST-001 | Geminiの初期開発知識復元レポート（非公開、SRC-AUD-005に要約） | v18〜v22の一部を二次資料として照合。v1〜17、v19〜20の会話と初期原文は未取得 |
| SRC-LOGGER-006 | ロガーv6原本（非公開、SRC-AUD-002に要約） | 9列、保存状態、署名、送信処理を監査で照合 |
| SRC-GAS-001 | 提示された doPost ソース（非公開、SRC-AUD-002に要約） | コード全文を監査で照合。デプロイ版・実権限・実書込は未確認 |
| SRC-GOOGLE-CACHE | [Google Apps Script CacheServiceの仕様](https://developers.google.com/apps-script/reference/cache/cache?hl=ja) | キー上限と期限前消失の説明。実デプロイの境界挙動は未確認 |
| SRC-SHEET-003 | 戦績管理v3のExcelエクスポート（非公開、SRC-AUD-003に要約） | 保存値と式を照合。ライブの式・範囲・権限は未確認 |
| SRC-CSV-001 | 旧8列CSV 2世代（非公開、SRC-AUD-001に要約） | **過去の分析結果の参照**はフェーズ1監査の要約に基づく。**監査上の実施記録**として、フェーズ1監査の第5節には旧8列CSV 2世代の日時グループ・両チーム人数・勝敗の基本集計を原本から再計算したと記載されている。**独立した検証証拠**として実行ログ・検証コード・出力の照合は未確認。フェーズ2・3での独立再実行、個別の戦術分析と過去の全結果の再現も未確認。既存資料の再提出は不要 |
| SRC-UI-001〜008 | 利用者提供の横長画像8枚（非公開、SRC-AUD-004に要約） | 静止画の外観。正確な撮影SHA・端末・viewport・操作結果は未確認 |
| SRC-USER-001 | [試用了承とAndroidフィードバックの記録](https://github.com/Doncha6010/kinetic-kick-sim/blob/9b585078e2022a1dba4bef7cc6d12eb77057fb92/docs/HANDOVER.md) | MF/FW暫定値の試用とUI改善の根拠。現行全機能・全画面の承認範囲は未確認 |
| SRC-USER-002 | フェーズ2の作業依頼・前回移行方針の了承（2026-12-02、作業会話） | 文書整備とフェーズ2レビューPRの範囲。機能開発、フェーズ3・4、統合への着手は別途判断 |

## v26.4の出典

SRC-V264-U01〜U08（聞き取り）、SRC-V264-D01〜D02（承認とUIレビュー）、SRC-V264-H01（設計相談）の各出典と確認限界は [戦術研究台帳の出典索引](V26_4_RESEARCH_LEDGER.md#2-出典索引) を正本とする。原会話・非公開画像は収録していない。
