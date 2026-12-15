// Regress the change in terminal utility on paired, matched decisions.
// The entire starting seed (both seats) is a bootstrap unit.
import {rng} from '../../sim/engine.js'
import {width} from './index.js'
const value=(r,penalty)=>r===-1?-penalty:r
export function gain(row,penalty){
  return (value(row.veto,penalty)-value(row.keep,penalty))/2
}
function ridge(rows,lambda){
  const a=Array.from({length:width},()=>new Float64Array(width+1))
  for(const {x,y} of rows)for(let i=0;i<width;i++){
    for(let j=0;j<=i;j++)a[i][j]+=x[i]*x[j]
    a[i][width]+=x[i]*y
  }
  for(let i=0;i<width;i++){
    a[i][i]+=lambda*(i===0 ? .1 : 1)
    for(let j=0;j<i;j++)a[j][i]=a[i][j]
  }
  // Positive ridge makes the system positive definite.
  for(let i=0;i<width;i++){
    const denom=a[i][i]
    for(let j=i;j<=width;j++)a[i][j]/=denom
    for(let k=0;k<width;k++)if(k!==i){
      const v=a[k][i]
      for(let j=i;j<=width;j++)a[k][j]-=v*a[i][j]
    }
  }
  return a.map(r=>r[width])
}
export function fit(c,rows){
  const blocks=new Map()
  for(const row of rows){
    if(row.x.length!==width||!row.x.every(Number.isFinite)||![row.keep,row.veto].every(r=>[-1,0,1].includes(r)))throw Error('Malformed label')
    if(!blocks.has(row.seed))blocks.set(row.seed,[])
    blocks.get(row.seed).push({x:row.x,y:gain(row,c.penalty)})
  }
  if(!rows.length||!(c.ridge>0)||!(c.trees>=1))throw Error('Insufficient training data')
  const groups=[...blocks.values()],random=rng(c.seed^0xbbb392)
  const model=Array.from({length:c.trees},()=>{
    const sample=Array.from({length:groups.length},()=>groups[Math.floor(random()*groups.length)]).flat()
    return ridge(sample,c.ridge+c.shrink*sample.length)
  })
  return {...c.pilot,veto:{...c.pilot.veto,risk:c.risk,threshold:c.threshold,model}}
}
