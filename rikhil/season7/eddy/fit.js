export function fit(examples,lambda=20){
 const n=24,A=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>i===j?lambda:0))
 for(const [x,y] of examples)for(let i=0;i<n;i++){
  for(let j=0;j<n;j++)A[i][j]+=x[i]*x[j]
  A[i][n]+=x[i]*y
 }
 for(let i=0;i<n;i++){
  const d=A[i][i]
  for(let k=i;k<=n;k++)A[i][k]/=d
  for(let j=0;j<n;j++)if(j!==i){
   const a=A[j][i]
   for(let k=i;k<=n;k++)A[j][k]-=a*A[i][k]
  }
 }
 return A.map(q=>+q[n].toFixed(7))
}
