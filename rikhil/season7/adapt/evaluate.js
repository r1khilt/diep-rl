import {save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {compact} from '../ripple/report.js'
import {variants} from './variants.js'
import {panel as rivals} from './panel.js'
const [name='adapt-screen',begin='1190010000',count='8',list='Tidal,Still,Guard,Tune,Flip,Scale,Wind,Catch,Tilt,Slide',modes='physics',panel='Tidal']=process.argv.slice(2)
const seed=+begin,n=+count
let next=seed
const tasks=modes.split(',').flatMap(condition=>panel.split(',').map(enemy=>{
 if(!Object.hasOwn(rivals,enemy))throw Error('Unknown rival')
 const q={condition,enemy,seed:next};next+=n;return q
}))
if(!/^adapt-[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed<1190010000||next>1200000000||!Number.isInteger(n)||n<1)throw Error('Bad Adapt schedule')
await withPool(async(play,usage)=>{
 const records={},repeats={}
 for(const id of list.split(',')){
   if(!Object.hasOwn(variants,id))throw Error('Unknown candidate')
   const games=await play(tasks.flatMap(q=>pairs(variants[id],rivals[q.enemy],q.seed,n,q.condition,1500)))
   const rows=records[id]=games.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
   const q=summarize(rows)
   const parts=tasks.map((_,i)=>summarize(rows.slice(2*n*i,2*n*(i+1))))
   console.log(id,q.w,q.l,q.d,parts.map(r=>r.w+'/'+r.l),Math.round(usage.ms/1000)+'s')
   if(records.Tidal&&id!=='Tidal')repeats[id]=tasks.map((task,i)=>{
     const j=i*2*n
     return rows.slice(j,j+2*n).filter((g,k)=>JSON.stringify(g)===JSON.stringify(records.Tidal[j+k])).length
   })
   save('runs/s7/'+name+'.json',{...compact({n,tasks,records,usage}),repeats})
 }
},Number(process.env.S4_MAX_WORKERS||3))
