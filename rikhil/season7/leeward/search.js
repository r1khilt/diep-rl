import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save,count} from '../../season6/common.js'
import {channels,classes,pair,play} from './games.js'
const bounds={gap:[80,650],margin:[4,42],boost:[0,1.4],avoid:[0,10],slide:[0,5],cut:[-2,2],lock:[0,2],follow:[-1,2],vertical:[0,3],base:[0,2],sprint:[0,3],straight:[0,1],lead:[.15,1.15],drift:[.3,1.3],hidden:[0,1],center:[.7,2.5]}
const keys=Object.keys(bounds)
const initial=[
 [220,15,1,4,2,1,.6,.9,.4,.3,1,.4,.7,.9,.4,1.3],
 [475,28,.5,6,4,-1,1,.3,.3,.1,.6,.2,.45,.8,.7,1.6],
 [120,10,.7,2,.3,.4,.7,1,1,.2,2,.9,.8,1,.5,1.1],
 [360,32,1,8,1.3,-1.6,1.7,.2,1.5,1,.3,.1,.5,.7,.2,2]]
export const decode=(a,id)=>({...Object.fromEntries(keys.map((k,i)=>[k,a[i]])),aim:true,irregular:id==='Hybrid'})
export const file=(part,id,b)=>'runs/s7/leeward-'+part+'-'+id+'-'+b+'.json'
const fitness=g=>g.result+.22*(g.hp[0]-g.hp[1])/180-.12*g.result*g.ticks/1500
function schedule(id,seed,j){
 const modes=id==='Hybrid'?['burst','uneven','short','burst','uneven']:['burst','uneven','short','center','sampled','open','half','physics']
 const suffix=['',0,1,'',2,'',0][j%7]
 return pair(seed+j,id+suffix,modes[j%modes.length])
}
function cell(id,jobs,p,limit){
 const g=jobs.map(q=>play(q,p?{[id]:p}:'GRU',limit))
 return {p,...count(g),activated:g.filter(r=>r.changes).length,score:g.reduce((s,r)=>s+fitness(r),0)}
}
export function train(id,b,gens,size,n){
 const seed=1600010000+b*100000+classes.indexOf(id)*45000
 const rand=rng(seed),history=[]
 const normal=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())
 let top=initial
 for(let t=0;t<gens;t++){
   const jobs=Array.from({length:n},(_,i)=>schedule(id,seed,t*n+i)).flat()
   const pool=t?[top[0]]:initial.slice()
   while(pool.length<size-1)pool.push(keys.map((k,i)=>{
     const [lo,hi]=bounds[k],u=top.reduce((s,x)=>s+x[i],0)/top.length
     const sd=Math.sqrt(top.reduce((s,x)=>s+(x[i]-u)**2,0)/top.length)
     return Math.min(hi,Math.max(lo,u+normal()*Math.max(sd,(hi-lo)*.115)))
   }))
   const baseline=cell(id,jobs,null,900)
   const rows=pool.map(a=>({...cell(id,jobs,decode(a,id),900),a})).sort((x,y)=>y.score-x.score)
   top=rows.slice(0,Math.max(3,Math.floor(size/4))).map(q=>q.a)
   history.push([baseline,...rows])
   save(file('search',id,b),{id,b,gens,size,n,history})
   console.log(id,t,baseline.w,rows[0].w,rows[0].activated,rows[0].ticks)
 }
}
export function select(id,b,n){
 const data=read(file('search',id,b))
 assert.equal(data.history.length,data.gens)
 const best=data.history.map(g=>g[1].a)
 const mean=decode(keys.map((_,i)=>best.reduce((s,q)=>s+q[i],0)/best.length),id)
 const jobs=Array.from({length:n},(_,j)=>schedule(id,1600040000+b*100000+classes.indexOf(id)*45000,j)).flat()
 const candidates=[null,mean,...best.slice(-3).map(a=>decode(a,id)),{...mean,aim:false},{...mean,irregular:!mean.irregular}]
 const rows=candidates.map(p=>{
   const row=cell(id,jobs,p,1500)
   console.log(id,row.w,row.l,row.d,row.activated,row.ticks)
   return row
 })
 const winner=rows.slice(1).sort((a,b)=>(b.w-b.l)-(a.w-a.l)||b.score-a.score)[0]
 save(file('select',id,b),{id,b,n,rows,head:winner.p})
}
if(import.meta.main){
 const [task,id,b,g,s,n]=process.argv.slice(2)
 assert.ok(classes.includes(id)&&Number.isInteger(+b)&&+b>=0&&+b<80&&Number.isInteger(+g)&&+g>0&&+g<5000)
 if(task==='train'){
   assert.ok(Number.isInteger(+n)&&+n>0&&Number.isInteger(+s)&&+s>=5&&+g*+n<29000)
   train(id,+b,+g,+s,+n)
 }else{assert.equal(task,'select');select(id,+b,+g)}
}
