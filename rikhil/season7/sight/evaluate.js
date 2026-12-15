// Fresh starts for each mode and opponent. Pair both seats and give all
// candidates exactly the same schedules, including the frozen Cross.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,summarize,brief} from '../league.js'
import {interval} from '../stats.js'
import {pilots,roster,first,endgames} from './config.js'
const [name='sight-test',begin='396000000',n='3',list='Safety,Snap',modes='standard,arena,lag,open,physics',filename='-']=process.argv.slice(2)
const seed=+begin,starts=+n
const group={...first,...pilots,...endgames}
const conditions=modes.split(',')
let cursor=seed
const tasks=conditions.flatMap(condition=>Object.entries(roster).map(([enemy,policy])=>{
  const task={condition,enemy,policy,seed:cursor}
  cursor+=starts
  return task
}))
if(!/^sight[\w.-]*$/.test(name)||!Number.isInteger(seed)||!Number.isInteger(starts)||starts<1||seed<386000000||cursor>400000000)throw Error('Invalid evaluation seeds')
if(filename!=='-'){
  const run=read(filename)
  if(seed<run.next&&cursor>run.seed)throw Error('Schedule overlaps search')
  group.Trained=run.best
}
const ids=[...new Set(['Cross',...list.split(',')])]
const records={},reports={}
await withPool(async(play,usage)=>{
  for(const id of ids){
    if(!group[id])throw Error('Unknown policy '+id)
    const rows=await play(tasks.flatMap(q=>pairs(group[id],q.policy,q.seed,starts,q.condition,1500)))
    const g=records[id]=rows.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*starts))].enemy}))
    const by=Object.fromEntries(Object.keys(roster).map(enemy=>[enemy,summarize(g.filter(r=>r.enemy===enemy))]))
    const byMode=Object.fromEntries(conditions.map(m=>[m,summarize(g.filter(r=>r.condition===m))]))
    const diff=interval(g,records.Cross,3000,seed)
    reports[id]={...summarize(g),by,byMode,diff}
    console.log(id,reports[id].w,reports[id].l,reports[id].d,diff)
    save('runs/s7/'+name+'.json',{seed,starts,conditions,ids,filename,usage,records,reports})
  }
},Number(process.env.S4_MAX_WORKERS||2))
