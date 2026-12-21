#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { compareWorkouts } from './index.js'
try {
  const [before,after,config,...extra] = process.argv.slice(2)
  if (!after || extra.length) throw Error('Usage: setdiff-workouts before.csv after.csv [options.json]')
  const read = path => readFileSync(path,'utf8')
  const result = compareWorkouts(read(before),read(after),config ? JSON.parse(read(config)) : {})
  console.log(JSON.stringify(result,null,2))
  process.exitCode = result.issues.length ? 1 : 0
} catch (e) {
  console.error(e.message)
  process.exitCode = 2
}
