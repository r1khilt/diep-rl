import assert from 'node:assert/strict'
const sum=q=>q.reduce((s,x)=>s+x,0)
const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0)
const unit=(n,j)=>Array.from({length:n},(_,i)=>+(i===j))
const column=(a,j)=>a.map(row=>row[j])
const tolerance=1e-10

function dimensions(a){
  const m=a.length,n=a[0]?.length
  assert.ok(m&&n&&m<=512&&n<=512)
  for(const row of a)assert.ok(row.length===n&&row.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
  return [m,n]
}
function distribution(p,n){
  assert.ok(p.length===n&&p.every(v=>v>=0&&Number.isFinite(v))&&Math.abs(sum(p)-1)<1e-8)
  return p
}
function normalize(weights){
  assert.ok(weights.every(x=>x>=-tolerance))
  const positive=weights.map(v=>Math.max(0,v)),s=sum(positive)
  return distribution(positive.map(v=>v/s),weights.length)
}
export function evaluate(a,p,q){
  const [m,n]=dimensions(a)
  distribution(p,m)
  const scores=Array.from({length:n},(_,j)=>dot(p,column(a,j)))
  const average=sum(scores)/n,lower=Math.min(...scores)
  if(q===undefined)return {scores,average,lower}
  distribution(q,n)
  const responses=a.map(row=>dot(row,q))
  const upper=Math.max(...responses),value=dot(q,scores)
  assert.ok(value+tolerance>=lower&&value<=upper+tolerance)
  return {scores,average,lower,upper,value,gap:upper-lower,responses}
}

// The positive game B = 1 + A admits the packing LP max sum(z), Bz <= 1.
// Its primal vector is proportional to the opponent distribution. The
// reduced costs of the slack columns give the dual, the player's mixture.
export function minimax(a){
  const [m,n]=dimensions(a),width=n+m
  const tab=a.map((row,i)=>[...row.map(x=>1+x),...unit(m,i),1])
  const basis=Array.from({length:m},(_,i)=>n+i)
  const cost=Array(n).fill(-1).concat(Array(m+1).fill(0))
  tab.push(cost)
  let pivots=0
  for(;;){
    const j=cost.findIndex((x,i)=>i<width&&x< -tolerance)
    if(j<0)break
    let out=-1,best=Infinity
    for(let i=0;i<m;i++){
      if(tab[i][j]<=tolerance)continue
      const ratio=tab[i][width]/tab[i][j]
      if(ratio<best-tolerance||Math.abs(ratio-best)<=tolerance&&basis[i]<basis[out]){
        out=i;best=ratio
      }
    }
    assert.ok(out>=0&&++pivots<=50000,'No stable pivot')
    const row=tab[out],scale=row[j]
    for(let k=0;k<=width;k++)row[k]/=scale
    for(let i=0;i<=m;i++)if(i!==out){
      const d=tab[i][j]
      if(d===0)continue
      for(let k=0;k<=width;k++)tab[i][k]-=d*row[k]
      tab[i][j]=0
    }
    basis[out]=j
  }
  const z=Array(n).fill(0)
  for(let i=0;i<m;i++)if(basis[i]<n)z[basis[i]]=tab[i][width]
  const p=normalize(cost.slice(n,width)),q=normalize(z)
  const {gap,value,lower,upper}=evaluate(a,p,q)
  assert.ok(gap<1e-7&&Math.abs(value-(1/cost[width]-1))<1e-7,'Invalid minimax certificate')
  return {p,q,gap,lower,upper,value,pivots}
}

// Build a restricted game and expand by exact best responses from a
// finite, precomputed pool. This is the finite double-oracle algorithm.
// No new policy is optimized here. New learned responses use a separate
// training schedule and must be measured before they enter the pool.
export function doubleOracle(a,initial=[0],rivals=[0]){
  const [m,n]=dimensions(a)
  const rows=[...new Set(initial)],cols=[...new Set(rivals)]
  for(const [ids,size] of [[rows,m],[cols,n]])assert.ok(ids.length&&ids.every(i=>Number.isInteger(i)&&i>=0&&i<size))
  const steps=[]
  for(;;){
    const game=rows.map(i=>cols.map(j=>a[i][j]))
    const result=minimax(game),p=Array(m).fill(0),q=Array(n).fill(0)
    rows.forEach((i,k)=>p[i]=result.p[k])
    cols.forEach((j,k)=>q[j]=result.q[k])
    const {value,lower,upper,scores,responses,gap}=evaluate(a,p,q)
    const i=responses.indexOf(upper),j=scores.indexOf(lower)
    steps.push({rows:rows.slice(),cols:cols.slice(),value,lower,upper,i,j})
    if(gap<1e-7)return {p,q,value,gap,lower,upper,steps}
    const before=rows.length+cols.length
    if(upper-value>1e-8&&!rows.includes(i))rows.push(i)
    if(value-lower>1e-8&&!cols.includes(j))cols.push(j)
    assert.ok(rows.length+cols.length>before)
  }
}

export function soften(a,worst){
  const [,n]=dimensions(a)
  assert.ok(Number.isFinite(worst)&&worst>=0&&worst<=1)
  return a.map(row=>{
    const avg=sum(row)/n
    return row.map(v=>Math.max(0,Math.min(1,worst*v+(1-worst)*avg)))
  })
}
export function symmetric(a){
  const [m,n]=dimensions(a)
  assert.equal(m,n)
  return a.map((row,i)=>row.map((v,j)=>.5+.5*(v-a[j][i])))
}
