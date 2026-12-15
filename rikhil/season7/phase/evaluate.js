import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {roster as baseRoster,Cross} from '../sight/config.js'
import {pairs,brief,summarize} from '../league.js'
import {interval} from '../stats.js'
import {entries} from './variants.js'
const roster={...baseRoster,Rook:{...Cross,crush:read('season7/crush/local.json').crush}}
const [name='phase7-screen',start='940010000',count='2',list='Lock,Strong,Wide,Left',modes='lag',enemies='Sparrow,Cross,Bolt,Dance',cap='1500',source='-']=process.argv.slice(2)
let next=+start
const n=+count,limit=+cap
const tasks=modes.split(',').flatMap(c=>enemies.split(',').map(enemy=>{
  const task={condition:c,seed:next,enemy}
  next+=n
  return task
}))
if(!/^phase7[\w.-]*$/.test(name)||![n,next,limit].every(Number.isInteger)||n<1||limit<1||+start<940000000||next>950000000)throw RangeError('Invalid phase schedule')
const records={},reports={}
const policies={Cross,...entries}
if(source!=='-'){
  const saved=read(source)
  if(+start<saved.next&&next>saved.seed)throw Error('Training schedule overlaps evaluation')
  policies.Trained=saved.best??saved
}
await withPool(async(play,usage)=>{
  for(const id of ['Cross',...list.split(',')]){
    const w=policies[id]
    if(!w)throw Error('unknown phase policy '+id)
    if(tasks.some(q=>!roster[q.enemy]))throw Error('Unknown Phase opponent')
    const results=await play(tasks.flatMap(q=>pairs(w,roster[q.enemy],q.seed,n,q.condition,limit)))
    const rows=records[id]=results.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
    const split=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[k,summarize(rows.filter(r=>r[key]===k))]))
    const bias=rows.reduce((s,r)=>s+r.hp[0]-r.hp[1],0)/rows.length
    const diff=interval(rows,records.Cross,4000,+start)
    const out=reports[id]={...summarize(rows),by:split('enemy'),modes:split('condition'),bias,diff}
    console.log(id,out.w,out.l,out.d,Math.round(bias),diff)
    save('runs/s7/'+name+'.json',{start:+start,n,limit,usage,policies,records,reports})
  }
},Number(process.env.S4_MAX_WORKERS||2))
