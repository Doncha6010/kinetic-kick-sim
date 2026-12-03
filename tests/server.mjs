import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

// Replace only the built-in roster in the served copy. Keep a nonempty roster so
// initial render still exercises memberTeams, including the v26.3.1 regression.
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const roster = /(^[ \t]*const BASE_MEMBERS\s*=\s*)\[[\s\S]*?^\s*\];/m
if (!roster.test(index)) throw new Error('Test roster insertion point missing')
const members = Array.from({ length: 8 }, (_, i) => ({
  name: 'Test Player ' + (i + 1),
  gk: i < 2 ? 'GK1' : '',
  pos: ['MF', 'FW'],
  main: ['弓'],
  sub: [],
  checked: false,
}))
const responses = new Map([
  ['/index.html', index.replace(roster, (_, prefix) => prefix + JSON.stringify(members) + ';')],
  ['/tactical-board.html', readFileSync(new URL('../tactical-board.html', import.meta.url), 'utf8')],
  ['/stats.html', readFileSync(new URL('../stats.html', import.meta.url), 'utf8')],
  ['/frame-formation', '<!doctype html><title>Formation frame</title><iframe title="Test formation" style="display:block;width:100%;height:420px;border:0" src="/index.html"></iframe>'],
  ['/frame', '<!doctype html><title>Test frame</title><iframe title="Test board" style="display:block;width:100%;height:450px;border:0" src="/tactical-board.html"></iframe>'],
])

createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname
  const body = responses.get(path)
  if (!body) {
    response.writeHead(404).end()
    return
  }
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "connect-src 'none'; form-action 'none'",
  }).end(body)
}).listen(4173, process.env.REVIEW_HOST || '127.0.0.1')
