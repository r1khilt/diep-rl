// Small ensemble for paired treatment effects. Bootstrap whole starts
// so the two seats from one layout never cross a fold boundary.
import {rng} from '../../sim/engine.js'
import {choose} from './index.js'
import {load,save} from './run.js'
import assert from 'node:assert/strict'
const mean=a=>a.reduce((v,x)=>v+x,0)/a.length
const loss=g=>Number(g[0]===-1)
const utility=g=>g[0]/2-.36*loss(g)
const score=a=>mean(a.map(g=>(1+g[0])/2))
const round=x=>Math.round(x*1e6)/1e6+0
const summarize=g=>({n:g.length,score:score(g),wdl:[1,0,-1].map(k=>g.filter(a=>a[0]===k).length)})
function train(sample,random){
  const groups=new Map()
  for(const [q,g] of sample){
    const x=g[0][4].vector
    if(!x)continue
    if(!groups.has(q.seed))groups.set(q.seed,[])
    groups.get(q.seed).push({x,y:g.slice(1).map(v=>utility(v)-utility(g[0])),
      loss:g.slice(1).map(v=>loss(v)-loss(g[0]))})
  }
  const bag=[...groups.values()]
  function split(rows,level){
    const stat=key=>[0,1].map(i=>round(mean(rows.map(q=>q[key][i]))*rows.length/(rows.length+7)))
    const leaf={mean:stat('y'),loss:stat('loss')}
    if(level===3||rows.length<24)return leaf
    let best=.045,decision=null
    for(let i=0;i<13;i++){
      const k=Math.floor(random()*rows[0].x.length)
      const at=rows[Math.floor(random()*rows.length)].x[k]
      const left=[],right=[]
      for(const q of rows)(q.x[k]<=at?left:right).push(q)
      if(Math.min(left.length,right.length)<11)continue
      const improvement=[0,1].reduce((v,j)=>v+
        (mean(left.map(q=>q.y[j]))-mean(right.map(q=>q.y[j])))**2*left.length*right.length/rows.length,0)
      if(improvement>best){best=improvement;decision={k,at,left,right}}
    }
    if(!decision)return leaf
    const {k,at,left,right}=decision
    return {k,at,left:split(left,level+1),right:split(right,level+1)}
  }
  return Array.from({length:64},()=>split(bag.flatMap(()=>bag[Math.floor(random()*bag.length)]),0))
}
function select(rows,model){
  const freq=[0,0,0]
  const selected=rows.map(([,g])=>{
    const x=g[0][4].vector
    const index=x?[0,1,4].indexOf(choose(model,x)):0
    freq[index]++
    return g[index]
  })
  return {...summarize(selected),freq}
}
export function fit(rows){
  assert.equal(rows.length,128)
  const random=rng(2144999000)
  const fold=q=>Math.floor((q.seed-2144520000)/8)%4
  const oof=Array.from({length:4},(_,i)=>({
    trees:train(rows.filter(([q])=>fold(q)!==i),random),
    valid:rows.filter(([q])=>fold(q)===i)
  }))
  const base=summarize(rows.map(([,g])=>g[0]))
  const options=[]
  for(const maxRisk of [.02,.05,.09])for(const margin of [.003,.018,.04]){
    const folds=oof.map(({trees,valid})=>select(valid,{trees,maxRisk,margin}))
    const wdl=[0,1,2].map(i=>folds.reduce((n,g)=>n+g.wdl[i],0))
    const score=mean(folds.map(f=>f.score))
    const extra=wdl[2]-base.wdl[2]
    const value=score-.36*extra/base.n-.5*Math.max(0,extra-2)/base.n
    options.push({margin,maxRisk,score,wdl,folds,value})
  }
  options.sort((a,b)=>b.value-a.value)
  const selected=options.find(q=>q.wdl[2]<=base.wdl[2]+2)
  const {maxRisk,margin}=selected
  const model={maxRisk,margin,trees:train(rows,random)}
  return {model,diagnostics:{base,selected,options,fit:select(rows,model)}}
}
if(import.meta.main){
  const {model,diagnostics}=fit(load('train').rows)
  save('local',model);save('diagnostics',diagnostics)
  console.log(diagnostics.base,diagnostics.selected,diagnostics.fit)
}
