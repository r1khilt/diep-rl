import {createCascade} from '../cascade/index.js'
import {compile} from '../cascade/network.js'

// Compatible with the existing cascade dispatcher and frozen pilot.
export function createPrismShift(weights,side,base){
 return createCascade(weights,side,base)
}
export function target(branches){
 const r=branches.map(b=>b.balance/70+.75*b.result)
 const mu=r.reduce((s,x)=>s+x,0)/3
 const scale=Math.sqrt(.16+r.reduce((s,x)=>s+(x-mu)**2,0)/3)
 return r.slice(1).map(x=>(x-r[0])/scale)
}
export function fit(rows,seed,lambda=36){
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1
 const array=(n,f)=>Array.from({length:n},(_,i)=>f(i))
 const n=64
 const layers=[{w:array(22*n,()=>random()*.55),b:array(n,random)},
 {w:array(n*n,()=>random()*.32),b:array(n,random)}]
 const features=x=>{
   for(const {w,b} of layers)x=b.map((v,i)=>Math.tanh(x.reduce((s,z,j)=>s+z*w[i*x.length+j],v)))
   return [...x,1]
 }
 const a=array(n+1,i=>new Float64Array(n+3))
 for(const row of rows){
   const x=features(row.first.x),y=target(row.branches)
   for(let i=0;i<=n;i++){
     for(let j=0;j<=n;j++)a[i][j]+=x[i]*x[j]
     a[i][n+1]+=x[i]*y[0]
     a[i][n+2]+=x[i]*y[1]
   }
 }
 // Ridge normal equations, positive definite even with constant features.
 for(let i=0;i<=n;i++)a[i][i]+=i===n?1:lambda
 for(let i=0;i<=n;i++){
   const d=a[i][i]
   for(let j=i;j<n+3;j++)a[i][j]/=d
   for(let k=0;k<=n;k++)if(k!==i){
     const q=a[k][i]
     for(let j=i;j<n+3;j++)a[k][j]-=q*a[i][j]
   }
 }
 const w=[0,1,2,3].flatMap(k=>array(n,i=>k<2?a[i][n+1+k]:0))
 return [...layers,{w,b:[a[n][n+1],a[n][n+2],0,0]}]
}
export function score(rows,model){
 const predict=compile(model),picks=[0,0,0]
 let sum=0
 for(const row of rows){
   const id=predict(row.first.x).id
   picks[id]++
   const [base]=row.branches,b=row.branches[id]
   sum+=(b.balance-base.balance)/70+.75*(b.result-base.result)
 }
 return {picks,delta:sum/rows.length}
}
