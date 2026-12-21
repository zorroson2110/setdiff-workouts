import test from 'node:test'
import assert from 'node:assert/strict'
import {parseWorkout,compareWorkouts as diff} from '../index.js'
import {strong,hevy,damaged} from './examples.js'
test('quoted semicolon, decimal comma, seconds and meters',()=>{
  const result=diff('\ufeff'+strong.replaceAll('\n','\r\n'),hevy)
  assert.equal(result.matched,4)
  assert.equal(result.before.sessions,1)
  assert.deepEqual(result.issues,[])
})
test('one copy lost, weight doubled and workout time lost',()=>{
  assert.deepEqual(diff(strong,damaged).issues.map(x=>x.kind),['missing','changed','sessions'])
})
test('row order does not affect matches',()=>{
  const [header,...rows]=hevy.split('\n')
  assert.equal(diff(strong,[header,...rows.reverse()].join('\n')).issues.length,0)
})
test('extra copy survives matching',()=>{
  assert.equal(diff(damaged,hevy).issues[0].kind,'extra')
})
test('multiline notes and quotes do not leak into reports',()=>{
  const csv=strong.replace('easy; steady','private ""note""\nline')
  assert.equal(JSON.stringify(diff(csv,damaged)).includes('private'),false)
})
test('requires explicit units for plain weight',()=>{
  const csv=strong.replace('Weight (kg)','Weight')
  assert.throws(()=>parseWorkout(csv),/Choose kg/)
  assert.equal(diff(csv,hevy,{before:{weightUnit:'kg'}}).matched,4)
})
test('pounds to kg',()=>{
  const csv=strong.replace('Weight (kg)','Weight (lbs)').replaceAll(';40;', ';88.18;')
  assert.equal(diff(csv,hevy).matched,3)
})
test('reps and time are exact',()=>{
  assert.equal(diff(strong,hevy.replace('40,8','40,7').replace('1000','999')).matched,2)
})
test('exercise aliases are opt in',()=>{
  const csv=hevy.replaceAll('Row','Seated row')
  assert.equal(diff(strong,csv).matched,2)
  assert.equal(diff(strong,csv,{aliases:{Row:'Seated row'}}).matched,4)
})
test('invalid rows cannot silently disappear',()=>{
  for(const bad of [strong+'x"', strong.replace('11-12','02-30'), strong.replace('12,5','12kg'), strong+';', 'x,y\na,b', strong+'"oops']) assert.throws(()=>parseWorkout(bad))
})
test('unavailable duration is reported',()=>{
  assert.equal(diff(hevy.replaceAll('12 Nov 2026 08:45',''),hevy).uncheckedDays,1)
})
test('missing reps and zero reps are distinct',()=>{
  assert.equal(diff(strong,hevy.replace(',,,8,1000',',,0,8,1000')).matched,3)
})
test('duration format with units',()=>{
  assert.equal(diff(strong.replace('Duration (sec)','Duration').replaceAll('2700','45m'),hevy).issues.length,0)
})
test('unexpected unit labels and invalid month names fail loudly',()=>{
  assert.throws(()=>parseWorkout(hevy.replace('weight_kg','weight_oz')),/Unsupported/)
  assert.throws(()=>parseWorkout(hevy.replace('Nov','Novxyz')),/dates/)
})

test('overlapping rounding ranges match each set once in either order', () => {
  const csv = weights => ['Date,Exercise Name,Weight (kg),Reps',
    ...weights.map(w => '2026-11-12,Row,' + w + ',8')].join('\n')
  for (const original of [[40,40.08],[40.08,40]]) {
    for (const imported of [[40.04,40],[40,40.04]]) {
      const report = diff(csv(original),csv(imported))
      assert.equal(report.matched,2)
      assert.deepEqual(report.issues,[])
    }
  }
  const short = diff(csv([40,40.08]),csv([40.04]))
  assert.equal(short.matched,1)
  assert.deepEqual(short.issues.map(i=>i.kind),['missing'])
})

test('a match can require moving several previous pairs', () => {
  const csv = meters => ['Date,Exercise Name,Distance (m)',
    ...meters.map(m => '2026-11-12,Run,' + m)].join('\n')
  const report = diff(csv([100,101,102]), csv([100.5,101.5,99.5]))
  assert.equal(report.matched,3)
  assert.deepEqual(report.issues,[])
})
