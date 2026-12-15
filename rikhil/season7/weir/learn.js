import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {schedule,play} from './game.js'
import {rivals,target} from './fit.js'
import {delays,select} from './tide.js'
export function fit(rows){
 const n=rows[0].x.length
 const w=delays.slice(1).map((_,k)=>{
  const a=Array.from({length:n},()=>new Float64Array(n+1))
  for(const {x,y} of rows)for(let i=0;i<n;i++){
    for(let j=0;j<n;j++)a[i][j]+=x[i]*x[j]
    a[i][n]+=x[i]*(y[k+1]-y[0])
  }
  for(let i=0;i<n;i++)a[i][i]+=i===0?2:16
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
 return {w,threshold:.025}
}
export function evaluate(rows,model){
 const totals=delays.map(()=>0),picks=delays.map(()=>0)
 let value=0
 for(const {x,y} of rows){
  const k=select(model,x)
  y.forEach((v,i)=>totals[i]+=v)
  picks[k]++
  value+=y[k]
 }
 return {n:rows.length,totals,picks,value}
}
if(import.meta.main){
 const n=Number(process.argv[2]||20)
 const p={...read('season7/weir/tidefit.json').model,learned:true}
 const enemies={...target,...rivals(1935300000,3)}
 const rows=[],usage={jobs:0,ticks:0}
 let mode
 for(const q of schedule(1935400000,n,enemies,['burst','reduced','heavy','centerLoss'])){
  if(mode!==q.condition){mode=q.condition;console.log(mode,usage.jobs,rows.length)}
  const run=fixed=>{
    const g=play(q,enemies[q.enemy],{...p,fixed})
    usage.jobs++;usage.ticks+=g.ticks
    return g
  }
  const ref=run(0)
  if(!ref.x)continue
  const games=[ref,run(1),run(2),run(3)]
  for(const g of games)assert.deepEqual(g.x,ref.x)
  rows.push({seed:q.seed,x:ref.x,y:games.map(g=>(1+g.result)/2)})
 }
 const folds=Array.from({length:4},(_,i)=>evaluate(rows.filter(g=>g.seed%4===i),fit(rows.filter(g=>g.seed%4!==i))))
 const model={...p,...fit(rows)}
 save('season7/weir/learned.json',model)
 const stats=evaluate(rows,model)
 save('season7/weir/learn.json',{usage,stats,n,folds})
 console.log(usage,stats,folds)
}
