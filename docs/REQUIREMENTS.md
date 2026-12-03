# 現行の要求仕様

適用基準は [PROJECT_STATE.md](PROJECT_STATE.md) の v26.3.1。表の要件IDをPRと検証結果で使用する。詳細仕様と値は参照先で管理する。

| ID | 区分 | 現行要件 | 詳細・根拠 |
|---|---|---|---|
| REQ-CORE-01 | 構成 | 現行の3つの静的HTMLを起動でき、共通ナビの7入口と直接遷移を維持する。ロガーは別系統の単一HTML | [SYSTEM_SPEC](SYSTEM_SPEC.md)、SRC-CODE-2631 |
| REQ-CORE-02 | 公開 | 全HTMLで noindex/nofollow を維持する。個人情報・個人メタ詳細・生戦績・非公開画像や接続情報を追加公開しない。公開範囲とアクセス権は別途確認する | [AGENTS](../AGENTS.md)、DEC-006 |
| REQ-EVAL-01 | 保護 | 合意済みGK8軸を維持し、試用中のMF/FW評価・推定フラグ・研究根拠・攻略本文の変更には別途合意を得る | [EVALUATION](EVALUATION.md)、[FIELD_RESEARCH](FIELD_RESEARCH.md)、[GK_GROWTH](GK_GROWTH.md)、DEC-002 |
| REQ-EVAL-02 | 保護 | v26.3.1の実装はGK8軸＋フィールド旧5軸の加重指標（DEC-003）。次期v26.4は旧編成指標を画面から撤去し、GKとMF/FWの8軸を分けて表示し、条件付きの定性診断を優先する（DEC-011、V264-03/04）。好きな役職を活かす方針と、推奨味方編成・総合順位・Tier・根拠のない勝率予測・個人メタ変更を対象外とする方針は継続 | [現行式](EVALUATION.md)、[次期仕様](V26_4_SPEC.md)、DEC-001・003・011 |
| REQ-FUNC-01 | 機能 | 役職比較・詳細・攻略・CT/コンボ絞り込みと、3v3/4v4の敵味方編成比較を維持する | SRC-CODE-2631、[UI_GUIDELINES](UI_GUIDELINES.md) |
| REQ-FUNC-02 | 機能 | 手動赤青割当、振り分け3方式、共有・復元、事前と試合中のアラートを維持する。結果を画面内で確認・再振り分けできる | SRC-CODE-2631、HIST-01〜06 |
| REQ-FUNC-03 | 機能 | 戦術ボードの配置・矢印・向き、範囲表示、拡大と回転、平面反射・得点線停止、JSON/SVG出力を維持する | [GAME_SPEC](GAME_SPEC.md)、[SYSTEM_SPEC](SYSTEM_SPEC.md)、DEC-005 |
| REQ-DATA-01 | 互換性 | アプリとロガーの保存キー、戦術JSON v1/v2の読込、選手別設定と共通スキル設定の分離を維持する | [SYSTEM_SPEC](SYSTEM_SPEC.md)、DEC-006 |
| REQ-DATA-02 | 互換性 | 編成の匿名転送と同人数3v3/4v4のチーム転送を維持する。受信側で一時データを消費し、置換前に確認する。名前をURLに含めない | [SYSTEM_SPEC](SYSTEM_SPEC.md)、SRC-CODE-2631 |
| REQ-DATA-03 | 互換性 | ロガーの9列TSV、9列の並び、POSTのContent-Typeとペイロード、旧保存状態の互換を維持する | [SYSTEM_SPEC](SYSTEM_SPEC.md)、SRC-LOGGER-006、SRC-GAS-001 |
| REQ-DATA-04 | 機能・互換性 | 統計は8必須列のローカル読込、実人数判定、勝敗優先、得点の欠損・負値の区別を維持する。個人別表示・CSV送信・永続保存は行わない | [SYSTEM_SPEC](SYSTEM_SPEC.md)、DEC-004 |
| REQ-UI-01 | UI | 共通ナビ・小窓・既存配色を維持し、選択状態と推定を色以外でも示す。狭幅でも表・設定・主要操作に到達できることを確認する | [UI_GUIDELINES](UI_GUIDELINES.md)、DEC-007 |
| REQ-QA-01 | 検証 | 構文・模擬DOM・ブラウザ・Android/Discord実機・配信の検証結果を区別する。文書のみの変更では3HTMLのblob SHAを比較する | [TEST_PLAN](TEST_PLAN.md)、DEC-008 |

確定は運営者の合意を確認できる仕様。暫定は試用や設計上の仮定として採用したもの。推定は根拠不足を明示した補完値。旧仕様は当時の記録。未確認は証拠不足または適用範囲が未検証の事項。実装済みはコードで確認した状態を指し、ゲーム実測や全件合格の証明は別に記録する。

判断IDは [DECISIONS.md](DECISIONS.md)、出典IDと既存HISTの参照は [SOURCE_INDEX.md](SOURCE_INDEX.md)。

## 次期版 v26.4（未実装）

編成画面の要件 V264-01〜09 は [正式仕様](V26_4_SPEC.md)、受け入れ条件 AC264-* は [受け入れ条件](V26_4_ACCEPTANCE.md) を参照。上表の現行版要件を置き換える範囲は編成刷新に限る。
