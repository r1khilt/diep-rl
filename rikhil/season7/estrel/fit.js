import {train,core,run,file} from './games.js'
import {save} from '../../season6/common.js'
import {inputs,coast} from './intercept.js'
import assert from 'node:assert/strict'
export function ridge(n,lambda){
 const A=Array.from({length:n},(_,j)=>Float64Array.from({length:n+1},(_,k)=>j===k?lambda:0))
 let count=0
 return {
 add(x,y,weight){
  assert.equal(x.length,n)
  count++
  for(let i=0;i<n;i++){
   const a=A[i],v=x[i]*weight
   for(let j=0;j<=i;j++)a[j]+=v*x[j]
   a[n]+=v*y
  }
 },
 solve(){
  for(let i=0;i<n;i++)for(let j=0;j<i;j++)A[j][i]=A[i][j]
  for(let i=0;i<n;i++){
   const pivot=A[i][i]
   assert.ok(pivot>0)
   for(let j=i;j<=n;j++)A[i][j]/=pivot
   for(let k=0;k<n;k++)if(k!==i){
    const scale=A[k][i]
    for(let j=i;j<=n;j++)A[k][j]-=scale*A[i][j]
   }
  }
  return {count,w:A.map(a=>+a[n].toFixed(7))}
 }}
}
export function teacher(stage){
 const previous=[]
 return {observe(s,features){
  if(s.age)return
  while(previous.length&&s.t-previous[0].t>42)previous.shift()
  for(const b of previous){
   const h=s.t-b.t
   if(h<5||h%4>0)continue
   const c=coast(h)
   for(const j of [0,1]){
    const change=(j?s.b-b.y:s.a-b.x)-c*(j?b.vy:b.vx)
    const target=change/(h-c)
    stage.add(inputs(b.features[j],h),Math.max(-11,Math.min(11,target)),Math.min(1,(h-c)/12)**2)
   }
  }
  if(s.t%3===0)previous.push({t:s.t,x:s.a,y:s.b,vx:s.vx,vy:s.vy,features})
 }}
}
export const training={players:{School:{}},bench:train,seed:1793100000,conditions:core,n:10}
if(import.meta.main){
 const stage=ridge(50,50)
 run('train',training,()=>teacher(stage))
 const params=stage.solve();console.log(params.count)
 save(file('weights'),params)
}
