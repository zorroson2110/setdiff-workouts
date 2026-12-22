// Parse quoted CSV records, including multiline notes. Ignore notes after parsing.
function table(text) {
  if (typeof text !== 'string' || !text.trim()) throw Error('Choose a nonempty CSV export.')
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const first = text.split('\n', 1)[0].replace(/"(?:[^"]|"")*"/g, '')
  const sep = [',', ';', '\t'].sort((a,b) => first.split(b).length - first.split(a).length)[0]
  let quoted = false, closed = false, field = '', row = []
  const rows = []
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n'
    if (quoted) {
      if (c !== '"') field += c
      else if (text[i+1] === '"') { field += '"'; i++ }
      else { quoted = false; closed = true }
    } else if (c === sep || c === '\n') {
      row.push(field.trim())
      field = ''
      closed = false
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
      }
    } else if (closed && c.trim()) throw Error('Unexpected text after a quoted field.')
    else if (c === '"' && !field) quoted = true
    else if (c === '"') throw Error('Unexpected quote in CSV.')
    else field += c
  }
  if (quoted) throw Error('Unclosed quote in CSV.')
  if (rows.length < 2) throw Error('The export needs a header and at least one set.')
  const headers = rows.shift().map(s => s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim())
  if (new Set(headers).size !== headers.length) throw Error('Duplicate column names.')
  return {headers, rows}
}

function timestamp(s) {
  // Preserve calendar dates exactly as recorded. Never apply the host timezone.
  const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s)
  const t = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})/i.exec(s)
  if ((!m && !t) || (t && !/^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|jun(e)?|jul(y)?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)$/i.test(t[2]))) throw Error('Use YYYY-MM-DD or DD Mon YYYY dates.')
  const [y,mo,d] = m ? m.slice(1).map(Number) :
    [+t[3], 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(t[2].slice(0,3).toLowerCase()) + 1, +t[1]]
  const rest = s.slice((m || t)[0].length)
  const time = /^(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(rest)
  if (!time) throw Error('Unrecognized local time.')
  let h = Number(time[1] || 0)
  const min = Number(time[2] || 0), sec = Number(time[3] || 0)
  if (time[4]) {
    if (h < 1 || h > 12) throw Error('Invalid 12-hour time.')
    h = h % 12 + (time[4].toUpperCase() === 'PM' ? 12 : 0)
  }
  const ms = Date.UTC(y,mo-1,d,h,min,sec)
  if (h>23 || min>59 || sec>59 || !mo || mo>12 || !d || d>31 || new Date(ms).getUTCDate() !== d)
    throw Error('Invalid date or time.')
  return { day: new Date(ms).toISOString().slice(0,10), seconds: ms/1000 }
}

function number(s) {
  if (!s) return null
  if (!/^-?\d+(?:[.,]\d+)?$/.test(s)) throw Error('Unrecognized number.')
  const n = Number(s.replace(',','.'))
  if (!Number.isFinite(n)) throw Error('Number out of range.')
  return n
}
function duration(s) {
  if (!s) return null
  const match = /^(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/i.exec(s)
  if (!match) throw Error('Duration requires h, m or s units.')
  return (Number(match[1] || 0)*60 + Number(match[2] || 0))*60 + Number(match[3] || 0)
}
function scaled(n, factor) {
  return n === null ? null : Math.round(n*factor*10000)/10000
}
const norm = s => s.normalize('NFC').toLowerCase().trim().replace(/\s+/g,' ')

export function parseWorkout(text, options = {}) {
  const {headers, rows} = table(text)
  const has = key => headers.includes(key)
  const hevy = has('exercise title') && has('start time')
  if (!hevy && !(has('exercise name') && has('date'))) throw Error('Expected Strong or Hevy exercise and date columns.')
  const weightKeys = ['weight kg','weight lbs','weight lb','weight'].filter(has)
  const distKeys = ['distance km','distance miles','distance mi','distance meters','distance m','distance'].filter(has)
  if (weightKeys.length > 1 || distKeys.length > 1) throw Error('Multiple weight or distance columns. Keep one per metric.')
  const weight = weightKeys[0], distance = distKeys[0]
  if (headers.some(h => /^(weight|distance) /.test(h) && h !== weight && h !== distance))
    throw Error('Unsupported weight or distance header. Check column units.')
  if (!weight && !distance && !['reps','seconds','duration seconds'].some(has)) throw Error('No set metrics found.')
  const sessions = new Map()
  const sets = rows.map((r,i) => {
    try {
      if (r.length !== headers.length) throw Error('Wrong number of columns.')
      const get = key => r[headers.indexOf(key)] ?? ''
      const exercise = get(hevy ? 'exercise title' : 'exercise name')
      if (!exercise) throw Error('Empty exercise name.')
      const start = timestamp(get(hevy ? 'start time' : 'date'))
      const w = number(get(weight)), dist = number(get(distance))
      if (weight === 'weight' && w !== null && !['kg','lb'].includes(options.weightUnit))
        throw Error('Choose kg or lb for the unlabeled Weight column.')
      if (distance === 'distance' && dist && !['m','km','mi'].includes(options.distanceUnit))
        throw Error('Choose m, km or mi for the unlabeled Distance column.')
      const factor = weight === 'weight' ? options.weightUnit === 'lb' : weight?.startsWith('weight lb')
      const unit = distance === 'distance' ? options.distanceUnit : distance?.split(' ')[1]
      let elapsed = null
      if (hevy && get('end time')) elapsed = timestamp(get('end time')).seconds - start.seconds
      else if (!hevy) elapsed = get('duration sec') ? number(get('duration sec')) : duration(get('duration'))
      if (elapsed !== null && elapsed < 0) throw Error('Negative workout duration.')
      const key = JSON.stringify([start.seconds,get('workout #'),get(hevy ? 'title' : 'workout name')])
      if (sessions.has(key) && sessions.get(key).seconds !== elapsed) throw Error('Conflicting workout durations.')
      sessions.set(key,{day:start.day,seconds:elapsed})
      const reps = number(get('reps')), seconds = number(get(hevy ? 'duration seconds' : 'seconds'))
      if (reps < 0 || (reps !== null && !Number.isInteger(reps)) || seconds < 0 || dist < 0)
        throw Error('Invalid reps, distance or time.')
      return {day:start.day,exercise,record:i+2,reps,kg:scaled(w,factor ? 0.45359237 : 1),
        meters:scaled(dist,unit === 'km' ? 1000 : unit?.startsWith('mi') ? 1609.344 : 1),seconds}
    } catch (e) { throw Error('Record ' + (i+2) + ' — ' + e.message) }
  })
  return {format:hevy ? 'Hevy' : 'Strong',sets,sessions:[...sessions.values()]}
}

function group(rows, key) {
  const map = new Map()
  for (const row of rows) {
    const k = key(row)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(row)
  }
  return map
}
const metrics = ['kg','reps','meters','seconds']
const sameMetric = (a,b,k) => a[k] === b[k] ||
  (a[k] != null && b[k] != null && Math.abs(a[k]-b[k]) <= (k==='kg' ? .050001 : k==='meters' ? .500001 : 0))
const equal = (a,b) => metrics.every(k => sameMetric(a,b,k))

// Two sets can both be close enough to the same rounded measurement.
// Find a free partner, moving earlier pairs along an augmenting path if needed.
function pairSets(original, imported) {
  const remaining = new Set(imported)
  const owner = new Map()
  const partner = new Map()
  const lost = []
  function pair(left, right) {
    owner.set(right, left)
    partner.set(left, right)
    remaining.delete(right)
  }
  function match(start) {
    for (const right of remaining) {
      if (equal(start, right)) {
        pair(start, right)
        return true
      }
    }
    if (!remaining.size) return false
    const queue = [start]
    const via = new Map()
    for (const left of queue) {
      for (const right of imported) {
        if (via.has(right) || !equal(left, right)) continue
        via.set(right, left)
        if (owner.has(right)) {
          queue.push(owner.get(right))
          continue
        }
        let target = right
        while (target) {
          const source = via.get(target)
          const previous = partner.get(source)
          pair(source, target)
          target = previous
        }
        return true
      }
    }
    return false
  }
  for (const set of original) if (!match(set)) lost.push(set)
  return {lost, remaining: [...remaining]}
}

export function compareWorkouts(before, after, options = {}) {
  const left = parseWorkout(before, options.before)
  const right = parseWorkout(after, options.after)
  const aliases = new Map(Object.entries(options.aliases ?? {}).map(([a,b])=>[norm(a),norm(b)]))
  const key = s => JSON.stringify([s.day,norm(s.exercise)])
  const original = group(left.sets,s=>JSON.stringify([s.day,aliases.get(norm(s.exercise)) ?? norm(s.exercise)]))
  const imported = group(right.sets,key)
  const issues = []
  let matched = 0
  for (const k of new Set([...original.keys(),...imported.keys()])) {
    const a = original.get(k) || [], b = imported.get(k) || []
    const {lost, remaining} = pairSets(a,b)
    matched += a.length - lost.length
    for (let i=0;i<Math.max(lost.length,remaining.length);i++) {
      const prev = lost[i] ?? null, next = remaining[i] ?? null
      const kind = !next ? 'missing' : !prev ? 'extra' : 'changed'
      issues.push({kind,day:(prev || next).day,exercise:(prev || next).exercise,before:prev,after:next})
    }
  }
  const a = group(left.sessions,s=>s.day), b = group(right.sessions,s=>s.day)
  let uncheckedDays = 0
  for (const day of new Set([...a.keys(),...b.keys()])) {
    const times = rows => (rows || []).map(s=>s.seconds).sort((x,y)=>x-y)
    const old = times(a.get(day)), now = times(b.get(day))
    if (old.includes(null) || now.includes(null)) uncheckedDays++
    if (old.length !== now.length || JSON.stringify(old) !== JSON.stringify(now))
      issues.push({kind:'sessions',day,before:old,after:now})
  }
  const summary = x => ({format:x.format,sets:x.sets.length,sessions:x.sessions.length})
  return {before:summary(left),after:summary(right),matched,uncheckedDays,issues}
}
