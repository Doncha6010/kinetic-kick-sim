# 開発の引き継ぎ

開始時は [AGENTS.md](../AGENTS.md) と [PROJECT_STATE.md](PROJECT_STATE.md) を読み、最新の対象SHAと分野別の正式仕様を確認する。用件に応じて [要件](REQUIREMENTS.md)、[判断台帳](DECISIONS.md)、[出典索引](SOURCE_INDEX.md) を参照する。

## Foundation 1.0統合後の引き継ぎ

1. [変更履歴](CHANGELOG.md) からPR #12〜15と各段階の成果を確認する。mainへの統合差分は [PR #16](https://github.com/Doncha6010/kinetic-kick-sim/pull/16) で確認できる。
2. [テスト計画](TEST_PLAN.md) から再実行手順・合格範囲・未検証範囲を確認する。統合PRのChecksでHTMLの一致と自動テストの結果を確認する。
3. UI-01は [ロードマップ](ROADMAP.md) の改善課題として引き継ぐ。次の機能開発は運営者の着手判断を待つ。

## 新しいチャットの開始文

「AGENTS.md、docs/PROJECT_STATE.md、関連する正式仕様を読み、対象コミットと未確認事項を明示してください。既存調査を参照し、合意範囲に従って作業してください。」

## 履歴

- [フェーズ1時点の引き継ぎ全文](https://github.com/Doncha6010/kinetic-kick-sim/blob/9b585078e2022a1dba4bef7cc6d12eb77057fb92/docs/HANDOVER.md) に当時のMF/FW延期・役職比較延期・旧v26.3案と、後段の実装済み追記を保存。現行状況と次の段階は [PROJECT_STATE.md](PROJECT_STATE.md) と [ROADMAP.md](ROADMAP.md) を参照。
- v26.2.1には利用者によるスマホ改善の確認記録がある。対象全機能のAndroid/Discord回帰や配信確認は別項目。
- 過去の模擬DOM227チェックの結果は [フェーズ4以前のテスト計画](https://github.com/Doncha6010/kinetic-kick-sim/blob/54e59cf7e90bf80135ae7d8fdb7f64551bd2226e/docs/TEST_PLAN.md)、版ごとの経緯は [CHANGELOG.md](CHANGELOG.md) に記録。
