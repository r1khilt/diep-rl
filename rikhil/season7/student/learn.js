// Honest policy forest. Build split rules on one set of entire games,
// then estimate each leaf's returns on separate games. A small sample
// shrinks toward its parent. Sampling units are entire games.
import {actions,columns} from './index.js'
const n=actions.length
const zero=()=>({sum:new Float64Array(n),mass:new Float64Array(n),count:0})
function add(node,d){
  const w=1/(d.prob*n)
  node.mass[d.code]+=w
  node.sum[d.code]+=w*d.reward
  node.count++
}
function means(node,prior,pseudo){
  return Array.from(node.sum,(v,k)=>(v+pseudo*prior[k])/(node.mass[k]+pseudo))
}
// Split where the relative merit of the arms changes, ignoring a shift
// in outcome for all four arms (e.g. a corner that hurts every policy).
function gain(a,b){
  let total=0,sq=0
  for(let k=0;k<n;k++){
    const v=a.sum[k]/(a.mass[k]+5)-b.sum[k]/(b.mass[k]+5)
    total+=v;sq+=v*v
  }
  return (sq-total*total/n)*a.count*b.count/(a.count+b.count)
}
export function fit(groups,random,{trees=20,depth=5,maxGames=1800}={}){
  if(groups.length<2||groups.some(g=>!g.length))throw Error('Need at least two complete sample groups')
  const importance=columns.map(()=>0),model=[]
  let leaves=0
  for(let t=0;t<trees;t++){
    const order=groups.slice()
    for(let j=order.length-1;j>0;j--){
      const k=Math.floor(random()*(j+1))
      ;[order[j],order[k]]=[order[k],order[j]]
    }
    const m=Math.min(maxGames,order.length),split=Math.floor(m/2)
    const shape=order.slice(0,split).flat(),calibrate=order.slice(split,m).flat()
    const min=Math.max(22,Math.floor(shape.length/70))
    function tree(rows,hold,prior,level){
      const stats=zero()
      for(const row of hold)add(stats,row)
      const values=means(stats,prior,level?12:1)
      let key,cut,best=0
      if(level<depth&&rows.length>=2*min)for(let j=0;j<24;j++){
        const k=Math.floor(random()*columns.length)
        const c=rows[Math.floor(random()*rows.length)].x[k]
        const a=zero(),b=zero()
        for(const d of rows)add(d.x[k]<c?a:b,d)
        if(a.count<min||b.count<min)continue
        const score=gain(a,b)
        if(score>best){best=score;key=k;cut=c}
      }
      if(key===undefined){leaves++;return {values}}
      importance[key]++
      const below=d=>d.x[key]<cut,above=d=>d.x[key]>=cut
      const left=tree(rows.filter(below),hold.filter(below),values,level+1)
      const right=tree(rows.filter(above),hold.filter(above),values,level+1)
      return {key,cut,left,right}
    }
    model.push(tree(shape,calibrate,Array(n).fill(0),0))
  }
  const all=zero()
  for(const group of groups)for(const d of group)add(all,d)
  const statistics={samples:all.count,leaves,armReturns:means(all,Array(n).fill(0),1),
    splits:Object.fromEntries(columns.map((name,i)=>[name,importance[i]]))}
  return {model,statistics}
}
