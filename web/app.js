export const strong = `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (kg);Reps;Distance (meters);Seconds;Notes
1;2026-11-12 08:00:00;Pull;2700;Row;1;40;8;;;"easy; steady"
1;2026-11-12 08:00:00;Pull;2700;Row;2;40;8;;;
1;2026-11-12 08:00:00;Pull;2700;Curl;1;12,5;10;;;
1;2026-11-12 08:00:00;Pull;2700;Bike;1;;;8000;1000;`
export const hevy = `title,start_time,end_time,exercise_title,set_index,weight_kg,reps,distance_km,duration_seconds
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Row,0,40,8,,
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Row,1,40,8,,
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Curl,0,12.5,10,,
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Bike,0,,,8,1000`
export const damaged = hevy.replaceAll('08:45','08:00').replace(/.*Row,1.*\n/,'').replace('12.5','25')

const $ = id => document.getElementById(id)
const report = $('report')
function show(tag,text,parent=report){
  const el = document.createElement(tag)
  el.textContent = text
  parent.append(el)
  return el
}
function describe(parent,set,changed){
  if (!set) return parent.append('—')
  if (Array.isArray(set)) return parent.append(set.map(x=>x==null?'unknown':x+' s').join(', ') || 'none')
  parent.append('Row '+set.record+' · ')
  metrics.filter(k=>set[k]!=null || changed.includes(k)).forEach((k,i)=>{
    if (i) parent.append(' / ')
    const text=(set[k] ?? '—')+' '+k
    if (changed.includes(k)) show('mark',text,parent)
    else parent.append(text)
  })
}
function render(result,sample){
  report.hidden = false
  report.replaceChildren()
  const {before,after,matched,issues,uncheckedDays} = result
  show('div',(sample?'Sample · ':'')+before.format+' → '+after.format).className='eyebrow'
  show('h2',issues.length ? issues.length+' differences to review' : 'No differences in the checked fields')
  show('p',matched+' of '+before.sets+' original sets matched. The second file has '+after.sets+' sets. Workouts: '+before.sessions+' → '+after.sessions+'.')
  if (uncheckedDays) show('p','Some workout durations were unavailable on '+uncheckedDays+' day(s).')
  for(const issue of issues.slice(0,100)){
    const row=show('div','')
    row.className='item'
    const changed=issue.kind==='changed'?metrics.filter(k=>!sameMetric(issue.before,issue.after,k)):[]
    const label=issue.kind==='sessions'?'Workout times':issue.kind[0].toUpperCase()+issue.kind.slice(1)
    show('b',changed.length?label+': '+changed.join(', '):label,row)
    show('strong',issue.day+' '+(issue.exercise||''),row)
    const detail=show('span','',row)
    describe(detail,issue.before,changed)
    detail.append(' → ')
    describe(detail,issue.after,changed)
  }
  if(issues.length>100) show('p','Showing the first 100 differences. Save the report for the full list.')
  const download=show('button','Save report as JSON')
  download.onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
    a.download='setdiff-'+(sample?'sample':'report')+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1500)
  }
}
let epoch=0
function reset(){
  epoch++
  report.replaceChildren()
  report.hidden=true
  $('status').textContent=''
}
for(const el of document.querySelectorAll('input,select')) el.onchange=reset
$('clear').onclick=()=>{
  reset()
  for (const el of document.querySelectorAll('input,select')) el.value=''
}
$('sample').onclick=()=>{reset();render(compareWorkouts(strong,damaged),true)}
$('compare').onclick=async()=>{
  reset()
  const version=epoch
  const units=id=>({weightUnit:$(id+'W').value,distanceUnit:$(id+'D').value})
  try {
    const files=[$('before').files[0],$('after').files[0]]
    if (files.some(f=>!f)) throw Error('Choose two exports, or try the sample.')
    if (files.some(f=>f.size>10000000)) throw Error('For files larger than 10 MB, use the command line tool.')
    const [a,b]=await Promise.all(files.map(f=>f.text()))
    if (version!==epoch) return
    render(compareWorkouts(a,b,{before:units('before'),after:units('after')}),false)
  } catch(e) { if (version===epoch) $('status').textContent=e.message }
}
