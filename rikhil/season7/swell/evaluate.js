import {save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {variants,roster} from './variants.js'

const [name='swell-pilot',begin='940510000',count='2',list='Helm,Swell,Guide,Sight,Chase,Aim,Drift,Fast,Still',panel='Summit,Sparrow,Bolt',conditions='arrival,lag']=process.argv.slice(2)
const seed=+begin,n=+count,modes=conditions.split(','),enemies=panel.split(',')
let next=seed
const tasks=modes.flatMap(condition=>enemies.map(enemy=>{
  if(!roster[enemy])throw Error('Bad enemy')
  const task={condition,enemy,seed:next}
  next+=n
  return task
}))
if(!/^swell[\w.-]*$/.test(name)||!Number.isInteger(seed)||seed<940500000||next>942000000||
   seed<941500000&&next>941000000||!Number.isInteger(n)||n<1)throw Error('Invalid Swell schedule')
await withPool(async(play,usage)=>{
 const records={},reports={}
 for(const id of list.split(',')){
   if(!variants[id])throw Error('Bad policy '+id)
   const games=await play(tasks.flatMap(q=>pairs(variants[id],roster[q.enemy],q.seed,n,q.condition,1500)))
   const rows=records[id]=games.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
   const q=reports[id]={...summarize(rows),modes:{}}
   for(const mode of modes){
     const subset=rows=>rows.filter(g=>g.condition===mode)
     const sub=subset(rows)
     const by=Object.fromEntries(enemies.map(k=>[k,summarize(sub.filter(g=>g.enemy===k))]))
     const result=q.modes[mode]={...summarize(sub),by}
     if(records.Helm&&id!=='Helm')result.delta=transitions(sub,subset(records.Helm),seed)
   }
   console.log(id,...Object.values(q.modes).map(r=>[r.w,r.l,r.d].join('/')),Math.round(usage.ms/1000)+'s')
   save('runs/s7/'+name+'.json',{seed,n,next,tasks,records,reports,usage,variants})
 }
},Number(process.env.S4_MAX_WORKERS||2))
