// Recursive ridge regression on the observed lateral displacement of the
// rival. Use a delayed target in the original line-of-sight coordinates.
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
export function response(dim,prior=8){
 const beta=new Float64Array(dim)
 const cov=Array.from({length:dim},(_,i)=>Float64Array.from({length:dim},(_,j)=>i===j?1/prior:0))
 const queue=[]
 let count=0,sse=0,raw=0
 function see(t,x,y){
  for(let i=queue.length-1;i>=0;i--){
   const q=queue[i]
   if(t<q.end)continue
   queue.splice(i,1)
   if(t!==q.end)continue
   const ytrue=((y-q.y)*q.nx-(x-q.x)*q.ny)/q.scale
   const v=cov.map(r=>dot(r,q.z))
   const normalizer=.996+dot(v,q.z),error=ytrue-dot(beta,q.z)
   for(let j=0;j<dim;j++){
    beta[j]+=error*v[j]/normalizer
    for(let k=0;k<dim;k++)cov[j][k]=(cov[j][k]-v[j]*v[k]/normalizer)/.996
   }
   count++;sse+=(q.estimate-ytrue)**2;raw+=(q.base-ytrue)**2
  }
 }
 function predict(q){
  q.estimate=dot(q.z,beta)
  if(q.end%2===0)queue.push(q)
  return q.estimate
 }
 return {see,predict,stats:()=>({count,sse,raw})}
}
