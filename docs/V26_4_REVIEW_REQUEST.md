# v26.4 実装の共同レビュー依頼

基準 main `19123a8e72e21bcbbd6fc5bda7242586eec9e8a5`。変更後SHAとCIはこの文書が入った実装PRを参照。アプリ差分はindex.htmlの編成画面・関連CSSとスクリプト。名前付き転送とは別に、匿名 `formation` の契約を継続する。

- **ChatGPT** — [正式仕様](V26_4_SPEC.md)、[研究対応](V26_4_IMPLEMENTATION_MAP.md)、[検証表](V26_4_VERIFICATION.md) を参照。モード状態遷移、根拠と確度の表示、枠の重複抑止、GK／MF・FWの分離、匿名転送を確認してください。
- **Gemini** — PC 1440×900、320×640、360×800、390×844、短いiframe（800×450の外枠）で、味方の編集→相手部分入力→詳細→再編集を比較してください。小窓、編集フォーカス、FAB、根拠の読みやすさを確認してください。添付する場合は合成データの画面のみ使用します。
- **運営者** — [検証表](V26_4_VERIFICATION.md) の未実施項目とUI-01を確認し、Android・Discord実機の確認と統合・公開を別途判断してください。

指摘には対象SHA、要件またはAC264 ID、見た条件と未確認事項を添え、[レビュー記録](REVIEW_LOG.md) に記録してください。


## 実装候補の起動・画面資料

[PR #19](https://github.com/Doncha6010/kinetic-kick-sim/pull/19) の最新HEADを確認し、そのSHAをチェックアウトする。Node.js 24.22.3でリポジトリのルートから `node tests/server.mjs` を実行。PCは `http://127.0.0.1:4173/index.html#tab-party`、短いiframeは `http://127.0.0.1:4173/frame-formation` を開いて「編成シミュ」を選ぶ。テストサーバーのメンバー一覧は合成データに差し替わる。

PRのActions実行ページから **v26-4-ui-review** をダウンロードできる。PC 1440×900、320×640、360×800、390×844、短いiframe（外枠800×450、iframe高420px）の各7枚。未選択、部分入力（拳MFのみ）、役職編集中、味方確定（雷GK・弓MF・風MF・水FW）、敵味方確定の相手画面、詳細評価、展開した相互作用を収録。部分入力と味方確定の戦術画面で、研究候補の少ない場合と多い場合を比較する。各画像はChromium、DPR 1、合成データ。スクロールしながらの操作と実機の確認は別途行う。

ローカルで再撮影する場合は `npm ci` と `npx playwright install chromium` の後、テストサーバーを起動した状態で `node scripts/capture-v26-4-review.mjs /tmp/v26-4-ui-review` を実行する。

### 運営者の試用

- **Android Chrome** — PCと端末を同じ信頼できるLANにつなぐ。PCで `REVIEW_HOST=0.0.0.0 node tests/server.mjs` を一時実行し、端末で `http://<PCのLANアドレス>:4173/index.html#tab-party` を開く。短いiframeは同じアドレスの `/frame-formation` で確認し、試用終了後にサーバーを止める。
- **Discord Activity** — 実機検証用の非公開Activityと、試用を許可されたHTTPSの候補URLを使える場合、その開発用設定で候補を開く。本番Activityの設定変更は別判断。開発用URLがない場合は上記iframeで事前確認し、結果はDiscord実機と分けて記録する。このPRでは候補の外部ホスティングを設定していない。

実機・UI側で結果が得られたら、対象SHA、端末、画面幅、高さ、操作、再現結果をAC264-E03・U02〜U06へ記録する。雷MF/FWの境界や拳FWの自己完結性を踏まえ、得点のみを候補にしているFWの能力接続は試用後の改善候補。画面上の候補は担当を固定しない。
