import {rng} from '../../sim/engine.js'
import {load,save} from './setup.js'
import {values,select} from './decision.js'
import assert from 'node:assert/strict'
const round=x=>Math.round(x*1e6)/1e6+0
const sum=(rows,k)=>rows.reduce((v,q)=>v+q.y[k],0)
const range=[0,1,2]
const utility=q=>q[0]/2-.19*(q[0]<0)+.035*q[3]
const groups=rows=>{
  const m=new Map()
  for(const q of rows){
    if(!m.has(q.task.seed))m.set(q.task.seed,[])
    m.get(q.task.seed).push(q)
  }
  return [...m.values()]
}
function fitTrees(rows,rng,n){
  const data=groups(rows)
  const grow=(rows,depth)=>{
    const totals=range.map(k=>sum(rows,k))
    const leaf=()=>({v:totals.map(s=>round(s/(rows.length+12)))})
    if(depth>=3||rows.length<34)return leaf()
    let best=.075,split
    for(let trial=0;trial<28;trial++){
      const k=Math.floor(rng()*17)
      const cut=rows[Math.floor(rng()*rows.length)].point.vector[k]
      const left=[],right=[]
      for(const q of rows)(q.point.vector[k]<=cut?left:right).push(q)
      if(Math.min(left.length,right.length)<16)continue
      let gain=0
      for(const j of range){
        const a=sum(left,j),b=totals[j]-a
        gain+=a*a/left.length+b*b/right.length-totals[j]**2/rows.length
      }
      if(gain>best){best=gain;split={k,cut,left,right}}
    }
    if(!split)return leaf()
    const {k,cut,left,right}=split
    return {k,cut,left:grow(left,depth+1),right:grow(right,depth+1)}
  }
  return Array.from({length:n},()=>{
    const bag=data.flatMap(()=>data[Math.floor(rng()*data.length)])
    return grow(bag,0)
  })
}
// Fitted relative values. The first pass compares one intervention
// followed by Lumen with holding throughout. Subsequent targets add
// the difference in estimated future improvement from the two next
// camera states. Estimate that increment out of fold by paired start.
function estimate(rows,seed,n=56){
  const random=rng(seed)
  const assign=(q,model)=>{
    const y=q.results.map(g=>{
      const extra=model&&g[4]?Math.max(...values(model,g[4])):0
      return utility(g)+.76*Math.min(.22,extra)
    })
    return {...q,y:y.slice(1).map(v=>v-y[0])}
  }
  let data=rows.map(q=>assign(q))
  for(let pass=0;pass<2;pass++){
    const split=q=>q.task.seed%5
    const trees=Array.from({length:5},(_,i)=>fitTrees(data.filter(q=>split(q)!==i),random,20))
    data=rows.map(q=>assign(q,trees[split(q)]))
  }
  return fitTrees(data,random,n)
}
export function fit(train){
  assert.equal(train.rows.length,240)
  const rows=train.rows.filter(q=>q.point)
  assert.ok(rows.every(q=>q.point.vector.length===17&&q.results.length===4))
  const {options,span}=train
  const outer=q=>Math.floor((q.task.seed-1797905000)/24)
  const trees=Array.from({length:5},(_,i)=>estimate(rows.filter(q=>outer(q)!==i),1797990000+i))
  function evaluate(selectAction){
    const wdl=[0,0,0],counts=[0,0,0,0]
    let score=0,objective=0
    for(const q of rows){
      const i=selectAction(q)
      counts[i]++
      const g=q.results[i]
      wdl[1-g[0]]++
      score+=(1+g[0])/2
      objective+=utility(g)
    }
    return {counts,wdl,score:round(score/rows.length),objective:round(objective/rows.length)}
  }
  const sweep=[0,.015,.03,.05,.075].map(margin=>({margin,...evaluate(q=>
    options.indexOf(select({trees:trees[outer(q)],options,margin},q.point.vector)))}))
  const fixed=options.map((code,i)=>({code,...evaluate(()=>i)}))
  // Keep a nonconstant learned comparator, even if the fixed option
  // wins selection. Evaluate the fixed option separately on fresh starts.
  const eligible=sweep.filter(s=>Math.max(...s.counts)<.96*rows.length)
  const chosen=(eligible.length?eligible:sweep).reduce((a,b)=>a.objective>=b.objective?a:b)
  const model={span,options,margin:chosen.margin,trees:estimate(rows,1797990100,72)}
  return {model,diagnostics:{n:rows.length,fixed,sweep,chosen}}
}
if(import.meta.main){
 const {model,diagnostics}=fit(load('train'))
 save('local',model);save('fit',diagnostics)
 console.log(JSON.stringify(diagnostics))
}
