import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {variants,rivals} from './variants.js'

const [name='ripple-pilot',begin='900010000',count='2',list='Kestrel,Summit,Duelist,Ripple,Splice,Veil,Glass,Bore,Hook,Helm',panel='Kestrel,Duelist,Cover',conditions='standard',source='-']=process.argv.slice(2)
const seed=+begin,n=+count,modes=conditions.split(','),enemies=panel.split(',')
let next=seed
const tasks=modes.flatMap(condition=>enemies.map(enemy=>{
  if(!rivals[enemy])throw Error('Unknown enemy')
  const task={condition,enemy,seed:next}
  next+=n
  return task
}))
if(!/^ripple[\w.-]*$/.test(name)||!Number.isInteger(seed)||seed<900000000||next>910000000||!Number.isInteger(n)||n<1)throw Error('Invalid Ripple schedule')
const group={...variants}
if(source!=='-'){
  const data=read(source)
  if(seed<data.next&&data.seed<next||seed<data.holdEnd&&data.hold<next)throw Error('Training or validation overlap')
  group.Trained=data.best??data
}
await withPool(async(play,usage)=>{
 const records={},reports={}
 for(const id of list.split(',')){
   if(!group[id])throw Error('Unknown challenger '+id)
   const games=await play(tasks.flatMap(q=>pairs(group[id],rivals[q.enemy],q.seed,n,q.condition,1500)))
   const rows=records[id]=games.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
   const by=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[k,summarize(rows.filter(r=>r[key]===k))]))
   const bias=rows.reduce((s,g)=>s+g.hp[0]-g.hp[1],0)/rows.length
   const q=reports[id]={...summarize(rows),bias,by:by('enemy'),modes:by('condition')}
   for(const ref of ['Kestrel','Duelist','Summit','Blind','Helm'])if(records[ref]&&id!==ref)q[ref]=transitions(rows,records[ref],seed)
   console.log(id,q.w,q.l,q.d,Math.round(bias),Object.values(q.by).map(r=>r.w+'/'+r.l),Math.round(usage.ms/1000)+'s')
   save('runs/s7/'+name+'.json',{seed,n,next,tasks,records,reports,usage,group})
 }
},Number(process.env.S4_MAX_WORKERS||2))
