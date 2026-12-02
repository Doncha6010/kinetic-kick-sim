# ロガー v6 / GAS データ契約の照合（Foundation 1.0）
2026-12-02。監査資料。アプリ・本番GAS・スプレッドシートは変更しない。
## 出典
SRC-GAS-001: 利用者が貼り付けた doPost(e) ソース全文。提示コードを確認済み。実デプロイ版との一致、実行権限、送信先シート実体は未確認。公開リポジトリには原文を掲載しない。
SRC-LOGGER-006: 会話添付 kinetic_logger_v6.html。原本の buildRowsData、getMatchSignature、sendToSpreadsheet、loadSavedState、saveState 等を再確認。
SRC-GOOGLE-CACHE: https://developers.google.com/apps-script/reference/cache/cache?hl=ja （キー最大250文字、期限前消失可能）。
## 照合済みの現行契約
- POST は text/plain;charset=utf-8 のJSON。トップレベル matchId、signature、rows。GASは e.postData.contents をJSON解析。
- rows の各要素はロガー側では9列（日時、形式、勝敗、チーム、プレイヤー名、ポジション、役職、得点、OG）。日時は出力時の端末時刻を分単位で文字列化。赤の全行→青の全行。役職未選択は「-」。得点/OGは数値化して出力。GAS側は行数0だけを拒否し、9列固定を検証せず rows[0].length を書込幅に使う。
- matchId は生成時刻と乱数を含む文字列。ロガーの state に含まれ、JSON.stringify(state) で保存し、復元時も parsed.matchId を使用する。次戦クリア等で新ID生成。以前の記録にある「IDが永続保存されない」という記述があればこの原本に従って訂正する。IDは行の9列には含まれない。
- signature は形式、勝敗、赤青それぞれの名前・ポジション・役職・得点・OGを順序付きで文字列化したJSON。日時・matchIdなし。ハッシュではない。ブラウザは lastSentSignature と完全一致なら送信を抑止。isSending で同一画面の送信中連打を抑止。
- GASは ScriptLock.tryLock(10000) で最大10秒取得を試みる。取得失敗は JSON status:error。取得後は finally で解放。
- キャッシュの id_ + matchId または sig_ + signature のいずれかが存在すると status:duplicate。最初のシートの最終行の次へ一括 setValues、その後IDは21600秒、署名は60秒の期限を指定してキャッシュ保存。
- 正常時 status:success/addedRows、重複時 status:duplicate/message、異常時 status:error/message。通常のレスポンスJSONで success/duplicate の場合だけでなく、通信・JSON解析例外後の no-cors 再送のfetchが解決した場合にも、ロガーは lastSentSignature を更新・保存する。後者は実際の記録成功を確認できない。
- 保存キー kinetic_logger_gas_url_v5 / kinetic_logger_state_v5 / kinetic_logger_custom_members_v6 は維持。コピー出力は9列TSV。実URL、シートID、実データは記録しない。
## 追加確認事項（AUD-09関連。静的コード分析であり、本番再現は未実施）
|ID|優先度案|課題|確認・将来対策候補|
|---|---|---|---|
|DATA-01|P1|署名をそのままキャッシュキーに使用。Googleの最大長250文字を超える可能性。合成8名（個人情報なし）で同じ文字列構造を作った例は接頭辞込み226文字。|長さ境界をテストし、固定長ハッシュ等を検討。実際のCacheServiceでの失敗位置・挙動は未確認。書込後登録の失敗も検証|
|DATA-02|P1|no-cors再送後に成功扱い。応答内容を読めないため記録成功・重複・サーバーエラーを区別できない|未確認状態を成功と区別し、記録確認と安全な再送手段を設計|
|DATA-03|P1|一時キャッシュだけでは永続的な重複防止を保証できない。ID/署名の保存は書込後、期限前消失もありうる|同一IDの永続的な照合・書込と照合記録の整合性を検討。9列契約は無断変更しない|
|DATA-04|P1|同じmatchIdで入力を修正して再送しても、IDキャッシュが残っていればduplicate。逆に別試合でも完全同内容が60秒以内ならduplicateになりうる|記録済み試合の修正と新規試合を明確に分け、重複の意味を定義|
|DATA-05|P1|GASが最初のシートに依存。入力配列の形、9列、値域、チーム人数、勝敗整合を強制しない。ロガーも送信時に厳密な両側人数を検証しない|対象シート名・ヘッダー・行データ検証、アクセス権を確認。テスト用シートでのみ実験|
|DATA-06|P1|日時分単位で試合グループ化、matchIdはシート9列に保存されない|同分の別試合・コピー再出力を検証し、既存CSV互換を保つ方式を検討|
## 次の入力
スプレッドシートのタブ名、A〜I列のヘッダー、集計・重複除外に関係する数式、可能なら匿名化した例を確認する。実URL、ID、認証情報、実メンバー名、戦績原本の公開は不要。現時点のデータ契約の照合はロガーと提示GASの2系統のみ。シート実体・デプロイ・本番動作は未検証。

## Excel原本との追加照合
SRC-SHEET-003を受領。戦績ログが先頭でGASの書込先と一致する。I列には846件の数値、I1は空欄。重複除外ログのA:H式でOGが除外されている。[SHEET_AUDIT.md](SHEET_AUDIT.md) を参照。ライブGoogle Sheetsの式・権限・デプロイは引き続き未確認。
