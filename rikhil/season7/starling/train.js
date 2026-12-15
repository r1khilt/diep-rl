import {names,modes8,pair,game} from './games.js'
import {save,count,read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
export const file=(stage,b)=>'runs/s7/starling-'+stage+'-'+b+'.json'
const rand=rng(1650022222)
function design(seed,n){
 return Array.from({length:n},(_,i)=>pair(seed+i,names[i%2]+['',0,1,'',2][i%5],
 ['half','burst','uneven','half','sampled','open','burst','short','physics','center','half'][(i+Math.floor(i/11))%11])).flat()
}
function trial(jobs,p){
 const rows=jobs.map(q=>game(q,p))
 const score=rows.reduce((s,r)=>s+r.result+.12*(r.hp[0]-r.hp[1])/280-.15*r.result*r.ticks/1500,0)
 return {p,...count(rows),score,changes:rows.filter(r=>r.changes).length}
}
const a={move:true,drive:3,gap:90,slide:.5,avoid:7,turn:30,margin:14,hold:.25,lead:1,center:1.2,extra:2,mix:1}
const limits={drive:[1,6],gap:[40,490],slide:[0,4],avoid:[0,21],turn:[12,75],margin:[0,44],hold:[0,4],lead:[.3,1.4],center:[.6,3],extra:[-3,6],mix:[0,1]}
function mutate(p){
 const q={...p}
 for(const [k,[l,h]] of Object.entries(limits))if(rand()<.65)
   q[k]=Math.min(h,Math.max(l,p[k]+(rand()-rand())*(h-l)*.65))
 return q
}
if(import.meta.main){
 let elites=[a,{...a,move:false},{...a,mix:0},{...a,drive:5,slide:2,avoid:15}]
 const history=[]
 for(let i=0;i<10;i++){
   const jobs=design(1650100000+i*100,8+i%4)
   const pool=[...elites,...Array.from({length:6},(_,j)=>mutate({...elites[j%4],move:rand()>.15}))]
   const rows=pool.map(p=>trial(jobs,p)).sort((a,b)=>b.score-a.score)
   const base=trial(jobs,null)
   console.log(i,base.w,rows.map(q=>q.w),rows[0].changes)
   history.push([base,...rows])
   elites=rows.slice(0,4).map(r=>r.p)
   save(file('train',0),history)
 }
 const jobs=design(1650200000,56)
 const candidates=[null,...elites,...elites.map(p=>({...p,mix:0})),...elites.map(p=>({...p,gapOnly:true}))]
 const screen=candidates.map(p=>trial(jobs,p))
 const model=screen.slice(1).sort((a,b)=>b.score-a.score)[0].p
 save(file('select',0),{screen,model})
 console.log(screen.map(r=>r.w),model)
}
