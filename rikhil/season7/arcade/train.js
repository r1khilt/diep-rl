import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {train,play,schedule} from './game.js'
import {choose,names} from './index.js'
export function fit(rows,lambda=34){
 const n=rows[0].x.length
 const w=names.slice(1).map((_,k)=>{
   const a=Array.from({length:n},()=>new Float64Array(n+1))
   for(const {x,y} of rows)for(let i=0;i<n;i++){
    for(let j=0;j<n;j++)a[i][j]+=x[i]*x[j]
    a[i][n]+=x[i]*(y[k+1]-y[0])
   }
   for(let i=0;i<n;i++)a[i][i]+=lambda
   for(let i=0;i<n;i++){
     const d=a[i][i]
     for(let j=i;j<=n;j++)a[i][j]/=d
     for(let h=0;h<n;h++)if(h!==i){
       const q=a[h][i]
       for(let j=i;j<=n;j++)a[h][j]-=q*a[i][j]
     }
   }
   return a.map(q=>q[n])
 })
 return {w,margin:.018}
}
export function stats(rows,model){
 const counts=names.map(()=>0),sums=names.map(()=>0)
 let value=0
 for(const {x,y} of rows){
   const id=choose(model,x)
   counts[id]++
   value+=y[id]
   y.forEach((v,i)=>sums[i]+=v)
 }
 return {n:rows.length,counts,means:sums.map(v=>v/rows.length),selected:value/rows.length}
}
if(import.meta.main){
 const n=Number(process.argv[2]||12)
 assert.ok(n>0&&n<=500)
 const rows=[],usage={jobs:0,ticks:0},conditions=['short','half','sampled','burst','uneven','jitter']
 let mode
 for(const q of schedule(1691000000,n,train,conditions)){
   if(mode!==q.condition){mode=q.condition;console.log(mode,usage,rows.length)}
   const run=fixed=>{
    const g=play(q,train[q.enemy],{fixed})
    usage.jobs++;usage.ticks+=g.ticks
    return g
   }
   const ref=run(0)
   if(!ref.decision)continue
   const games=[ref,run(1),run(2),run(3)]
   for(const g of games)assert.deepEqual(g.decision,ref.decision)
   rows.push({seed:q.seed,x:ref.decision.x,y:games.map(g=>(1+g.result)/2)})
 }
 const folds=Array.from({length:4},(_,i)=>{
   const model=fit(rows.filter(r=>r.seed%4!==i))
   return stats(rows.filter(r=>r.seed%4===i),model)
 })
 const model=fit(rows)
 save('season7/arcade/local.json',model)
 save('season7/arcade/training.json',{n,usage,folds,training:stats(rows,model)})
 console.log(usage,folds,stats(rows,model))
}
