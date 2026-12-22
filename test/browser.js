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
  const curl = page.locator('#report .item').filter({hasText:'Curl'})
  assert.equal(await curl.locator('b').textContent(),'Changed: kg')
  assert.deepEqual(await page.locator('#report mark').allTextContents(),['12.5 kg','25 kg'])
  assert.equal(await curl.locator('span').textContent(),'Row 4 · 12.5 kg / 10 reps → Row 3 · 25 kg / 10 reps')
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
  async function compareAfter(csv) {
    await page.setInputFiles('#after',{name:'after.csv',mimeType:'text/csv',buffer:Buffer.from(csv)})
    await page.click('#compare')
  }
  const rounded = hevy.replace('12.5,10','12.55,10').replace('8,1000','8.0005,1000')
  await compareAfter(rounded)
  assert.equal(await heading.textContent(),'No differences in the checked fields')
  await compareAfter(rounded.replace('12.55,10','12.55,9'))
  assert.equal(await curl.locator('b').textContent(),'Changed: reps')
  assert.deepEqual(await page.locator('#report mark').allTextContents(),['10 reps','9 reps'])
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors,[])
  console.log(engine+' browser checks passed')
} finally {
  await browser.close()
}
