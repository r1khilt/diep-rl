// Forest of uplift trees. Outcomes are sparse paired labels for the selected
// arms, with both seats in the same bootstrap cluster.
import {rng} from '../../sim/engine.js'
import {arms,width} from './index.js'

export const utility=(r,draw)=>r===1?1:r===0?.5-draw:0
const empty=()=>arms.map(()=>({n:0,sum:0,sq:0}))
function stats(rows){
  const totals=empty()
  for(const row of rows)for(const [arm,y] of row.labels){
    const a=totals[arm]
    a.n++;a.sum+=y;a.sq+=y*y
  }
  return totals
}
const gain=(a,reg)=>a.reduce((s,q)=>s+q.sum*q.sum/(q.n+reg),0)
export function fit(c,rows){
  const {trees,seed,depth,minLeaf,shrink,risk,threshold,codes,draw,pilot,duelist}=c
  if(!rows.length||trees<1||minLeaf<1||!(shrink>0))throw Error('Missing paired training data')
  const groups=new Map()
  for(const row of rows){
    if(!groups.has(row.seed))groups.set(row.seed,[])
    const labels=[]
    const baseline=row.outcomes[0]
    for(const k of codes)if(Object.hasOwn(row.outcomes,k))
      labels.push([k,utility(row.outcomes[k],draw)-utility(baseline,draw)])
    groups.get(row.seed).push({x:row.x,labels})
  }
  const blocks=Array.from(groups.values()),all=stats(blocks.flat())
  const byArm=codes.map(code=>{
    const a=all[code],matches=rows.filter(r=>Object.hasOwn(r.outcomes,code))
    const w=matches.filter(r=>r.outcomes[code]>0).length,l=matches.filter(r=>r.outcomes[code]<0).length
    const points=matches.reduce((s,r)=>s+(r.outcomes[code]-r.outcomes[0])/2,0)
    return {code,n:a.n,w,l,d:a.n-w-l,delta:points/(a.n||1),gain:a.sum/(a.n||1)}
  })
  const random=rng(seed^0x999e313),pick=a=>a[Math.floor(random()*a.length)]
  function tree(data,level,prior){
    const totals=stats(data)
    const mean=totals.map((a,k)=>(a.sum+prior[k]*shrink)/(a.n+shrink))
    const leaf=()=>({values:totals.map((a,k)=>{
      const variance=Math.max(0,a.sq-a.sum**2/Math.max(1,a.n))
      return mean[k]-risk*Math.sqrt(variance+.015*shrink)/(a.n+shrink)
    })})
    if(level>=depth||data.length<2*minLeaf)return leaf()
    let best,bestScore=gain(totals,shrink*.12)
    for(let i=0;i<18;i++){
      const at=Math.floor(random()*width)
      const cut=(pick(data).x[at]+pick(data).x[at])/2
      const left=[],right=[]
      for(const r of data)(r.x[at]<cut?left:right).push(r)
      if(Math.min(left.length,right.length)<minLeaf)continue
      const score=gain(stats(left),shrink*.12)+gain(stats(right),shrink*.12)
      if(score>bestScore){bestScore=score;best={left,right,at,cut}}
    }
    if(!best)return leaf()
    const {left,right,at,cut}=best
    return {at,cut,left:tree(left,level+1,mean),right:tree(right,level+1,mean)}
  }
  const forest=Array.from({length:trees},()=>{
    const bag=Array.from({length:blocks.length},()=>pick(blocks)).flat()
    return tree(bag,0,arms.map(()=>0))
  })
  const model={...pilot,duelist:{...duelist,model:{trees:forest,codes,threshold}}}
  const fixed=byArm.filter(a=>a.n).sort((a,b)=>b.gain-a.gain)[0].code
  return {model,byArm,fixed}
}
