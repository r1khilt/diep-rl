import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {path,jobs,ids,opponent} from './roll.js'
import {choose} from './index.js'

export const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
export function load(phase,rep,parts){
 const rows=[],shards=[]
 let games=0,ticks=0,n,limit
 assert.ok(Number.isInteger(parts)&&parts>0)
 for(let part=0;part<parts;part++){
   const input=read(path(phase,rep,part))
   n??=input.n;limit??=input.limit
   const plan=jobs(phase,rep,n,part,parts)
   assert.deepEqual([input.phase,input.rep,input.part,input.parts,input.n,input.limit,input.rows.length],
     [phase,rep,part,parts,n,limit,plan.length])
   let count=0,total=0
   for(const [i,r] of input.rows.entries()){
     const {x,tick,rows:out,...q}=r
     assert.deepEqual(q,plan[i])
     assert.ok(x===null?tick===null:x.length===38&&x.every(Number.isFinite)&&Number.isInteger(tick))
     assert.equal(out.length,x?3:1)
     for(const [result,t,a,b] of out){
       assert.equal(result,Number(a>0)-Number(b>0))
       assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Number.isInteger(t)&&t>0&&t<=limit)
       count++;total+=t
     }
     rows.push(r)
   }
   assert.deepEqual([count,total],[input.games,input.ticks])
   games+=count;ticks+=total;shards.push(digest(input))
 }
 rows.sort((a,b)=>a.seed-b.seed||a.seat-b.seat)
 const policies=ids.flatMap(id=>Array.from({length:phase==='train'?n:1},(_,i)=>digest(opponent(id,phase,i,rep))))
 return {rows,policies:[...new Set(policies)],usage:{phase,rep,parts,n,limit,games,ticks,shards}}
}
export function disjoint(a,b){
 const seen=new Set(a.policies)
 assert.ok(!b.policies.some(p=>seen.has(p)),'Repeated policy across partitions')
}
// Positive ridge regularization gives a positive definite system.
// Solve both action contrasts with the same elimination.
export function ridge(rows,{lambda,hp,core,margin}){
 const keys=core?[0,1,2,3,4,5,6,7,8,9,11,12,13,19,20,30,31,32,33,34,35]:Array.from({length:38},(_,i)=>i)
 const d=keys.length,M=keys.map(()=>new Float64Array(d+2))
 assert.ok(lambda>0)
 let n=0
 const utility=([r,t,a,b])=>.5*r+hp*(a-b)/200
 for(const row of rows){
   if(!row.x)continue
   n++
   const x=keys.map(k=>row.x[k])
   const y=row.rows.map(utility)
   x.push(y[1]-y[0],y[2]-y[0])
   for(let i=0;i<d;i++)for(let j=0;j<d+2;j++)M[i][j]+=x[i]*x[j]
 }
 assert.ok(n)
 for(let i=1;i<d;i++)M[i][i]+=lambda*n
 for(let i=0;i<d;i++){
   const pivot=M[i][i]
   assert.ok(pivot>0)
   for(let j=i;j<d+2;j++)M[i][j]/=pivot
   for(let k=0;k<d;k++)if(k!==i){
     const scale=M[k][i]
     for(let j=i;j<d+2;j++)M[k][j]-=scale*M[i][j]
   }
 }
 const weights=[0,1].map(k=>{
   const w=Array(38).fill(0)
   keys.forEach((key,i)=>w[key]=M[i][d+k])
   return w
 })
 return {weights,margin}
}
export function decision(r,model){
 const arm=choose(model,r.x)
 return {arm,row:r.rows[arm]}
}
export function evaluate(rows,model){
 let gain=0,ss=0,flips=0
 const counts=[0,0,0]
 for(let i=0;i<rows.length;i+=2){
   let d=0
   for(const r of [rows[i],rows[i+1]]){
     const a=decision(r,model)
     d+=(a.row[0]-r.rows[0][0])/4
     if(r.x)counts[a.arm]++
     if(a.row[0]!==r.rows[0][0])flips++
   }
   gain+=d;ss+=d*d
 }
 const n=rows.length/2,delta=gain/n
 const se=Math.sqrt(Math.max(0,ss/n-delta*delta)/n)
 return {delta,se,flips,counts,score:delta-.5*se}
}
export const modelPath=rep=>'runs/s7/compassaim-model-'+rep+'.json'
export function fit(train,dev){
 disjoint(train,dev)
 const grid=[]
 for(const core of [true,false])for(const lambda of [.005,.05,.5])for(const hp of [0,.14]){
   const spec={core,lambda,hp}
   const fitted=ridge(train.rows,{...spec,margin:0})
   for(const margin of [0,.015]){
     const model={...fitted,margin}
     grid.push({spec:{...spec,margin},...evaluate(dev.rows,model)})
   }
 }
 grid.sort((a,b)=>b.score-a.score)
 return {model:ridge(train.rows,grid[0].spec),grid,train:train.usage,dev:dev.usage,
   policies:[...train.policies,...dev.policies]}
}
if(import.meta.main){
 const [rep,a,b]=process.argv.slice(2).map(Number)
 const result=fit(load('train',rep,a),load('dev',rep,b))
 save(modelPath(rep),result)
 console.log(result.grid.slice(0,3))
}
