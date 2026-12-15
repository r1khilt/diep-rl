import {rng} from '../../sim/engine.js'
import {choose} from './context.js'
import assert from 'node:assert/strict'

function average(row){
 const v=row.games.map(([score,t,h,k])=>score/2+.09*(h/row.hp-k/178))
 const m=v.reduce((a,b)=>a+b,0)/v.length
 return v.map(q=>q-m)
}
const rnd=x=>+x.toFixed(7)
const mag=a=>a.reduce((s,t)=>s+t*t,0)
const total=(rows,m)=>{
 const a=Array(m).fill(0)
 for(const r of rows)for(let j=0;j<m;j++)a[j]+=r.y[j]
 return a
}
// Extremely randomized trees. A single partition regresses treatment
// effects for every option, removing the difficulty of the common start.
export function fit(rows,{depth=4,min=18,count=80,tests=38,seed=1670800000}={}){
 const r=rng(seed),m=rows[0].games.length
 const data=rows.filter(t=>t.x).map(t=>({x:t.x,y:average(t)}))
 assert.ok(data.length)
 const mean=total(data,m).map(t=>t/data.length)
 const tree=(pool,d)=>{
   const n=pool.length,y=total(pool,m)
   let at,cut,best=mag(y)/n
   if(d&&n>=min*2)for(let j=0;j<tests;j++){
     const col=Math.floor(r()*pool[0].x.length)
     const a=pool[Math.floor(r()*n)].x[col],b=pool[Math.floor(r()*n)].x[col]
     if(a===b)continue
     const threshold=(a+b)/2
     const l=Array(m).fill(0)
     let k=0
     for(const q of pool)if(q.x[col]<threshold){
       k++
       for(let i=0;i<m;i++)l[i]+=q.y[i]
     }
     if(k<min||n-k<min)continue
     const gain=mag(l)/k+mag(y.map((v,i)=>v-l[i]))/(n-k)
     if(gain>best){best=gain;at=col;cut=threshold}
   }
   if(at===undefined)return {vote:y.map((v,i)=>rnd((v-mean[i]*n)/((n+8)*count)))}
   return {at,cut,left:tree(pool.filter(q=>q.x[at]<cut),d-1),right:tree(pool.filter(q=>q.x[at]>=cut),d-1)}
 }
 return {bias:mean.map(rnd),trees:Array.from({length:count},()=>tree(data.filter(()=>r()<.78),depth))}
}
export function validate(rows){
 const m=rows[0].games.length
 const options=[{depth:2,min:40},{depth:4,min:20},{depth:6,min:12}]
 const out=[]
 for(const opt of options){
   const predictions=Array(rows.length)
   for(let j=0;j<5;j++){
     const model=fit(rows.filter(q=>q.seed%5!==j),opt)
     for(const [i,q] of rows.entries())if(q.seed%5===j)predictions[i]=q.x?choose(model,q.x):0
   }
   const score=rows.reduce((v,q,i)=>v+(q.games[predictions[i]][0]+1)/2,0)
   out.push({opt,score,uses:Array.from({length:m},(_,j)=>predictions.filter(t=>t===j).length)})
 }
 const fixed=Array.from({length:m},(_,j)=>rows.reduce((v,q)=>v+(q.games[j][0]+1)/2,0))
 out.sort((a,b)=>b.score-a.score)
 const changed=rows.filter(q=>q.games.some(g=>g[0]!==q.games[0][0])).length
 return {fixed,out,changed,model:fit(rows,out[0].opt)}
}
