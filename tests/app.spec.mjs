import { expect, test } from '@playwright/test'

const origin = 'http://127.0.0.1:4173'
const boardKey = 'kinetic-board-v1'
const transferKey = 'kinetic-team-board-transfer-v1'
const memberKey = 'kinetic_custom_members_v20'
const nav = (page, name) => page.locator('[data-ui-nav="' + name + '"]')
const local = (page, key) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)

test.beforeEach(async ({ context }) => {
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  )
})

for (const [path, ready] of [
  ['index.html', '#research-compare table'],
  ['tactical-board.html', '#pitch'],
  ['stats.html', '#file'],
]) {
  test('REQ-CORE-01 first load: ' + path, async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.name))
    const response = await page.goto('/' + path)
    expect(response.status()).toBe(200)
    await expect(page).toHaveTitle(/キネティックキック/)
    await expect(page.locator(ready)).toBeVisible()
    if (path === 'index.html') {
      await nav(page, 'members').click()
      await expect(page.locator('.member-card')).toHaveCount(8)
      await expect(page.locator('.member-card').first()).toContainText('Test Player 1')
      await expect(page.locator('#prepare-team-board')).toBeDisabled()
    }
    expect(errors).toEqual([])
  })
}

test('REQ-CORE-01 seven destinations and cross-page history', async ({ page }) => {
  await page.goto('/index.html')
  await expect(page.locator('[data-ui-nav]')).toHaveCount(7)
  for (const [entry, panel] of [
    ['party', '#tab-party'], ['guide', '#tab-matchup'], ['members', '#tab-members'],
    ['alerts', '#tab-draft'], ['roles', '#tab-roles'],
  ]) {
    await nav(page, entry).click()
    await expect(page.locator(panel)).toBeVisible()
  }
  await nav(page, 'board').click()
  await expect(page).toHaveURL(/tactical-board\.html$/)
  await nav(page, 'stats').click()
  await expect(page).toHaveURL(/stats\.html$/)
  await nav(page, 'party').click()
  await expect(page.locator('#tab-party')).toBeVisible()
})

test('REQ-FUNC-01 GK/MF/FW comparison, guide and CT filter', async ({ page }) => {
  await page.goto('/index.html')
  const root = page.locator('#research-compare')
  for (const [position, columns, estimates] of [['GK', 4, 0], ['MF', 7, 18], ['FW', 7, 35]]) {
    await root.getByRole('button', { name: position, exact: true }).click()
    await root.getByRole('button', { name: '比較表', exact: true }).click()
    await expect(root.locator('tbody tr')).toHaveCount(8)
    await expect(root.locator('tbody td')).toHaveCount(8 * columns)
    await expect(root.locator('tbody .estimated')).toHaveCount(estimates)
    await root.getByRole('button', { name: 'レーダー' }).click()
    await expect(root.getByRole('img', { name: new RegExp(position + ' 8軸評価') })).toBeVisible()
    await root.getByRole('button', { name: '役職詳細・根拠' }).click()
    await root.getByRole('button', { name: 'この役職の攻略へ' }).click()
    const guide = position === 'GK' ? '#gk-growth-guide' : '#research-field-guide'
    await expect(page.locator(guide)).toBeVisible()
    await nav(page, 'roles').click()
  }
  await page.locator('#research-combo-filter').selectOption('弓')
  const shown = page.locator('#research-combo-list tbody tr:visible')
  await expect(shown).toHaveCount(1)
  await expect(shown.first().locator('td').first()).toHaveText('弓')
})

test('REQ-FUNC-01 configure 3v3 and 4v4', async ({ page }) => {
  await page.goto('/index.html')
  await nav(page, 'party').click()
  await page.locator('#btn-mode-3v3').click()
  await expect(page.locator('#box-field3')).toBeHidden()
  await expect(page.locator('#party-mode-badge')).toHaveText('3vs3 基準')
  await page.locator('#slot-gk').selectOption('弓')
  await expect(page.locator('#desc-gk')).toContainText('遠隔')
  await page.locator('#btn-mode-4v4').click()
  await expect(page.locator('#box-field3')).toBeVisible()
  await expect(page.locator('#party-mode-badge')).toHaveText('4vs4 基準')
  await page.locator('#slot-field3').selectOption('雷')
  await expect(page.locator('#desc-field3')).not.toBeEmpty()
  await expect(page.locator('#party-bars')).not.toBeEmpty()
})

async function divide(page, mode, count) {
  await page.goto('/index.html')
  await nav(page, 'members').click()
  const boxes = page.locator('.member-checkbox')
  for (let i = 0; i < count; i++) await boxes.nth(i).check()
  await page.locator('button[onclick="randomTeamsFromChecked(\'' + mode + '\')"]').click()
  for (const side of ['red', 'blue']) {
    await expect(page.locator('#' + side + '-count-tab4')).toHaveText(String(count / 2))
    await expect(page.locator('.member-card.team-assigned-' + side)).toHaveCount(count / 2)
  }
  await expect(page.locator('#prepare-team-board')).toBeEnabled()
}

for (const [mode, count] of [['balanced', 6], ['pure', 8], ['chaos', 6]]) {
  test('REQ-FUNC-02 team allocation: ' + mode, async ({ page }) => {
    await divide(page, mode, count)
    if (mode === 'balanced') {
      for (const side of ['red', 'blue']) {
        await expect(page.locator('.member-card.gk1-bg.team-assigned-' + side)).toHaveCount(1)
      }
    }
    if (mode === 'chaos') {
      await page.locator('#prepare-team-board').click()
      for (const side of ['red', 'blue']) {
        const values = await page.locator('[data-team="' + side + '"] select[aria-label$="ポジション"]')
          .evaluateAll((selects) => selects.map((select) => select.value))
        expect(values.filter((value) => value === 'GK')).toHaveLength(1)
      }
    }
  })
}

for (const [action, size] of [['accept', 6], ['accept', 8], ['dismiss', 6]]) {
  test('REQ-DATA-02 named board transfer: ' + action + ' ' + size, async ({ page }) => {
    await divide(page, 'pure', size)
    await page.locator('#prepare-team-board').click()
    await expect(page.locator('#team-transfer-preview')).toBeVisible()
    await page.locator('#team-transfer-preview').getByRole('button', { name: '閉じる' }).click()
    await expect(page.locator('#team-transfer-preview')).toBeHidden()
    await page.locator('#prepare-team-board').click()
    page.once('dialog', (dialog) => dialog[action]())
    await page.getByRole('button', { name: /この内容で戦術ボード/ }).click()
    await expect(page).toHaveURL(/tactical-board\.html$/)
    await expect(page.locator('#pitch')).toBeVisible()
    expect(await page.evaluate((key) => sessionStorage.getItem(key), transferKey)).toBeNull()
    if (action === 'accept') {
      const saved = await local(page, boardKey)
      expect(saved.format).toBe(size / 2)
      expect(saved.players.map((player) => player.name).sort()).toEqual(
        Array.from({ length: size }, (_, i) => 'Test Player ' + (i + 1)),
      )
    } else {
      await page.getByRole('button', { name: '編成・選手' }).click()
      await expect(page.locator('#format')).toHaveValue('4')
      expect(await local(page, boardKey)).toBeNull()
    }
  })
}

function boardFixture(version) {
  const players = ['red', 'blue'].flatMap((team) => Array.from({ length: 3 }, (_, i) => ({
    id: team + i, team, role: '弓', pos: i ? 'MF' : 'GK',
    x: 80 + i * 65, y: team === 'red' ? 100 : 330, angle: 0, range: 35, shape: 'circle',
  })))
  return {
    version, format: 3, players, ball: { x: 150, y: 200, z: 0 }, arrows: [],
    ...(version === 2 ? { rangeMode: 'selected' } : {}),
  }
}

for (const version of [1, 2]) {
  test('REQ-DATA-01 import and restore board JSON v' + version, async ({ page }) => {
    await page.goto('/tactical-board.html')
    await page.getByRole('button', { name: '保存・共有' }).click()
    await page.locator('#import').setInputFiles({
      name: 'board.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(boardFixture(version))),
    })
    await expect.poll(async () => (await local(page, boardKey))?.format).toBe(3)
    const saved = await local(page, boardKey)
    expect(saved.version).toBe(2)
    expect(saved.players).toHaveLength(6)
    expect(saved.players[3].range).toBe(35)
    const mode = version === 1 ? 'all' : 'selected'
    expect(saved.rangeMode).toBe(mode)
    await page.reload()
    await expect(page.locator('#rangeMode')).toHaveValue(mode)
    await page.getByRole('button', { name: '編成・選手' }).click()
    await expect(page.locator('#format')).toHaveValue('3')
  })
}

test('REQ-DATA-01 restore a synthetic custom member', async ({ page }) => {
  await page.goto('/index.html')
  await nav(page, 'members').click()
  await page.locator('#new-m-name').fill('Test Guest')
  await page.locator('#new-m-main').fill('弓')
  await page.getByRole('button', { name: /リストに追加/ }).click()
  const guest = page.locator('.member-card').filter({ hasText: 'Test Guest' })
  await expect(guest).toHaveCount(1)
  expect((await local(page, memberKey)).map(({ name }) => name)).toEqual(['Test Guest'])
  await page.reload()
  await nav(page, 'members').click()
  await expect(guest).toBeVisible()
})

test('REQ-DATA-04 synthetic CSV aggregation, format/date filters and clear', async ({ page }) => {
  const rows = ['日時,形式,勝敗,チーム,プレイヤー名,ポジション,役職,得点']
  for (const count of [3, 4]) {
    for (const team of ['赤', '青']) {
      for (let i = 0; i < count; i++) {
        rows.push(['2026-01-0' + count + ' 12:00', count + 'v' + count, team === '赤' ? 'WIN' : 'LOSE',
          team, 'Test ' + i, i === 0 ? 'GK' : 'MF', '弓', i === 0 && team === '赤' ? 8 : 0].join(','))
      }
    }
  }
  rows.push(rows[1])
  await page.goto('/stats.html')
  await page.locator('#file').setInputFiles({ name: 'synthetic.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\n')) })
  await expect(page.locator('#summary')).toContainText('2 試合 / 14 参加記録')
  await expect(page.locator('#issues')).toContainText('同一試合・同一選手の重複 1')
  await expect(page.locator('#role tr').nth(1).locator('td').nth(1)).toHaveText('14')
  await page.locator('#format').selectOption('3v3')
  await expect(page.locator('#summary')).toContainText('1 試合 / 6 参加記録')
  await page.locator('#format').selectOption('all')
  await page.locator('#start').fill('2026-01-04')
  await expect(page.locator('#summary')).toContainText('1 試合 / 8 参加記録')
  await page.locator('#clear').click()
  await expect(page.locator('#summary')).toHaveText('CSV未読込')
})

for (const [label, width, height] of [['desktop', 1440, 900], ['mobile width', 360, 800]]) {
  test('REQ-UI-01 board controls at ' + label, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/tactical-board.html')
    await expect(page.locator('#pitch')).toBeVisible()
    const range = page.locator('#rangeNum')
    if (label === 'mobile width') await range.scrollIntoViewIfNeeded()
    await expect(range).toBeInViewport()
    await range.fill('4')
    await page.locator('#rangeNum').press('Tab')
    await expect(page.locator('#rangeNum')).toHaveValue('4')
    await expect.poll(async () => (await local(page, boardKey))?.players.find(({ id }) => id === 'blue0')?.range).toBe(40)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('REQ-UI-01 known layout issue: 360px initial range field', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/tactical-board.html')
  await expect(page.locator('#pitch')).toBeVisible()
  const range = page.locator('#rangeNum')
  await expect(range).toBeVisible()
  const bounds = await range.boundingBox()
  // Register only the observed above-the-fold defect as expected to fail.
  test.fail(bounds.y >= 800, 'UI-01: range input starts below the viewport at 360×800')
  await expect(range).toBeInViewport({ timeout: 1000 })
})

test('REQ-UI-01 mobile comparison and compact navigation persistence', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/index.html')
  const root = page.locator('#research-compare')
  await root.getByRole('button', { name: 'FW', exact: true }).click()
  const scroll = root.locator('.research-scroll')
  expect(await scroll.evaluate((table) => table.scrollWidth > table.clientWidth)).toBe(true)
  await root.getByRole('button', { name: 'レーダー' }).click()
  await expect(root.getByRole('button', { name: '拳', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '小窓表示' }).click()
  await expect(page.locator('body')).toHaveClass(/compact-embed/)
  await nav(page, 'board').click()
  await expect(page.locator('body')).toHaveClass(/compact-embed/)
})

test('REQ-UI-01 short iframe: compact mode and board controls', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 470 })
  await page.goto('/frame')
  const frame = page.frameLocator('iframe')
  await expect(frame.locator('body')).toHaveClass(/compact-embed/)
  await expect(frame.locator('#pitch')).toBeVisible()
  await frame.getByRole('button', { name: '編成・選手' }).click()
  await frame.locator('#format').selectOption('3')
  await expect(frame.locator('#format')).toHaveValue('3')
  await frame.getByRole('button', { name: 'スキル範囲' }).click()
  await expect(frame.locator('#rangeNum')).toBeVisible()
})
