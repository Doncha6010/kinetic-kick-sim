import { execFileSync } from 'node:child_process'

const [base, head] = process.argv.slice(2)
const commitSha = /^[0-9a-f]{40}$/

function git(args) {
  return execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'] })
}

function generate() {
  if (process.argv.length !== 4 || !commitSha.test(base) || !commitSha.test(head)) {
    throw new Error('使い方: node scripts/generate-review-packet.mjs BASE_SHA HEAD_SHA（40文字のSHA）')
  }

  let changed
  try {
    for (const sha of [base, head]) {
      if (git(['cat-file', '-t', sha]).toString().trim() !== 'commit') {
        throw new Error('commit required')
      }
    }
    const paths = git(['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z', base, head, '--'])
    changed = paths.reduce((count, byte) => count + Number(byte === 0), 0)
  } catch {
    throw new Error('コミットを確認できません。対象リポジトリで実行し、両方のコミットを取得してください。')
  }

  process.stdout.write([
    '# レビュー依頼（共有前の下書き）',
    '',
    '- 基準コミット: ' + base,
    '- 変更後コミット: ' + head,
    '- 差分のパス数: ' + changed + '（移動は削除と追加として集計）',
    '- 変更差分と目的: ［共有可能な要約を記入］',
    '- 仕様と保護対象: ［正本と要件IDを記入］',
    '- テスト結果: ［実際に確認した方法と結果を記入］',
    '- 未確認事項・運営者の判断: ［未実施の項目を記入］',
    '- UI比較条件: ［対象画面と条件を記入、対象外なら省略］',
    '',
    '共有前に、追記と添付に個人情報や非公開データがないことを確認してください。',
    '',
  ].join('\n'))
}

try {
  generate()
} catch (error) {
  process.stderr.write(error.message + '\n')
  process.exitCode = 1
}
