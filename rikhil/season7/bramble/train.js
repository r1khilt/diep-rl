import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {count,save,read} from '../../season6/common.js'
import {pair,play} from './games.js'
const bounds={gap:[120,740],slide:[0,5],flank:[-1,4],follow:[-1,2],bias:[-2,2],base:[0,2],margin:[0,42],avoid:[0,12],lead:[.1,1.25],drift:[.2,1.5],center:[.5,3],open:[0,4]}
export const starts=[
 [450,2,1,.2,.4,.2,10,3,.7,.9,1.3,0],
 [280,4,2,1,1,0,20,6,.6,.8,1,1],
 [660,2,1,0,-1,.3,30,4,.8,1,1.5,2],
 [520,0,.5,.3,0,1,10,1,.5,.8,2,3]
]
const keys=Object.keys(bounds)
export const decode=a=>({...Object.fromEntries(keys.map((k,i)=>[k,a[i]])),aim:true})
const reward=g=>g.result+.2*(g.hp[0]-g.hp[1])/180-.1*g.result*g.ticks/1500
export const file=(task,id,b)=>'runs/s7/bramble-'+task+'-'+id+'-'+b+'.json'
export function train(id,b,gens,size,n){
 const seed=1550010000+b*100000+(id==='Mega'?50000:0),random=rng(seed)
 const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(Math.PI*2*random())
 const history=[]
 let elite=starts
 for(let g=0;g<gens;g++){
   const jobs=Array.from({length:n},(_,i)=>{
     const j=g*n+i
     return pair(seed+j,id+(j%5===2?'Chase':''),['burst','uneven','burst','uneven','short'][j%5])
   }).flat()
   const pool=[null,...(g?[elite[0]]:starts)]
   while(pool.length<size)pool.push(keys.map((k,i)=>{
     const [lo,hi]=bounds[k],mean=elite.reduce((s,a)=>s+a[i],0)/elite.length
     const sd=Math.sqrt(elite.reduce((s,a)=>s+(a[i]-mean)**2,0)/elite.length)
     return Math.min(hi,Math.max(lo,mean+normal()*Math.max(sd,.1*(hi-lo))))
   }))
   const rows=pool.map(a=>{
     const games=jobs.map(q=>play(q,a?{[id]:decode(a)}:null,850))
     const score=games.reduce((s,r)=>s+reward(r),0)/games.length
     return {a,score,...count(games),changed:games.filter(g=>g.changes).length}
   })
   elite=rows.slice(1).sort((a,b)=>b.score-a.score).slice(0,Math.max(3,Math.floor(size/4))).map(r=>r.a)
   history.push(rows)
   console.log(id,g,rows[0].w,rows.find(q=>q.a===elite[0]).w,rows[1].changed)
   save(file('train',id,b),{id,b,gens,size,n,history})
 }
}
export function select(id,b,n){
 const {history,gens}=read(file('train',id,b))
 assert.equal(history.length,gens)
 const winners=history.map(h=>h.slice(1).sort((a,b)=>b.score-a.score)[0].a)
 const mean=keys.map((_,i)=>winners.reduce((s,q)=>s+q[i],0)/winners.length)
 const candidates=[null,decode(mean),...winners.slice(-3).map(decode),{...decode(mean),aim:false},{...decode(mean),open:0}]
 const jobs=Array.from({length:n},(_,i)=>pair(1550010000+b*100000+(id==='Mega'?50000:0)+20000+i,id+(i%4===3?'Chase':''),['burst','uneven','short'][i%3])).flat()
 const rows=candidates.map(p=>{
   const games=jobs.map(q=>play(q,p?{[id]:p}:null))
   const score=games.reduce((s,r)=>s+reward(r),0)
   console.log(id,p?.gap,count(games))
   return {p,score,...count(games)}
 })
 const rank=rows.slice(1).sort((a,b)=>(b.w-b.l)-(a.w-a.l)||b.score-a.score)
 save(file('select',id,b),{id,b,n,rows,config:rank[0].p})
}
if(import.meta.main){
 const [task,id,b,g,s,n]=process.argv.slice(2)
 assert.ok(['Tri','Mega'].includes(id)&&Number.isInteger(+b)&&+b>=0&&+b<80&&Number.isInteger(+g)&&+g>=1&&+g<5000)
 if(task==='train'){
   assert.ok(+g*+n<20000&&Number.isInteger(+s)&&+s>=5&&Number.isInteger(+n)&&+n>0)
   train(id,+b,+g,+s,+n)
 }else{assert.equal(task,'select');select(id,+b,+g)}
}
