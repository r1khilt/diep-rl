import assert from 'node:assert/strict'
import {solve,dot,responses,cycles} from '../exploiters/equilibrium.js'
import {schedule} from './run.js'

export const uniform=n=>Array(n).fill(1/n)
export function normalized(values){
 assert.ok(values.every(v=>Number.isFinite(v)&&v>=0))
 const total=values.reduce((a,b)=>a+b,0)
 assert.ok(total>0)
 return values.map(v=>v/total)
}
export const best=x=>x.indexOf(Math.max(...x))
export const mix=(a,b,f)=>a.map((v,i)=>(1-f)*v+f*b[i])
const average=xs=>xs.reduce((s,x)=>s+x,0)/xs.length
export function matrix({config,records}){
 const rows=Object.keys(config.players),cols=Object.keys(config.bench)
 const A=rows.map(()=>cols.map(()=>[]))
 const tasks=schedule(config)
 assert.equal(tasks.length,records.length)
 for(const [i,q] of tasks.entries()){
  const j=cols.indexOf(q.enemy)
  for(const [k,id] of q.ids.entries()){
   const r=rows.indexOf(id),value=records[i][k][0]/2
   A[r][j].push(value)
   if(config.symmetric)A[j][r].push(-value)
  }
 }
 return {rows,cols,A:A.map((row,i)=>row.map((x,j)=>{
  if(config.symmetric&&i===j)return 0
  assert.equal(x.length,2*config.n*config.conditions.length)
  return average(x)
 }))}
}
export function inspect(packet){
 const {rows,A}=matrix(packet)
 const raw=solve(A),regular=solve(A,.28)
 const central=responses(A,uniform(A.length))
 const rank=rows.map((id,i)=>({id,raw:raw.weights[i],weight:regular.weights[i],
   reply:regular.values[i],mean:central[i]})).sort((a,b)=>b.weight-a.weight||b.mean-a.mean)
 return {rank,raw,regular,cycles:cycles(A),A,rows}
}
const transpose=A=>A[0].map((_,i)=>A.map(row=>row[i]))
const update=(prior,g,step)=>{
 const scale=Math.max(...g)
 return normalized(prior.map((p,i)=>p*Math.exp(step*(g[i]-scale))))
}
// The rival always places floor mass on a reference panel. Its remaining
// mass can concentrate on any pure response. Solve this rectangular game
// using two entropic mirror steps per iteration and average the predictors.
export function robust(A,prior,floor=.65,steps=6000){
 assert.ok(A.length>0&&prior.length>0&&Math.abs(prior.reduce((a,b)=>a+b,0)-1)<1e-8)
 assert.ok(prior.every(q=>q>=0)&&floor>=0&&floor<=1&&steps>0&&Number.isInteger(steps))
 assert.ok(A.every(row=>row.length===prior.length&&row.every(x=>Number.isFinite(x)&&Math.abs(x)<=.5)))
 const M=A.map(row=>row.map(v=>(1-floor)*v+floor*dot(row,prior)))
 const T=transpose(M)
 let p=uniform(A.length),q=uniform(prior.length)
 const x=p.map(()=>0),y=q.map(()=>0)
 const next=(a,b)=>[update(p,responses(M,b),1),update(q,responses(T,a).map(v=>-v),1)]
 for(let i=0;i<steps;i++){
  const [u,v]=next(p,q)
  for(let j=0;j<x.length;j++)x[j]+=u[j]
  for(let j=0;j<y.length;j++)y[j]+=v[j]
  ;[p,q]=next(u,v)
 }
 const weights=normalized(x),attack=normalized(y)
 const lower=Math.min(...responses(T,weights)),upper=Math.max(...responses(M,attack))
 return {weights,threat:mix(attack,prior,floor),lower,upper,gap:upper-lower}
}
export function chooseActor(weights,r){
 assert.ok(r>=0&&r<1)
 const p=normalized(weights)
 let cumulative=0
 for(let i=0;i<p.length;i++){
  cumulative+=p[i]
  if(r<cumulative)return i
 }
 return p.findLastIndex(v=>v>0)
}
