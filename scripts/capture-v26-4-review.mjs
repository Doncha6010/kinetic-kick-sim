import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const output = process.argv[2]
if (!output) throw new Error('Usage: node scripts/capture-v26-4-review.mjs OUTPUT_DIR (with the test server running)')
const focused = process.argv.includes('--release-polish')
await mkdir(output, {recursive:true})
const origin = 'http://127.0.0.1:4173'
const browser = await chromium.launch()
try {
  for (const [width,height,iframe] of [[1440,900,false],[320,640,false],[360,800,false],[390,844,false],[800,450,true]]) {
    if (focused && iframe) continue
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'})
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort())
    await page.goto(origin+(iframe?'/frame-formation':'/index.html'))
    const view = iframe ? page.frameLocator('iframe') : page
    const root = view.locator('#formation264')
    await view.locator('[data-ui-nav="party"]').click()
    const action = (name,value) => root.locator('[data-f264="'+name+'"][data-value="'+value+'"]')
    const tab = value => root.locator('[aria-label="分析画面"]').locator('[data-value="'+value+'"]').click()
    const shot = async (name, focus) => {
      if (focus === 'end' || !focus) {
        await root.evaluate((el,end)=>el.ownerDocument.defaultView.scrollTo(0,end ? el.ownerDocument.scrollingElement.scrollHeight : 0), focus==='end')
      } else {
        await root.locator(focus).first().evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}))
      }
      await page.screenshot({path:join(output,(iframe?'iframe-':'')+width+'x'+height+'-'+name+'.png'),animations:'disabled',caret:'hide'})
    }
    const pick = async (id,role,pos) => {
      await action('edit',id).click()
      if (pos) await action('position',pos).click()
      await action('role',role).click()
      await root.getByRole('button',{name:'編集を閉じる'}).click()
    }
    if (focused) {
      const visibleBack = root.locator('[data-f264="back"]:visible')
      if (await visibleBack.count() !== 1) throw new Error('Expected one initial edit button')
      await shot('01-empty-diagnosis', '.f264-output')
      await pick('own2','風法器')
      await pick('own3','水法器')
      await action('edit','own3').click()
      const fits = await root.locator('#f264-own .f264-role-name').evaluateAll(names => names.every(name => {
        const button = name.closest('button')
        const label = name.getBoundingClientRect()
        const bounds = button.getBoundingClientRect()
        return bounds.height >= 44 && label.left >= bounds.left && label.right <= bounds.right &&
          name.ownerDocument.defaultView.getComputedStyle(name).whiteSpace === 'nowrap'
      }))
      if (!fits || await visibleBack.count() !== 2) throw new Error('Expected intact role labels and both re-edit buttons')
      await shot('02-role-editor', '#f264-own .f264-slots')
      await page.close()
      continue
    }
    await shot('01-4v4-empty')
    await pick('own2','拳')
    await shot('02-partial','#f264-tactics')
    await action('edit','own2').click()
    await shot('03-editing','.f264-panel')
    await root.getByRole('button',{name:'編集を閉じる'}).click()
    await pick('own1','雷')
    await pick('own2','弓')
    await pick('own3','風法器')
    await pick('own4','水法器','FW')
    await action('size','3').click()
    await shot('04-3v3-formation')
    await action('size','4').click()
    const rules = root.locator('#f264-diagnoses [data-rule]')
    const more = await rules.count()
    await shot('05-4v4-more-rules-cards','#f264-diagnoses')
    await root.locator('#f264-input-toggle').click()
    await shot('06-collapsed-before-reedit')
    await root.locator('#f264-back-top').click()
    await shot('07-after-reedit')
    await tab('opponent')
    await pick('enemy1','大剣')
    await shot('08-opponent-partial','#f264-opponent')
    await pick('enemy2','雷')
    await pick('enemy3','風法器')
    await pick('enemy4','水法器','FW')
    if (await root.locator('#open-formation-board').isDisabled()) throw new Error('Expected both teams complete')
    await shot('09-opponent-both-complete','#f264-opponent')
    await shot('10-opponent-diagnosis','#f264-counter')
    await tab('details')
    await shot('11-detailed-ratings','#f264-details')
    await shot('12-scroll-middle','#f264-details [data-profile=own3]')
    const interaction = root.locator('#f264-details [data-interaction=P01]')
    await interaction.locator('summary').click()
    await shot('13-interaction-evidence','#f264-details [data-interaction=P01]')
    await shot('14-scroll-end','end')
    await tab('tactics')
    await pick('own1','大剣')
    await pick('own2','拳')
    await pick('own3','拳')
    await pick('own4','拳','FW')
    const fewer = await rules.count()
    if (more <= fewer || await root.locator('#f264-own .f264-slots button').count()!==4 ||
        await root.locator('#f264-own .f264-slots button[aria-label$="未選択"]').count()) throw new Error('Expected equally complete 4v4 samples with different research coverage')
    await shot('15-4v4-fewer-rules-cards','#f264-diagnoses')
    await page.close()
  }
} finally {
  await browser.close()
}
const sha = process.env.REVIEW_SHA || execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
await writeFile(join(output,'README.txt'),[
  'v26.4 UI review | HEAD '+sha,
  'Chromium, DPR 1, synthetic fixture, English filenames for sorting.',
  ...(focused ? [
    'UI-264-13/14: empty diagnosis and selected role editing at each viewport.',
  ] : [
    '15 states per viewport: filenames encode state, viewport, and iframe.',
    'Rule coverage comparison: 05 vs 15. Both have four selected slots in 4v4. Coverage does not indicate strength.',
    'The short iframe uses an 800×450 outer viewport and a 420px-high embedded frame.',
  ]),
  'Still unverified: Android/Discord devices and operator approval of the in-flow alert placement.',
  'Screenshots are evidence of Chromium layout only, not Android or Discord device validation.'
].join('\n')+'\n')
