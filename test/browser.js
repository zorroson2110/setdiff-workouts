import {chromium, firefox, webkit} from 'playwright'
import assert from 'node:assert/strict'
import {strong, hevy} from './examples.js'
const engine = process.env.ENGINE || 'chromium'
const browser = await ({chromium, firefox, webkit})[engine].launch()
try {
  const page = await browser.newPage({viewport:{width:375,height:800}})
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push('Unexpected network request')
  })
  await page.goto(new URL('../docs/index.html',import.meta.url).href)
  const heading = page.locator('#report h2')
  await page.click('#sample')
  assert.equal(await heading.textContent(),'3 differences to review')
  await page.click('#clear')
  assert.equal(await page.locator('#report').isVisible(),false)
  for(const [id,value] of [['before',strong],['after',hevy]]) {
    await page.setInputFiles('#'+id,{name:id+'.csv',mimeType:'text/csv',buffer:Buffer.from(value)})
  }
  await page.click('#compare')
  assert.equal(await heading.textContent(),'No differences in the checked fields')
  const download = page.waitForEvent('download')
  await page.locator('#report button').click()
  assert.equal((await download).suggestedFilename(),'setdiff-report.json')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors,[])
  console.log(engine+' browser checks passed')
} finally {
  await browser.close()
}
