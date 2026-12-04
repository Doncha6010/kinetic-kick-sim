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

async function formation(page) {
  await page.goto('/index.html')
  await nav(page, 'party').click()
  return page.locator('#formation264')
}
const slotButton = (root, id) => root.locator('[data-f264="edit"][data-value="' + id + '"]')
const teamAction = (root, action, value) => root.locator('[data-f264="' + action + '"][data-value="' + value + '"]')
const panel = root => root.locator('.f264-panel:visible')
async function editPlayer(root, id, role, pos) {
  const slot = slotButton(root, id)
  if (await slot.getAttribute('aria-expanded') !== 'true') await slot.click()
  if (pos) await panel(root).getByRole('button', { name: pos, exact: true }).click()
  await panel(root).getByRole('button', { name: role, exact: true }).click()
  if (await slot.getAttribute('aria-expanded') !== 'true') await slot.click()
}
const resultTab = (root, name) => root.getByRole('group', { name: '分析画面' }).getByRole('button', { name, exact: true })

test('court palette advances through empty slots and keeps replacements on the same slot', async ({page}) => {
  const root = await formation(page)
  const dock = root.locator('#f264-own .f264-roles')
  await expect(dock.getByRole('button')).toHaveCount(4)
  await dock.getByRole('button',{name:'雷',exact:true}).click()
  await expect(slotButton(root,'own2')).toHaveAttribute('aria-expanded','true')
  await expect(dock.getByRole('button')).toHaveCount(7)
  await dock.getByRole('button',{name:'弓',exact:true}).click()
  await expect(root.locator('#f264-tactics [data-rule="P01"]')).toBeVisible()
  await expect(slotButton(root,'own3')).toHaveAttribute('aria-expanded','true')
  await root.getByRole('button',{name:'A/B比較'}).click()
  await slotButton(root,'own2').click()
  await dock.getByRole('button',{name:'拳',exact:true}).click()
  await expect(slotButton(root,'own2')).toHaveAttribute('aria-expanded','true')
  await expect(root.locator('#f264-tactics [data-rule="P01"]')).toHaveCount(0)
  await expect(root.locator('.f264-compare')).toContainText('A MF 弓')
  await expect(root.locator('.f264-compare')).toContainText('B MF 拳')
  await panel(root).getByRole('button',{name:'FW',exact:true}).click()
  await expect(slotButton(root,'own2')).toHaveCSS('grid-row-start','1')
  await expect(root.locator('.f264-compare')).toContainText('B FW 拳')
  await resultTab(root,'相手への対応').click()
  const enemyDock = root.locator('#f264-enemy .f264-roles')
  await enemyDock.getByRole('button',{name:'大剣',exact:true}).click()
  await expect(slotButton(root,'enemy2')).toHaveAttribute('aria-expanded','true')
  await expect(slotButton(root,'own2')).toContainText('拳')
})

test('studio comparison returns opponent editing to the ally dock', async ({page})=>{
  const root=await formation(page)
  await editPlayer(root,'own1','雷')
  await editPlayer(root,'own2','弓')
  await expect(root.locator('.f264-court svg path[marker-end]').first()).toBeAttached()
  await resultTab(root,'相手への対応').click()
  await editPlayer(root,'enemy1','大剣')
  await root.getByRole('button',{name:'A/B比較'}).click()
  await root.locator('#f264-own .f264-roles').getByRole('button',{name:'拳',exact:true}).click()
  await expect(slotButton(root,'own3')).toContainText('拳')
  await resultTab(root,'相手への対応').click()
  await expect(slotButton(root,'enemy1')).toContainText('大剣')
})

test('REQ-FUNC-01 AC264-I01 I02 I03 I04 I05 I06 I07 I08 formation state and operation modes', async ({ page }) => {
  const root = await formation(page)
  await expect(teamAction(root,'size','4')).toHaveAttribute('aria-pressed','true')
  await expect(root.locator('#f264-own .f264-slots button')).toHaveCount(4)
  await expect(slotButton(root,'own1')).toHaveText('1GK｜未選択')
  await expect(slotButton(root,'own4')).toHaveText('4MF｜未選択')
  await expect(root.locator('[data-rule]')).toHaveCount(0)
  await expect(root.getByText(/1枠選ぶと戦術診断/)).toBeVisible()
  await expect(root.getByText(/プリセット/)).toHaveCount(0)
  await slotButton(root,'own1').click()
  await expect(panel(root).locator('.f264-roles button')).toHaveCount(4)
  await editPlayer(root,'own1','雷')
  await editPlayer(root,'own2','弓')
  await expect(panel(root).locator('.f264-roles button')).toHaveCount(7)
  await expect(root.locator('#f264-tactics [data-rule="P01"]')).toBeVisible()
  const mode = panel(root).getByRole('combobox', { name:'操作モード' })
  await mode.selectOption('standard')
  await editPlayer(root,'own2','風法器','FW')
  await expect(mode).toHaveValue('standard')
  await expect(root.locator('#f264-tactics [data-rule="P01"]')).toHaveCount(0)
  await panel(root).getByRole('button',{name:'役職を解除'}).click()
  await expect(mode).toHaveValue('')
  await editPlayer(root,'own4','弓','FW')
  await mode.selectOption('standard')
  await resultTab(root,'相手への対応').click()
  await expect(slotButton(root,'enemy1')).toHaveText('1GK｜未選択')
  await editPlayer(root,'enemy4','水法器','FW')
  await mode.selectOption('simple')
  await teamAction(root,'size','3').click()
  await expect(slotButton(root,'own4')).toHaveCount(0)
  await expect(slotButton(root,'enemy4')).toHaveCount(0)
  await expect(root.getByText('4枠目の設定を保持中')).toHaveCount(2)
  await teamAction(root,'size','4').click()
  await expect(slotButton(root,'own4')).toContainText('標準')
  await expect(slotButton(root,'enemy4')).toContainText('簡易')
  await teamAction(root,'size','3').click()
  page.once('dialog',dialog=>dialog.dismiss())
  await teamAction(root,'reset','own').click()
  await expect(slotButton(root,'own1')).toContainText('雷')
  page.once('dialog',dialog=>dialog.accept())
  await teamAction(root,'reset','own').click()
  await expect(teamAction(root,'size','3')).toHaveAttribute('aria-pressed','true')
  await teamAction(root,'size','4').click()
  await expect(slotButton(root,'own4')).toHaveText('4MF｜未選択')
  await expect(slotButton(root,'enemy4')).toContainText('簡易')
  await resultTab(root,'戦術診断').click()
  await expect(root.getByText(/1枠選ぶと戦術診断/)).toBeVisible()
  await expect(root.locator('#open-formation-board')).toBeDisabled()
})

test('AC264-I02 I04 all field positions and independent opponent reset', async ({ page }) => {
  const root=await formation(page)
  await editPlayer(root,'own1','弓')
  await resultTab(root,'相手への対応').click()
  for (const pos of ['FW','MF']) {
    for (let i=2;i<=4;i++) await editPlayer(root,'enemy'+i,'風法器',pos)
    for (let i=2;i<=4;i++) await expect(slotButton(root,'enemy'+i)).toContainText(pos+'｜風法器')
  }
  page.once('dialog',dialog=>dialog.accept())
  await teamAction(root,'reset','enemy').click()
  await expect(slotButton(root,'enemy4')).toHaveText('4MF｜未選択')
  await expect(slotButton(root,'own1')).toContainText('弓')
})

test('AC264-T01 T02 T03 T04 T05 T07 T08 T09 T10 T11 T12 rule evidence and filters', async ({ page }) => {
  const root=await formation(page)
  const tactics=root.locator('#f264-tactics')
  const article=id=>tactics.locator('[data-rule="'+id+'"]')
  await editPlayer(root,'own2','拳','FW')
  await expect(tactics.locator('[data-feature="own2"]')).toContainText('R264-P15')
  await editPlayer(root,'own1','雷')
  await editPlayer(root,'own3','弓','FW')
  await expect(article('P01')).toHaveCount(0)
  await editPlayer(root,'own3','弓','MF')
  await expect(article('P01')).toHaveCount(1)
  await article('P01').locator('summary').click()
  await expect(article('P01')).toContainText('CT条件あり')
  await expect(article('P01')).toContainText('R264-P01')
  for (const filter of ['attack','defense']) {
    await teamAction(root,'filter',filter).click()
    await expect(article('P01')).toBeVisible()
    await expect(tactics.getByRole('heading',{name:'編成の軸'})).toBeVisible()
  }
  await teamAction(root,'filter','all').click()
  await editPlayer(root,'own3','雷')
  await editPlayer(root,'own2','剣士','FW')
  await expect(article('P01')).toHaveCount(0)
  await expect(article('P02')).toHaveCount(1)
  await article('P02').locator('summary').click()
  await expect(article('P02')).toContainText('意思疎通が少なくても合わせやすいとの所感')
  await expect(article('P02').getByRole('link',{name:'R264-P02'})).toHaveAttribute('href',/V26_4_RESEARCH_LEDGER\.md#/)
  await editPlayer(root,'own1','弓')
  await expect(article('P01')).toHaveCount(0)
  await editPlayer(root,'own3','大剣','MF')
  await expect(article('P04')).toContainText('中盤遮断')
  await expect(article('P04')).toContainText('回収担当')
  await expect(article('P04')).toHaveAttribute('data-interference','')
  await editPlayer(root,'own3','風法器','MF')
  await editPlayer(root,'own2','水法器','MF')
  await expect(article('P03')).toHaveCount(1)
  await editPlayer(root,'own3','風法器')
  const context=tactics.getByText('人数・操作モードの条件',{exact:true})
  await context.click()
  await expect(article('M02')).toHaveCount(0)
  await panel(root).getByRole('combobox').selectOption('standard')
  await context.click()
  await expect(article('M02')).toContainText('中盤・後方')
  await expect(article('P03')).toHaveCount(1)
  await teamAction(root,'size','3').click()
  await context.click()
  await expect(tactics.getByText(/3v3では後続/)).toBeVisible()
  await expect(article('P03')).toHaveCount(1)
  await editPlayer(root,'own1','大剣')
  await expect(article('G02')).toBeVisible()
  await editPlayer(root,'own1','風法器')
  await expect(article('G04')).toBeVisible()
  await expect(article('G02')).toHaveCount(0)
})

test('AC264-T07 T11 interference traces use specific participants without duplicate cards', async ({ page }) => {
  const root = await formation(page)
  const rule = id => root.locator('#f264-tactics [data-rule="' + id + '"]')
  await editPlayer(root,'own1','弓')
  await editPlayer(root,'own2','拳')
  await editPlayer(root,'own3','剣士')
  await expect(rule('P07')).toContainText('後続判定')
  await expect(rule('P11')).toContainText('回収と介入')
  await editPlayer(root,'own1','雷')
  await editPlayer(root,'own3','風法器')
  await expect(rule('P12')).toContainText('立て直せる')
  await expect(rule('P14')).toHaveCount(1)
  await rule('P14').locator('summary').click()
  await expect(rule('P14')).toContainText('技量は入力から不明')
  await expect(rule('P14')).toContainText('味方 1 GK 雷 → 味方 2 MF 拳')
  await expect(rule('P14')).toContainText('味方 1 GK 雷 → 味方 3 MF 風法器')
})

test('AC264-T06 duplicate rules require separate players and one card per tactic', async ({ page }) => {
  const root=await formation(page)
  for (const [i,role] of ['弓','大剣','雷','風法器','拳','剣士','水法器'].entries()) {
    const rule=root.locator('#f264-tactics [data-rule="D0'+(i+1)+'"]')
    await editPlayer(root,'own2',role)
    await expect(rule).toHaveCount(0)
    await editPlayer(root,'own3',role)
    await expect(rule).toHaveCount(1)
    if (i===0 || i===6) {
      await rule.locator('summary').click()
      await expect(rule).toContainText(i===0 ? '判断や狙いの違い' : '展開の選択肢が増えるとは限らず')
    }
    await editPlayer(root,'own4',role)
    await expect(rule).toHaveCount(1)
    await panel(root).getByRole('button',{name:'役職を解除'}).click()
    await editPlayer(root,'own3',role)
    await panel(root).getByRole('button',{name:'役職を解除'}).click()
    await expect(rule).toHaveCount(0)
  }
})

test('AC264-T13 T14 T15 T16 partial opponent and symmetric aerial conditions', async ({ page }) => {
  const root=await formation(page)
  const counter=root.locator('#f264-counter')
  const rule=id=>counter.locator('[data-rule="'+id+'"]')
  await resultTab(root,'相手への対応').click()
  await editPlayer(root,'enemy2','水法器','FW')
  await expect(rule('E01')).toBeVisible()
  await rule('E01').locator('summary').click()
  await expect(rule('E01')).toContainText('位置が見えないと奇襲')
  await expect(rule('E01')).toContainText('通常攻撃で対応できる可能性')
  await expect(counter).toContainText('未入力枠は未判定')
  await editPlayer(root,'enemy2','水法器','MF')
  await expect(rule('E01')).toHaveCount(0)
  await editPlayer(root,'own1','雷')
  await expect(rule('E02')).toHaveCount(0)
  await editPlayer(root,'enemy2','雷')
  await expect(rule('E02')).toHaveCount(1)
  await editPlayer(root,'enemy2','拳')
  await expect(rule('E02')).toHaveCount(0)
  await expect(rule('E05')).toContainText('30秒')
  await editPlayer(root,'own1','弓')
  await editPlayer(root,'enemy2','風法器')
  await expect(rule('E03')).toBeVisible()
  await editPlayer(root,'own1','大剣')
  await editPlayer(root,'enemy3','弓')
  await rule('E06').locator('summary').click()
  await expect(rule('E06')).toContainText('味方 1 GK 大剣')
  await expect(rule('E06').locator('[data-perspective=defense]')).toContainText('迎撃後の回収')
  await expect(rule('E06').locator('[data-perspective=attack]')).toHaveCount(0)
  await editPlayer(root,'own1','弓')
  await editPlayer(root,'own2','風法器')
  await editPlayer(root,'enemy1','大剣')
  await rule('E06').locator('summary').click()
  await expect(rule('E06')).toContainText('相手 1 GK 大剣')
  await expect(rule('E06').locator('[data-perspective=attack]')).toContainText('相手GKの単独処理に負担')
  await expect(rule('E06').locator('[data-perspective=attack]')).toContainText('起点と合わせる役')
  await expect(rule('E06').locator('[data-perspective=defense]')).toHaveCount(0)
})

test('RV-264-04 and 08 formation-specific capability connections and source links', async ({page})=>{
  const root=await formation(page)
  const connections=root.locator('[data-connections]')
  await editPlayer(root,'own1','大剣')
  await editPlayer(root,'own2','拳','MF')
  await editPlayer(root,'own3','水法器','MF')
  await editPlayer(root,'own4','剣士','FW')
  await expect(connections).toContainText('役割分担の候補（仮説）')
  await expect(connections.locator('[data-stage=recovery]')).toContainText('味方 2 MF 拳')
  await expect(connections.locator('[data-stage=build]')).toContainText('味方 3 MF 水法器')
  await expect(connections.locator('[data-stage=score]')).toContainText('味方 4 FW 剣士')
  await expect(connections.locator('[data-stage=defend]')).toContainText('味方 1 GK 大剣')
  await expect(connections.locator('[data-stage=support]')).toContainText('味方 3 MF 水法器')
  await connections.getByText('枠どうしの引き継ぎ候補',{exact:true}).click()
  const drawer=root.getByRole('dialog',{name:'研究の詳細'})
  await expect(drawer.getByText(/^回収から展開：.*味方 2 MF 拳 → 味方 3 MF 水法器/)).toBeVisible()
  await drawer.getByRole('button').click()
  await connections.getByText('候補の根拠',{exact:true}).click()
  await expect(drawer.getByRole('link',{name:'水法器の研究本文（MF）'}).first()).toHaveAttribute('href',/FIELD_RESEARCH\.md#/)
  await drawer.press('Escape')
  await teamAction(root,'size','3').click()
  await expect(connections).toContainText('3v3では')
  await expect(connections.locator('[data-stage=score]')).toHaveCount(0)
})

test('AC264-T11 directed tuples preserve reversals and semantics after slot swaps', async ({page})=>{
  const root=await formation(page)
  const tactics=root.locator('#f264-tactics')
  const rule=id=>tactics.locator('[data-rule="'+id+'"]')
  await editPlayer(root,'own2','大剣','MF')
  await editPlayer(root,'own3','大剣','FW')
  await editPlayer(root,'own4','雷','MF')
  const directions=async id=>{
    await rule(id).locator('summary').click()
    return (await rule(id).locator('[data-direction]').allTextContents())
  }
  const first=await directions('P13')
  expect(first).toContain('味方 2 MF 大剣 → 味方 3 FW 大剣｜干渉')
  expect(first).toContain('味方 3 FW 大剣 → 味方 2 MF 大剣｜干渉')
  expect(first).toHaveLength(4)
  await expect(rule('P13')).toContainText('恩恵：方向・受け手は未確認。')
  await expect(rule('D02')).toHaveCount(1)
  await rule('D02').locator('summary').click()
  await expect(rule('D02').locator('details')).toContainText('味方 2 MF 大剣')
  await expect(rule('D02').locator('details')).toContainText('味方 3 FW 大剣')
  await expect(rule('D02').locator('[data-direction]')).toHaveCount(0)
  const semantics=rows=>rows.map(row=>row.replace(/味方 [2-4] /g,'味方 ')).sort()
  await editPlayer(root,'own2','雷','MF')
  await editPlayer(root,'own4','大剣','MF')
  expect(semantics(await directions('P13'))).toEqual(semantics(first))
  await editPlayer(root,'own2','弓','MF')
  await editPlayer(root,'own1','弓')
  await rule('P04').locator('summary').click()
  await expect(rule('P04')).toContainText('味方 4 MF 大剣 → 味方 1 GK 弓')
  await expect(rule('P04')).toContainText('補完・干渉')
})

test('AC264-T09 modes retain qualitative conditions and do not add numeric ratings', async ({page})=>{
  const root=await formation(page)
  const tactics=root.locator('#f264-tactics')
  const setMode=async mode=>{
    await panel(root).getByRole('combobox').selectOption(mode)
    await tactics.getByText('人数・操作モードの条件',{exact:true}).click()
  }
  for (const [id,role,rule,phrases] of [
    ['own2','雷','M04',['安定を重視','上下方向']],
    ['own3','水法器','M03',['方向の制約','爆発位置の自由度']],
    ['own4','拳','M05',['威力差','威力差']]
  ]) {
    await editPlayer(root,id,role)
    for (const [i,mode] of ['simple','standard'].entries()) {
      await setMode(mode)
      await expect(tactics.locator('[data-rule="'+rule+'"]')).toContainText(phrases[i])
    }
    await setMode('')
    await expect(tactics.locator('[data-rule="'+rule+'"]')).toHaveCount(0)
  }
  await editPlayer(root,'own2','風法器')
  await setMode('standard')
  await expect(tactics.locator('[data-rule=M02]')).toContainText('必要な距離は未測定')
})

test('RV-264-10 details preserve direction, condition and evidence on demand', async ({page})=>{
  const root=await formation(page)
  await editPlayer(root,'own1','雷')
  await editPlayer(root,'own2','弓','MF')
  await resultTab(root,'詳細分析').click()
  const item=root.locator('#f264-details [data-interaction=P01]')
  await expect(item.locator('summary')).toContainText('相乗・依存')
  await expect(item.locator('[data-direction]')).toBeHidden()
  await item.locator('summary').click()
  await expect(item.locator('[data-direction]')).toHaveText(/味方 1 GK 雷 → 味方 2 MF 弓/)
  await expect(item.getByText(/成立条件：位置、CT、信頼/)).toBeVisible()
  await expect(item.getByRole('link',{name:'R264-P01'})).toBeVisible()
  await expect(item).not.toContainText('迎撃後にワープや弓の手段')
})

test('AC264-E01 E02 E03 E04 ratings displayed independently', async ({ page }) => {
  const root=await formation(page)
  await editPlayer(root,'own1','弓')
  await editPlayer(root,'own2','剣士','FW')
  await editPlayer(root,'own3','剣士','MF')
  await resultTab(root,'詳細分析').click()
  const detail=root.locator('#f264-details')
  const profile=id=>detail.locator('[data-profile="'+id+'"]')
  await expect(profile('own1').locator('.f264-bar')).toHaveCount(8)
  await expect(profile('own1').locator('.estimated')).toHaveCount(0)
  await expect(profile('own2').locator('.estimated')).toHaveCount(8)
  await expect(profile('own3').locator('.estimated')).toHaveCount(3)
  await expect(profile('own4')).toHaveCount(0)
  await profile('own2').locator('summary').click()
  await expect(profile('own2').locator('details p').first()).toBeVisible()
  await detail.getByText('軸別の分布',{exact:true}).click()
  await expect(detail.locator('.f264-distribution').getByText('味方 2 FW 剣士',{exact:true}).last()).toBeVisible()
})

for (const [n, action] of [[3,'dismiss'],[3,'accept'],[4,'accept']]) {
  test('AC264-X01 X02 anonymous board transfer ' + n + ' ' + action, async ({ page }) => {
    const root=await formation(page)
    await teamAction(root,'size',n).click()
    await expect(root.locator('#open-formation-board')).toBeDisabled()
    const set = async (side,role) => {
      for (let i=1;i<=n;i++) await editPlayer(root,side+i,role)
    }
    await set('own','弓')
    await expect(root.locator('#open-formation-board')).toBeDisabled()
    await resultTab(root,'相手への対応').click()
    await set('enemy','大剣')
    if (action === 'dismiss') await page.evaluate(([key,state])=>localStorage.setItem(key,JSON.stringify(state)),[boardKey,boardFixture(2)])
    const request=page.waitForRequest(url=>url.url().includes('tactical-board.html?formation='))
    page.once('dialog',dialog=>dialog[action]())
    await root.locator('#open-formation-board').click()
    const transfer=JSON.parse(new URL((await request).url()).searchParams.get('formation'))
    const members=role=>Array.from({length:n},(_,i)=>({role,pos:i?'MF':'GK'}))
    expect(transfer).toEqual({n, red:members('大剣'), blue:members('弓')})
    await expect(page.locator('#pitch')).toBeVisible()
    const saved=await local(page, boardKey)
    if (action==='accept') expect(saved.players.map(({team,role,pos})=>({team,role,pos}))).toEqual([
      ...members('大剣').map(p=>({...p,team:'red'})), ...members('弓').map(p=>({...p,team:'blue'}))
    ])
    else expect(saved).toEqual(boardFixture(2))
  })
}

test('AC264-X02 invalid formation leaves the existing board unchanged', async ({page})=>{
  await page.goto('/tactical-board.html')
  const saved=boardFixture(2)
  await page.evaluate(([key,state])=>localStorage.setItem(key,JSON.stringify(state)),[boardKey,saved])
  await page.goto('/tactical-board.html?formation='+encodeURIComponent(JSON.stringify({n:3,red:[],blue:[]})))
  await expect(page.locator('#status')).toContainText('編成データが不正です')
  expect(await local(page,boardKey)).toEqual(saved)
})

for (const [width,height] of [[1440,900],[320,640],[360,800],[390,844],[800,450]]) {
  test('AC264-U01 U02 U03 U04 U05 U06 formation layout ' + width + 'x' + height, async ({page})=>{
    await page.setViewportSize({width,height})
    const isFrame=width===800
    if (isFrame) {
      await page.goto('/frame-formation')
      await page.frameLocator('iframe').locator('[data-ui-nav="party"]').click()
    }
    const root=isFrame?page.frameLocator('iframe').locator('#formation264'):await formation(page)
    if (isFrame) {
      const compact=page.frameLocator('iframe').locator('.shared-compact')
      if (await compact.getAttribute('aria-pressed')!=='true') await compact.click()
      expect(await root.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2)
    } else if (width<=390) {
      const dock=root.locator('.f264-roles:visible')
      await expect(dock).toHaveCSS('position','fixed')
      expect(await dock.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight))).toBeLessThan(2)
    }
    await slotButton(root,'own1').click()
    await expect(panel(root).getByRole('button',{name:'弓',exact:true})).toBeFocused()
    await panel(root).getByRole('button',{name:'弓',exact:true}).press('Enter')
    await expect(slotButton(root,'own2')).toHaveAttribute('aria-expanded','true')
    await panel(root).getByRole('button',{name:'弓',exact:true}).press('Escape')
    await expect(slotButton(root,'own2')).toBeFocused()
    await expect(panel(root)).toHaveCount(0)
    await editPlayer(root,'own2','大剣','MF')
    await expect(root.locator('#f264-tactics [data-rule="P04"]')).toBeVisible()
    await expect(root.locator('#f264-tactics [data-rule="P04"]')).toHaveAttribute('data-interference','')
    await expect(panel(root).getByRole('button',{name:'水法器',exact:true})).toBeVisible()
    const metrics=await root.evaluate(root=>({
      button:root.querySelector('.f264-roles button').getBoundingClientRect().height,
      pageOverflow:root.ownerDocument.documentElement.scrollWidth>root.ownerDocument.defaultView.innerWidth,
      padding:parseFloat(root.ownerDocument.defaultView.getComputedStyle(root).paddingBottom)
    }))
    expect(metrics.button).toBeGreaterThanOrEqual(44)
    expect(metrics.pageOverflow).toBe(false)
    expect(metrics.padding).toBeGreaterThanOrEqual(92)
    await root.getByRole('button',{name:'味方の枠を再編集'}).click()
    await expect(slotButton(root,'own1')).toBeFocused()
  })
}

for (const [width,height,iframe] of [[320,640,false],[360,800,false],[390,844,false],[800,450,true]]) {
  test('AC264-U05 alert stays in flow through all formation states '+width, async ({page})=>{
    await page.setViewportSize({width,height})
    await page.goto(iframe?'/frame-formation':'/index.html')
    const view=iframe?page.frameLocator('iframe'):page
    await view.locator('[data-ui-nav=party]').click()
    const root=view.locator('#formation264')
    const alert=root.locator('.f264-inline-alert')
    async function check() {
      await expect(view.locator('.fab-btn')).toBeHidden()
      await expect(alert).toBeVisible()
      const metrics=await root.evaluate(el=>{
        const button=el.querySelector('.f264-inline-alert'), win=el.ownerDocument.defaultView
        const a=button.getBoundingClientRect()
        const intersects=b=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top
        return {position:win.getComputedStyle(button).position,height:a.height,
          overlap:[...el.querySelectorAll('summary,.f264-axis strong,[data-rule] p,.f264-panel button,[data-feature] p')]
            .some(other=>other.getClientRects().length && intersects(other.getBoundingClientRect())),
          padding:parseFloat(win.getComputedStyle(el).paddingBottom)}
      })
      expect(metrics.position).toBe('static')
      expect(metrics.height).toBeGreaterThanOrEqual(44)
      expect(metrics.padding).toBeGreaterThanOrEqual(92)
      expect(metrics.overlap).toBe(false)
    }
    await check() // Initial
    await alert.click()
    await expect(view.locator('#alert-modal')).toBeVisible()
    await view.locator('#alert-modal .modal-close').click()
    await expect(view.locator('#alert-modal')).toBeHidden()
    await editPlayer(root,'own1','雷')
    await editPlayer(root,'own2','弓')
    await check() // Editing
    await resultTab(root,'詳細分析').click()
    const item=root.locator('[data-interaction=P01]')
    await item.locator('summary').click()
    await check() // Expanded evidence
    const scroll=ratio=>root.evaluate((el,ratio)=>{
      const doc=el.ownerDocument
      doc.defaultView.scrollTo(0,(doc.scrollingElement.scrollHeight-doc.defaultView.innerHeight)*ratio)
    },ratio)
    await scroll(.5)
    await check() // Mid-page
    await scroll(1)
    await check() // End
    await view.locator('[data-ui-nav=roles]').click()
    await expect(view.locator('.fab-btn')).toBeVisible()
  })
}

test('AC264-U02 U03 U04 U06 compact inputs retain the state and separate editing actions', async ({page})=>{
  await page.setViewportSize({width:360,height:800})
  const root=await formation(page)
  await expect(root.locator('#f264-back-top')).toHaveText('味方の枠を選ぶ')
  await expect(root.locator('#f264-back-bottom')).toBeHidden()
  await expect(root.getByRole('group',{name:'戦術の局面'})).toHaveCount(0)
  await editPlayer(root,'own2','拳','FW')
  await expect(root.locator('#f264-back-bottom')).toBeVisible()
  await panel(root).getByRole('combobox').selectOption('standard')
  await expect(root.getByRole('group',{name:'戦術の局面'})).toHaveCount(0)
  const groups=panel(root).locator('.f264-panel-group')
  await expect(groups).toHaveCount(3)
  await expect(groups.nth(0).getByRole('button',{name:'拳',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect(groups.nth(1).getByRole('group',{name:'ポジション'})).toBeVisible()
  await expect(groups.nth(2).getByRole('button',{name:'役職を解除'})).toBeVisible()
  await expect(slotButton(root,'own2').locator('.f264-number')).toHaveText('2')
  await resultTab(root,'詳細分析').click()
  await root.locator('#f264-input-toggle').click()
  await expect(root.locator('#f264-input')).toBeHidden()
  await expect(root.locator('#f264-compact-summary')).toContainText('2 FW 拳 標準')
  await expect(root.locator('#f264-details')).toBeVisible()
  await root.locator('#f264-back-top').click()
  await expect(root.locator('#f264-input')).toBeVisible()
  await expect(slotButton(root,'own2')).toContainText('標準')
  await expect(root.locator('#f264-details')).toBeVisible()
  await resultTab(root,'戦術診断').click()
  await editPlayer(root,'own1','雷')
  await editPlayer(root,'own2','弓','MF')
  await teamAction(root,'filter','sustain').click()
  await expect(root.locator('#f264-tactics [data-rule=P01]')).toHaveCount(0)
  await editPlayer(root,'own3','水法器')
  await expect(teamAction(root,'filter','all')).toHaveAttribute('aria-pressed','true')
  await expect(root.locator('#f264-tactics [data-rule=P01]')).toBeVisible()
})

test('AC264-E03 T16 detail grid responds to available width and opponent copy respects perspective', async ({page})=>{
  const root=await formation(page)
  await editPlayer(root,'own1','雷')
  await resultTab(root,'詳細分析').click()
  const detail=root.locator('.f264-axis-grid')
  const cols=()=>detail.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(await cols()).toBe(2)
  await page.setViewportSize({width:390,height:844})
  expect(await cols()).toBe(1)
  await resultTab(root,'相手への対応').click()
  await editPlayer(root,'enemy1','弓')
  await editPlayer(root,'enemy2','水法器','MF')
  await expect(root.locator('[data-feature=enemy2]')).not.toContainText('引き寄せでGKを助け')
  const opponent=root.locator('#f264-counter')
  await expect(opponent.getByRole('heading',{name:'相手チームの特徴'})).toBeVisible()
  await expect(opponent.getByRole('heading',{name:'相手GKへの支援'})).toBeVisible()
  await expect(opponent.getByRole('heading',{name:'自チームからの警戒・活用'})).toBeVisible()
  await expect(opponent).toContainText('相手の中盤が後方回収を補える')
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

test('AC264-X03 existing share round trip and alert selection', async ({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:undefined})
    document.execCommand=()=>true
  })
  await divide(page,'pure',6)
  await page.getByRole('button',{name:/チーム分け結果をコピー/}).click()
  const field=page.locator('#share-textarea')
  const exported=await field.inputValue()
  expect(exported).toMatch(/🔴赤: Test Player/)
  expect(exported).toMatch(/🔵青: Test Player/)
  await page.reload()
  await nav(page,'members').click()
  await page.getByRole('button',{name:/共有テキストから読み込む/}).click()
  await field.fill(exported)
  await page.getByRole('button',{name:/このチーム分けを反映する/}).click()
  await expect(page.locator('#red-count-tab4')).toHaveText('3')
  await expect(page.locator('#blue-count-tab4')).toHaveText('3')
  await page.getByRole('button',{name:'試合中アラート確認'}).click()
  await expect(page.locator('#alert-modal')).toBeVisible()
  await page.locator('#src-btn-blue').click()
  await expect(page.locator('#src-btn-blue')).toHaveClass(/active/)
  await page.locator('#alert-modal .modal-close').click()
  await expect(page.locator('#alert-modal')).toBeHidden()
})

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
