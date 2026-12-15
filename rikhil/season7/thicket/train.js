import {game,pair,rivals,modes8} from './games.js'
import {read,save,count} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
export const file=(task,b)=>'runs/s7/thicket-'+task+'-'+b+'.json'
export function pool(id){
 if(rivals["GT"+id+"2"])return [0,1,2].map(k=>"GT"+id+k)
 const rows=read(file('mine',id))
 if(rows.length!==4)throw Error('incomplete pool')
 const seen=new Set(Object.values(rivals).map(r=>JSON.stringify(r)))
 const entries=[]
 for(const q of rows.flat().sort((a,b)=>b.score-a.score)){
   const key=JSON.stringify(q.model)
   if(seen.has(key))continue
   seen.add(key)
   const name='GT'+id+entries.length
   rivals[name]=q.model;entries.push(name)
   if(entries.length===3)break
 }
 return entries
}
const rand=rng(1703000000)
function design(seed,n,offset){
 const enemies=['GT','GTA0','GT0','GTA1','GT','GTA2','GT1','GTA0','GT2']
 const modes=['burst','sampled','half','uneven','burst','open','sampled','half','physics','center','short']
 return Array.from({length:n},(_,i)=>pair(seed+i,enemies[(i+offset)%9],modes[(i+offset)%11])).flat()
}
export function trial(jobs,p){
 const rows=jobs.map(q=>game(q,p))
 const score=rows.reduce((s,r)=>s+r.result+.12*(r.hp[0]-r.hp[1])/280-.13*r.result*r.ticks/1500,0)
 return {p,...count(rows),score,changes:rows.filter(r=>r.changes).length}
}
export const a={gap:240,margin:10,trap:6,bullet:1.5,flank:1,wall:2,follow:.5,lock:.8,orbit:1,screen:1,chase:.8,base:.2,
 move:true,aim:true,lane:1,stack:1,lead:.7,drift:1,center:1.4,extra:0,open:1}
const limits={gap:[40,560],margin:[0,38],trap:[0,15],bullet:[0,6],flank:[0,3],follow:[-2,3],orbit:[0,3],
 screen:[0,4],chase:[-1,3],base:[0,3],lane:[0,2],stack:[.5,1.3],lead:[.3,1.4],drift:[0,1.5],center:[.6,3],extra:[-3,6],open:[0,4]}
export function mutate(p){
 const q={...p}
 for(const [k,[l,h]] of Object.entries(limits))if(rand()<.45)
   q[k]=Math.min(h,Math.max(l,p[k]+(rand()-rand())*(h-l)*.66))
 return q
}
if(import.meta.main){
 pool('A')
 let elites=[a,{...a,gap:70,lane:0,orbit:0,bullet:0},{...a,move:false},{...a,aim:false,gap:420}]
 const history=[]
 for(let i=0;i<8;i++){
   const jobs=design(1703100000+i*100,8,i*8)
   const candidates=[...elites,...Array.from({length:5},(_,j)=>mutate({...elites[j%4],move:rand()>.1,aim:rand()>.2}))]
   const rows=candidates.map(p=>trial(jobs,p)).sort((a,b)=>b.score-a.score)
   const base=trial(jobs,null)
   console.log(i,base.w,rows.map(q=>q.w),rows[0].changes)
   history.push([base,...rows])
   elites=rows.slice(0,4).map(r=>r.p)
   save(file('train',0),history)
 }
 const jobs=design(1703200000,48,0)
 const candidates=[null,...elites,...elites.map(p=>({...p,gated:true}))]
 const screen=candidates.map(p=>trial(jobs,p))
 const model=screen.slice(1).sort((a,b)=>b.score-a.score)[0].p
 save(file('select',0),{screen,model})
 console.log(screen.map(r=>r.w),model)
}
