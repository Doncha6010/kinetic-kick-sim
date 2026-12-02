import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import { test } from 'node:test'
import { parse } from 'acorn'
import { parse as parseHtml } from 'parse5'

const pages = ['index.html', 'tactical-board.html', 'stats.html']
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const sources = Object.fromEntries(pages.map((file) => [file, read(file)]))
const ratings = JSON.parse(read('tests/ratings.json'))

function collect(document, name) {
  return [
    ...(document.nodeName === name ? [document] : []),
    ...(document.childNodes ?? []).flatMap((child) => collect(child, name)),
  ]
}
function scripts(file) {
  return collect(parseHtml(sources[file]), 'script').map((node) => ({
    code: node.childNodes.map((child) => child.value).join(''),
    attributes: Object.fromEntries(node.attrs.map(({ name, value }) => [name, value])),
  }))
}

for (const file of pages) {
  test('REQ-QA-01 inline scripts and handlers: ' + file, () => {
    assert.ok(scripts(file).length > 0)
    for (const [index, { code, attributes }] of scripts(file).entries()) {
      assert.ok(!attributes.src, 'Review new external scripts separately')
      try {
        new Script(code, { filename: file + ':script-' + (index + 1) })
      } catch {
        assert.fail(file + ' inline script ' + (index + 1) + ' failed syntax check')
      }
    }
    const html = parseHtml(sources[file], { sourceCodeLocationInfo: true })
    function inspect(node) {
      for (const { name, value } of node.attrs ?? []) {
        if (!/^on[a-z]+$/.test(name)) continue
        try {
          new Script('(function(event){\n' + value + '\n})')
        } catch {
          assert.fail(file + ' inline handler at line ' + node.sourceCodeLocation?.startLine)
        }
      }
      for (const child of node.childNodes ?? []) inspect(child)
    }
    inspect(html)
  })
  test('REQ-CORE-02 robots: ' + file, () => {
    const robots = collect(parseHtml(sources[file]), 'meta')
      .map((node) => Object.fromEntries(node.attrs.map(({ name, value }) => [name, value])))
      .filter((attributes) => attributes.name?.toLowerCase() === 'robots')
    assert.equal(robots.length, 1)
    const directives = robots[0].content.toLowerCase().split(',').map((value) => value.trim())
    for (const required of ['noindex', 'nofollow']) assert.ok(directives.includes(required))
    for (const forbidden of ['index', 'follow', 'all']) assert.ok(!directives.includes(forbidden))
  })
}

function declarations(file) {
  return scripts(file).flatMap(({ code }) =>
    parse(code, { ecmaVersion: 'latest' }).body
      .filter((node) => node.type === 'VariableDeclaration')
      .flatMap((node) => node.declarations),
  )
}
function property(object, name) {
  return object.properties.find(({ key }) => (key?.name ?? key?.value) === name)?.value
}
function tableValue(object, role, key) {
  const items = property(property(object, role), key)
  assert.equal(items?.type, 'ArrayExpression', key)
  return items.elements.map((node) => {
    assert.equal(node.type, 'Literal', key)
    return node.value
  })
}

test('REQ-EVAL-01 GK 32 ratings and field 112 ratings with flags', () => {
  const vars = declarations('index.html')
  for (const [name, expected] of [['GK_DATA', ratings.gk], ['FIELD_RESEARCH', ratings.field]]) {
    const object = vars.find((item) => item.id.name === name)?.init
    assert.equal(object?.type, 'ObjectExpression')
    assert.deepEqual(object.properties.map(({ key }) => key.value ?? key.name), Object.keys(expected))
    for (const [role, value] of Object.entries(expected)) {
      const entries = name === 'GK_DATA' ? [['stats', value]] : Object.entries(value)
      for (const [key, values] of entries) {
        assert.equal(values.length, 8)
        assert.deepEqual(tableValue(object, role, key), values, role + ' ' + key)
      }
    }
  }
})

test('REQ-DATA-01–04 storage keys and published contracts', () => {
  const contract = read('docs/SYSTEM_SPEC.md')
  const keysByPage = {
    'index.html': ['kinetic_custom_members_v20', 'kinetic-team-board-transfer-v1', 'kinetic-ui-compact-v1'],
    'tactical-board.html': ['kinetic-board-v1', 'kinetic-skill-presets-v1', 'kinetic-team-board-transfer-v1', 'kinetic-ui-compact-v1'],
    'stats.html': ['kinetic-ui-compact-v1'],
  }
  for (const [file, keys] of Object.entries(keysByPage)) {
    for (const key of keys) {
      assert.ok(contract.includes(key), 'Missing documented key ' + key)
      assert.ok(sources[file].includes('"' + key + '"') || sources[file].includes("'" + key + "'"), file + ': ' + key)
    }
  }
  assert.ok(sources['index.html'].includes('JSON.stringify({n,red:clean(red),blue:clean(blue)})'))
  assert.ok(sources['tactical-board.html'].includes('sessionStorage.removeItem(key)'))
  assert.ok(sources['tactical-board.html'].includes('[1,2].includes(v.version)'))
  assert.ok(sources['stats.html'].includes('required=["日時","形式","勝敗","チーム","プレイヤー名","ポジション","役職","得点"]'))
  for (const fragment of [
    'kinetic_logger_gas_url_v5', 'kinetic_logger_state_v5', 'kinetic_logger_custom_members_v6',
    '日時 | 形式 | 勝敗(WIN/LOSE) | チーム(赤/青) | プレイヤー名 | ポジション(GK/MF/FW) | 役職 | 得点 | OG',
    'JSON {matchId, signature, rows}', 'text/plain;charset=utf-8', '9列 A〜I 固定', 'TSV',
  ]) assert.ok(contract.includes(fragment), 'Missing documented logger contract fragment')
})
