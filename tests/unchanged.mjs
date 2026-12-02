import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// v26.3.1; use for Foundation and other PRs intended to leave the app untouched.
const expected = {
  'index.html': 'a52ca23404e91e8e451dfe24759bd0dce8f69bb5',
  'tactical-board.html': 'ceddc5505ffc8effe8d590c7d364b85e1a235cee',
  'stats.html': 'bdd04c014ee3b4c19c04ae5cfb8ceb8e7476b44c',
}
for (const [file, sha] of Object.entries(expected)) {
  const bytes = readFileSync(new URL('../' + file, import.meta.url))
  const actual = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
  assert.equal(actual, sha, file + ' changed from v26.3.1')
  console.log(file + ' matches the v26.3.1 blob')
}
