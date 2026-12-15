import {save,read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {variants,rivals} from './variants.js'
const [name='undertow-control',begin='975000000',count='3',list='Helm,Cover,Duelist',modes='standard',panel='Tidal',path='-']=process.argv.slice(2)
const seed=+begin,n=+count,group={...variants}
let next=seed
const tasks=modes.split(',').flatMap(condition=>panel.split(',').map(enemy=>{
 if(!Object.hasOwn(rivals,enemy))throw Error('Unknown rival')
 const q={condition,enemy,seed:next}
 next+=n
 return q
}))
if(!/^undertow[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed<975000000||next>980000000||!Number.isInteger(n)||n<1)throw Error('Invalid Undertow schedule')
if(path!=='-'){
 const src=read(path)
 if(seed<src.holdEnd&&src.seed<next)throw Error('Overlapping starts')
 group.Trained=src.best??src
}
await withPool(async(play,usage)=>{
 const records={},reports={}
 for(const id of list.split(',')){
   if(!Object.hasOwn(group,id))throw Error('Unknown candidate '+id)
   const games=await play(tasks.flatMap(q=>pairs(group[id],rivals[q.enemy],q.seed,n,q.condition,1500)))
   const rows=records[id]=games.map((r,i)=>({...brief(r),enemy:tasks[Math.floor(i/(2*n))].enemy}))
   const by=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].map(k=>[k,summarize(rows.filter(r=>r[key]===k))]))
   const bias=rows.reduce((s,g)=>s+g.hp[0]-g.hp[1],0)/rows.length
   const q=reports[id]={...summarize(rows),bias,by:by('enemy'),modes:by('condition')}
   for(const ref of ['Helm','Cover','Passive'])if(records[ref]&&id!==ref)q[ref]=transitions(rows,records[ref],seed)
   console.log(id,q.w,q.l,q.d,Math.round(bias),Object.values(q.modes).map(r=>r.w+'/'+r.l),Math.round(usage.ms/1000)+'s')
   save('runs/s7/'+name+'.json',{seed,n,next,tasks,records,reports,usage,group})
 }
},Number(process.env.S4_MAX_WORKERS||2))
