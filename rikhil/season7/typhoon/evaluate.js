import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {interval} from '../stats.js'
import {variants,enemies} from './variants.js'

const [name='typhoon-pilot',begin='890010000',count='2',list='Kite,Escape,Orbit,Slip,Dash,Circle,Stop',panel='Sweep,Citadel',modes='standard',source='-']=process.argv.slice(2)
const seed=+begin,n=+count
let next=seed
const tasks=modes.split(',').flatMap(condition=>panel.split(',').map(enemy=>{
  if(!enemies[enemy])throw Error('Unknown enemy')
  const task={condition,enemy,seed:next}
  next+=n
  return task
}))
if(!/^typhoon[\w.-]*$/.test(name)||!Number.isInteger(seed)||seed<890000000||next>900000000||!Number.isInteger(n)||n<1)throw Error('Invalid Typhoon schedule')
const group={...variants}
if(source!=='-'){
  const data=read(source)
  if(seed<data.next&&data.seed<next||seed<data.holdEnd&&data.hold<next)throw Error('Training or prior test overlap')
  group.Trained=data.best??data
}
await withPool(async(play,usage)=>{
 const records={},reports={}
 for(const id of ['Gale',...list.split(',')]){
   if(!group[id])throw Error('Unknown challenger '+id)
   const games=await play(tasks.flatMap(q=>pairs(group[id],enemies[q.enemy],q.seed,n,q.condition,1500)))
   const rows=records[id]=games.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
   const by=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[k,summarize(rows.filter(r=>r[key]===k))]))
   const bias=rows.reduce((s,g)=>s+g.hp[0]-g.hp[1],0)/rows.length
   const q=reports[id]={...summarize(rows),bias,by:by('enemy'),modes:by('condition'),delta:interval(rows,records.Gale,4000,seed)}
   console.log(id,q.w,q.l,q.d,Math.round(bias),Object.values(q.by).map(r=>r.w))
   save('runs/s7/'+name+'.json',{seed,n,tasks,records,reports,usage,group})
 }
},Number(process.env.S4_MAX_WORKERS||2))
