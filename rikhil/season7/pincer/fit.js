import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {ids} from './collect.js'
import {configs} from './choice.js'
import {policy} from './pool.js'
import {predict} from './features.js'
const round=x=>+x.toFixed(7)
const zero=()=>ids.map(()=>0)
const sumSq=values=>values.reduce((s,x)=>s+x*x,0)
function add(a,b){for(let j=0;j<a.length;j++)a[j]+=b[j];return a}
function sub(a,b){return a.map((x,j)=>x-b[j])}
function reward(row){
  const y=row.branches.map(([r,,m])=>r*.5+.07*m)
  const avg=y.reduce((s,v)=>s+v,0)/y.length
  return y.map(q=>q-avg)
}
export function informative(row){
  return !!row.x&&row.branches.some(b=>b[0]!==row.branches[0][0])
}
function split(rows,depth,min,lr){
  const n=rows.length,total=rows.reduce((s,r)=>add(s,r.residual),zero())
  const gain=total.map(x=>round(lr*x/(n+3)))
  if(!depth||n<2*min)return {gain}
  let best=sumSq(total)/(n+3),cut,at
  for(let j=0;j<rows[0].x.length;j++){
    const sorted=rows.toSorted((a,b)=>a.x[j]-b.x[j])
    const left=zero()
    for(let k=1;k<=n-min;k++){
      add(left,sorted[k-1].residual)
      if(k<min||sorted[k-1].x[j]===sorted[k].x[j])continue
      const q=sumSq(left)/(k+3)+sumSq(sub(total,left))/(n-k+3)
      if(q>best){
        best=q;at=j;cut=(sorted[k-1].x[j]+sorted[k].x[j])*.5
      }
    }
  }
  if(at===undefined)return {gain}
  return {at,cut,left:split(rows.filter(r=>r.x[at]<cut),depth-1,min,lr),
    right:split(rows.filter(r=>r.x[at]>=cut),depth-1,min,lr)}
}
export function fit(rows,{depth=2,min=12,steps=16,lr=.15}={}){
  const data=rows.filter(informative).map(row=>({x:row.x,residual:reward(row)}))
  assert.ok(data.length)
  const bias=data.reduce((s,r)=>add(s,r.residual),zero()).map(x=>round(x/data.length))
  for(const r of data)r.residual=sub(r.residual,bias)
  const trees=[]
  for(let i=0;i<steps;i++){
    const tree=split(data,depth,min,lr)
    trees.push(tree)
    for(const r of data){
      let node=tree
      while(node.at!==undefined)node=r.x[node.at]<node.cut?node.left:node.right
      r.residual=sub(r.residual,node.gain)
    }
  }
  return {bias,trees}
}
export function stats(rows,picks){
  let w=0,l=0,margin=0
  const actions=zero()
  for(const [i,r] of rows.entries()){
    const j=picks[i]
    actions[j]++
    const [result,,m]=r.branches[j]
    if(result>0)w++
    if(result<0)l++
    margin+=m
  }
  const n=rows.length,d=n-w-l,points=(w+.5*d)/n
  return {w,l,d,points,margin:margin/n,actions,fitness:points+.07*margin/n}
}
export function train(data){
  const {rows,seed}=data
  const labels=data.names??ids
  assert.equal(labels.length,ids.length)
  if(!data.names)assert.deepEqual(data.ids,ids)
  assert.ok(rows.length===data.n*2&&rows.every((r,i)=>r.seed===seed+(i>>1)&&r.seat===i%2&&
    (!r.x||r.x.length===(data.names?30:14)&&r.x.every(Number.isFinite))&&r.branches.length===ids.length&&
    r.branches.every(([q,t,m])=>[-1,0,1].includes(q)&&t>0&&t<=data.limit&&Number.isFinite(m))))
  const constants=Object.fromEntries(labels.map((k,i)=>[k,stats(rows,rows.map(()=>i))]))
  const potential=stats(rows,rows.map(r=>{
    const y=r.branches.map(b=>b[0])
    return y.indexOf(Math.max(...y))
  }))
  const trials=[]
  for(const [depth,min] of [[1,14],[2,10],[3,8]]){
    const counts=[0,4,12,36,80]
    const picks=counts.map(()=>[])
    for(let i=0;i<5;i++){
      const dev=r=>(r.seed-seed)%5===i
      const all=fit(rows.filter(r=>!dev(r)),{depth,min,steps:80})
      counts.forEach((steps,k)=>{
        const model={...all,trees:all.trees.slice(0,steps)}
        rows.forEach((r,j)=>{if(dev(r))picks[k][j]=r.x?predict(model,r.x):0})
      })
    }
    counts.forEach((steps,k)=>{if(steps||depth===1)trials.push({params:{depth,min,steps},...stats(rows,picks[k])})})
  }
  trials.sort((a,b)=>b.fitness-a.fitness||a.params.steps-b.params.steps)
  // For the reinforcement study require a genuinely adaptive contender on
  // held-out predictions. Early already supplies the matched fixed control.
  const adaptive=data.names&&trials.find(t=>t.params.steps>0&&Math.max(...t.actions)<.95*rows.length)
  const selected=adaptive||trials.find(t=>t.params.steps>0)
  const model=fit(rows,selected.params)
  const player=data.names?policy({...data.opening,arm:{model,actions:data.actions}}):policy({actions:ids.map(k=>configs[k]),model})
  const info=rows.filter(informative).length
  const refit=stats(rows,rows.map(r=>r.x?predict(model,r.x):0))
  return {player,info,constants,potential,trials,selected,refit}
}
if(import.meta.main){
  const data=read(process.argv[2]??'season7/pincer/train.json')
  const {player,...report}=train(data)
  console.log(JSON.stringify(process.argv[3]==='model'?player:report))
}
