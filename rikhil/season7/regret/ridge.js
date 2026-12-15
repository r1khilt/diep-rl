// Per-option ridge on paired returns. The residual covariance is estimated
// separately per arm. One intervention point per independent game start.
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
function inverse(a){
  const n=a.length
  const rows=a.map((row,i)=>[...row,...Array.from({length:n},(_,k)=>Number(k===i))])
  for(let k=0;k<n;k++){
    const p=rows[k][k]
    if(!(p>1e-12))throw Error('Singular design')
    for(let j=k;j<2*n;j++)rows[k][j]/=p
    for(let i=0;i<n;i++)if(i!==k){
      const q=rows[i][k]
      for(let j=k;j<2*n;j++)rows[i][j]-=q*rows[k][j]
    }
  }
  return rows.map(row=>row.slice(n))
}

export function fit(rows,inputs,lambda){
  if(!rows.length||!(lambda>0))throw Error('Empty or unregularized regression')
  const matrix=()=>Array.from({length:inputs},()=>Array(inputs).fill(0))
  const g=matrix(),b=Array(inputs).fill(0)
  for(let i=0;i<inputs;i++)g[i][i]=i?lambda:lambda*.25
  for(const {x,y} of rows){
    if(x.length!==inputs||!x.every(Number.isFinite)||!Number.isFinite(y))throw Error('Invalid paired observation')
    for(let i=0;i<inputs;i++){
      b[i]+=x[i]*y
      for(let j=0;j<inputs;j++)g[i][j]+=x[i]*x[j]
    }
  }
  const inv=inverse(g),beta=inv.map(v=>dot(v,b)),cov=matrix()
  // Leverage-adjusted sandwich estimate. The small ridge prior avoids
  // claiming perfect confidence on a run containing only tied branches.
  for(const {x,y} of rows){
    const v=inv.map(r=>dot(r,x)),err=y-dot(beta,x)
    const variance=err**2/Math.max(.05,1-dot(v,x))
    for(let i=0;i<inputs;i++)for(let j=0;j<inputs;j++)cov[i][j]+=variance*v[i]*v[j]
  }
  for(let i=0;i<inputs;i++)for(let j=0;j<inputs;j++)cov[i][j]+=.0004*inv[i][j]
  return {beta,cov,n:rows.length}
}

export function select(models,x,penalty,threshold){
  let choice=0,top=threshold
  for(const {code,beta,cov} of models){
    const mean=dot(beta,x)
    if(mean<=top)continue
    const scale=penalty?Math.sqrt(Math.max(0,dot(x,cov.map(v=>dot(v,x))))):0
    const score=mean-penalty*scale
    if(score>top){choice=code;top=score}
  }
  return choice
}
