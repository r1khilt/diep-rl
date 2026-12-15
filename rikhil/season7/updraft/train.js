import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save,count} from '../../season6/common.js'
import {names,modes8,pair,game} from './games.js'
const bounds={turn:[-.5,1.5],arc:[-.5,1.5],lead:[.35,1.5],extra:[-2,6],self:[.4,1.4],base:[0,2],range:[80,620],
 slide:[0,4],period:[12,90],cut:[-2,3],follow:[-1,2.5],center:[.5,3],dodge:[0,8]}
const keys=Object.keys(bounds)
export const initial=[
 [.5,.5,1,2,.9,1,140,0,40,1,1,1.2,0],
 [.2,.1,.65,2,1,.1,410,2.2,56,1,.7,1.5,3],
 [.15,.15,.85,0,.75,.7,190,.2,30,-1.2,.3,1.1,1.5],
 [.8,.25,1,2,.95,.2,350,1,22,2,1,1.2,6]]
export const decode=(a,id)=>({...Object.fromEntries(keys.map((k,i)=>[k,a[i]])),move:true,dodge:id==='Booster'?a[12]:0})
export const file=(task,id,b)=>'runs/s7/updraft-'+task+'-'+id+'-'+b+'.json'
const fitness=(r,id)=>r.result===-1?(id==='TriAngle'?-4:-2):r.result+.12*(r.hp[0]-r.hp[1])/280-.12*r.result*r.ticks/1500
function cell(jobs,p,id,limit){
 const games=jobs.map(q=>game(q,p?{[id]:p}:null,limit))
 const score=games.reduce((s,r)=>s+fitness(r,id),0)
 return {p,...count(games),score,active:games.filter(q=>q.changes).length,wrong:games.filter(q=>q.kind&&q.kind!==id).length}
}
function design(id,seed,i){
 const modes=id==='Booster'?['burst','uneven','sampled','half','short','burst','uneven']:['center','physics','open','sampled','center','half','burst','uneven']
 return pair(seed+i,id+['',0,'',1,2][i%5],modes[i%modes.length])
}
export function train(id,b,gens,size,n){
 const seed=1620010000+b*100000+names.indexOf(id)*45000
 const rand=rng(seed),history=[]
 const normal=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.sin(2*Math.PI*rand())
 let top=initial
 for(let t=0;t<gens;t++){
   const jobs=Array.from({length:n},(_,i)=>design(id,seed,t*n+i)).flat()
   const pool=t?[top[0]]:initial.slice()
   while(pool.length<size-1)pool.push(keys.map((k,i)=>{
     const [lo,hi]=bounds[k],u=top.reduce((s,x)=>s+x[i],0)/top.length
     const sd=Math.sqrt(top.reduce((s,x)=>s+(x[i]-u)**2,0)/top.length)
     return Math.min(hi,Math.max(lo,u+normal()*Math.max(sd,(hi-lo)*.10)))
   }))
   const baseline=cell(jobs,null,id,840)
   const rows=pool.map(a=>({...cell(jobs,decode(a,id),id,840),a})).sort((a,b)=>b.score-a.score)
   top=rows.slice(0,Math.max(3,Math.floor(size/4))).map(r=>r.a)
   history.push([baseline,...rows])
   console.log(id,t,baseline.w,baseline.l,rows[0].w,rows[0].l,rows[0].active,rows[0].wrong)
   save(file('train',id,b),{id,b,gens,size,n,history})
 }
}
export function select(id,b,n){
 const data=read(file('train',id,b))
 assert.equal(data.history.length,data.gens)
 const best=data.history.map(g=>g[1].a)
 const mean=decode(keys.map((_,i)=>best.reduce((s,q)=>s+q[i],0)/best.length),id)
 const seed=1620040000+b*100000+names.indexOf(id)*45000
 const jobs=Array.from({length:n},(_,i)=>design(id,seed,i)).flat()
 const candidates=[null,mean,...best.slice(-2).map(a=>decode(a,id)),decode(initial[0],id),
   {...mean,turn:0,arc:0},{...mean,move:false},{...mean,dodge:0}]
 const rows=candidates.map(p=>{
   const row=cell(jobs,p,id,1500)
   console.log(id,row.w,row.l,row.d,row.active,row.wrong)
   return row
 })
 const winner=rows.slice(1).sort((a,b)=>b.score-a.score)[0]
 save(file('select',id,b),{id,b,n,rows,head:winner.p})
}
if(import.meta.main){
 const [task,id,b,g,s,n]=process.argv.slice(2)
 assert.ok(names.includes(id)&&Number.isInteger(+b)&&+b>=0&&+b<80&&Number.isInteger(+g)&&+g>0&&+g<5000)
 if(task==='train'){
   assert.ok(Number.isInteger(+n)&&+n>0&&Number.isInteger(+s)&&+s>=5&&+g*+n<29000)
   train(id,+b,+g,+s,+n)
 }else{assert.equal(task,'select');select(id,+b,+g)}
}
