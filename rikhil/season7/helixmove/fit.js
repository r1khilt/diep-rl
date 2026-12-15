import assert from 'node:assert/strict'
import {vector,decide} from './critic.js'
import {read,save} from '../../season6/common.js'
import {hash,schedule} from './shard.js'
import {config} from './config.js'
import {rng} from '../../sim/engine.js'

export function valid(data,c){
 assert.equal(data.done,true)
 assert.equal(data.hash,hash(c))
 const jobs=schedule(c)
 assert.equal(data.usage.jobs,jobs.length)
 assert.equal(data.rows.length,jobs.length/4)
 let ticks=0
 for(const [i,r] of data.rows.entries()){
   for(const k of ['seed','seat','condition','enemy','start'])assert.equal(r[k],jobs[i*4][k])
   if(r.features){
     assert.equal(r.features.length,33)
     assert.ok(r.features.every(x=>Number.isInteger(x)&&Math.abs(x)<=120))
     assert.ok(r.t>=r.start&&r.t<r.start+40)
   }
   assert.equal(r.outcomes.length,4)
   for(const row of r.outcomes){
     assert.ok(row.length===7&&row.every(Number.isFinite))
     assert.equal(row[0],r.outcomes[0][0])
     if(!row[6])assert.deepEqual(row,r.outcomes[0])
     ticks+=row[5]
   }
 }
 assert.equal(ticks,data.usage.ticks)
 return data.rows.filter(r=>r.features)
}
export const reward=([,early,late,last,won])=>.4*early+.4*late+.2*last+30*won
export function fit(rows,lambda=90,shuffle=false){
 const random=rng(1500300000),n=vector(rows[0].features,1).length
 const A=Array.from({length:n},()=>new Float64Array(n+1))
 const labels=rows.map(r=>r.outcomes.map(o=>reward(o)-reward(r.outcomes[0])))
 if(shuffle)for(let i=labels.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[labels[i],labels[j]]=[labels[j],labels[i]]
 }
 for(const [index,r] of rows.entries())for(let i=1;i<=3;i++){
   const x=vector(r.features,i)
   const y=Math.max(-35,Math.min(35,labels[index][i]))
   for(let a=0;a<n;a++){
     for(let b=0;b<n;b++)A[a][b]+=x[a]*x[b]
     A[a][n]+=x[a]*y
   }
 }
 for(let i=0;i<n;i++)A[i][i]+=i?lambda:1
 // Positive regularization guarantees a strictly positive pivot.
 for(let i=0;i<n;i++){
   const d=A[i][i]
   assert.ok(d>0)
   for(let j=i;j<=n;j++)A[i][j]/=d
   for(let k=0;k<n;k++)if(k!==i){
     const m=A[k][i]
     for(let j=i;j<=n;j++)A[k][j]-=m*A[i][j]
   }
 }
 return A.map(q=>+q[n].toFixed(8))
}
export function assess(rows,policy){
 const actions=[0,0,0,0],gain=[0,0,0,0],sums=[0,0,0,0]
 for(const r of rows){
   const i=typeof policy==='number'?policy:decide(policy.net,r.features,policy.threshold)
   actions[i]++
   for(const [j,k] of [1,2,3,4].entries()){
     const change=r.outcomes[i][k]-r.outcomes[0][k]
     gain[j]+=change
   }
   for(let k=0;k<4;k++)sums[k]+=reward(r.outcomes[k])-reward(r.outcomes[0])
 }
 return {n:rows.length,actions,gain:gain.map(v=>v/rows.length),fixed:sums.map(v=>v/rows.length)}
}
export function train(rows){
 // Both seats stay in the same split. Condition and enemy cycle every six starts.
 const training=rows.filter(r=>Math.floor(r.seed/6)%5!==0)
 const check=rows.filter(r=>Math.floor(r.seed/6)%5===0)
 const net=fit(training),noise=fit(training,90,true)
 const policy={net,threshold:1,start:24,period:32}
 const placebo={...policy,net:noise}
 return {policy,placebo,training:training.length,diagnostics:[-1,0,1,2,3].map(threshold=>
   ({threshold,...assess(check,{net,threshold})})),control:assess(check,placebo)}
}
if(import.meta.main){
 const stage=process.argv[2]??'pilot'
 const data=read('runs/s7/helixmove-'+stage+'.json')
 const rows=valid(data,config(stage))
 const record=train(rows)
 console.log(record.training,record.diagnostics,record.control)
 save('runs/s7/helixmove-fit-'+stage+'.json',{stage,...record})
}
