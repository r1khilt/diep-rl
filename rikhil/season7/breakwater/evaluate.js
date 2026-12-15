import {save,read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {variants,rivals} from './variants.js'
const [name='breakwater-screen',begin='1020010000',count='2',list='Tidal,Breakwater,Aim,Move,Static,Safe,Rush,Sweep,Gate,Lead,Arc',modes='standard',panel='Tidal,Cover',file='-']=process.argv.slice(2)
const seed=+begin,n=+count,group={...variants}
let next=seed
const tasks=modes.split(',').flatMap(condition=>panel.split(',').map(enemy=>{
 if(!Object.hasOwn(rivals,enemy))throw Error('Unknown rival')
 const q={condition,enemy,seed:next};next+=n;return q
}))
if(!/^breakwater-[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed<1020000000||next>1030000000||!Number.isInteger(n)||n<1)throw Error('Bad Breakwater schedule')
if(file!=='-'){
 const src=read(file)
 if(seed<src.holdEnd&&src.seed<next)throw Error('Overlapping schedule')
 group.Trained=src.best??src
}
await withPool(async(play,usage)=>{
 const records={},reports={}
 for(const id of list.split(',')){
   if(!Object.hasOwn(group,id))throw Error('Unknown candidate')
   const start=usage.ms
   const games=await play(tasks.flatMap(q=>pairs(group[id],rivals[q.enemy],q.seed,n,q.condition,1500)))
   const rows=records[id]=games.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
   const by=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[k,summarize(rows.filter(r=>r[key]===k))]))
   const bias=rows.reduce((s,g)=>s+g.hp[0]-g.hp[1],0)/rows.length
   const q=reports[id]={...summarize(rows),bias,by:by('enemy'),modes:by('condition'),ms:usage.ms-start}
   for(const ref of ['Tidal','Static','Aim'])if(records[ref]&&id!==ref)q[ref]=transitions(rows,records[ref],seed)
   console.log(id,q.w,q.l,q.d,Math.round(bias),Object.values(q.by).map(r=>r.w+'/'+r.l),Math.round(usage.ms/1000)+'s')
   save('runs/s7/'+name+'.json',{seed,n,next,tasks,records,reports,usage,group})
 }
},Number(process.env.S4_MAX_WORKERS||3))
