import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const output = process.argv[2]
if (!output) throw new Error('Usage: node scripts/capture-v26-4-review.mjs OUTPUT_DIR (with the test server running)')
await mkdir(output, {recursive:true})
const origin = 'http://127.0.0.1:4173'
const browser = await chromium.launch()
try {
  for (const [width,height,iframe] of [[1440,900,false],[320,640,false],[360,800,false],[390,844,false],[800,450,true]]) {
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'})
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort())
    await page.goto(origin+(iframe?'/frame-formation':'/index.html'))
    const view = iframe ? page.frameLocator('iframe') : page
    const root = view.locator('#formation264')
    await view.locator('[data-ui-nav="party"]').click()
    const action = (name,value) => root.locator('[data-f264="'+name+'"][data-value="'+value+'"]')
    const tab = value => root.locator('[aria-label="分析画面"]').locator('[data-value="'+value+'"]').click()
    const shot = async (name, focus) => {
      await root.evaluate(el=>el.ownerDocument.defaultView.scrollTo(0,0))
      if (focus && (width<=390 || iframe)) {
        await root.locator(focus).evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}))
      }
      await page.screenshot({path:join(output,(iframe?'iframe-':'')+width+'x'+height+'-'+name+'.png'),animations:'disabled',caret:'hide'})
    }
    const pick = async (id,role,pos) => {
      await action('edit',id).click()
      if (pos) await action('position',pos).click()
      await action('role',role).click()
      await root.getByRole('button',{name:'編集を閉じる'}).click()
    }
    await shot('01-empty')
    await pick('own2','拳')
    await shot('02-partial-few-rules','#f264-tactics')
    await action('edit','own2').click()
    await root.locator('.f264-panel').waitFor()
    // Keep the editor in frame, since the bottom of its slot grid can be below
    // the fold at 320px and in a short iframe.
    await root.locator('.f264-panel').scrollIntoViewIfNeeded()
    await page.screenshot({path:join(output,(iframe?'iframe-':'')+width+'x'+height+'-03-editing.png'),animations:'disabled',caret:'hide'})
    await root.getByRole('button',{name:'編集を閉じる'}).click()
    await pick('own1','雷')
    await pick('own2','弓')
    await pick('own3','風法器')
    await pick('own4','水法器','FW')
    await shot('04-full-more-rules','#f264-tactics')
    await tab('opponent')
    await pick('enemy1','大剣')
    await pick('enemy2','雷')
    await pick('enemy3','風法器')
    await pick('enemy4','水法器','FW')
    if (await root.locator('#open-formation-board').isDisabled()) throw new Error('Expected both teams complete')
    await shot('05-opponent-both-complete','#f264-opponent')
    await tab('details')
    await shot('06-detailed-ratings','#f264-details')
    const interaction = root.locator('#f264-details [data-interaction=P01]')
    await interaction.locator('summary').click()
    await interaction.scrollIntoViewIfNeeded()
    await page.screenshot({path:join(output,(iframe?'iframe-':'')+width+'x'+height+'-07-interaction-evidence.png'),animations:'disabled',caret:'hide'})
    await page.close()
  }
} finally {
  await browser.close()
}
const sha = process.env.REVIEW_SHA || execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
await writeFile(join(output,'README.txt'),[
  'v26.4 UI review | HEAD '+sha,
  'Chromium, DPR 1, synthetic fixture, English filenames for sorting.',
  'Each size has 7 states: empty, partial/few rules, editing, full/more rules, opponent (both teams complete), detailed ratings, interaction evidence.',
  'The short iframe uses an 800×450 outer viewport and a 420px-high embedded frame.',
  'Screenshots are evidence of Chromium layout only, not Android or Discord device validation.'
].join('\n')+'\n')
