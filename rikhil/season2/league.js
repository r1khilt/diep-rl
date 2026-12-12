// Compute the empirical minimax mixture by regret matching against itself.
// For a skew-symmetric matrix x' A x = 0 and max(A x) is the best response gain.
export function metaGame(size, encounters, rounds=5000) {
  const payoff=Array.from({length:size},()=>Array(size).fill(0))
  const count=Array.from({length:size},()=>Array(size).fill(0))
  for(const {a,b,result} of encounters) {
    payoff[a][b]+=result
    payoff[b][a]-=result
    count[a][b]++
    count[b][a]++
  }
  for(let i=0;i<size;i++) for(let j=0;j<size;j++) {
    if(i!==j && !count[i][j])throw Error('Incomplete league')
    if(i!==j)payoff[i][j]/=count[i][j]
  }
  const response = mix=>payoff.map(row=>row.reduce((v,x,j)=>v+x*mix[j],0))
  const regret=Array(size).fill(0), weights=Array(size).fill(0)
  for(let t=0;t<rounds;t++) {
    const total=regret.reduce((s,r)=>s+Math.max(0,r),0)
    const x=regret.map(r=>total ? Math.max(0,r)/total : 1/size)
    response(x).forEach((r,i)=>{regret[i]+=r; weights[i]+=x[i]/rounds})
  }
  return {payoff,weights,gap:Math.max(...response(weights))}
}
