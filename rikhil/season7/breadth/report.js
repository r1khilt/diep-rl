import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {types} from '../builds.js'
import {modes,starts,seed,limit,unpack} from './audit.js'

export const targeted=[31,33,35,44,48,55]
const player=()=>({w:0,l:0,d:0,timeouts:0})
const summary=()=>({Kestrel:player(),Rook:player(),games:0})
const count=(p,k)=>{p[k===2?'w':k===0?'l':'d']++;if(k===3)p.timeouts++}
const key=k=>k===3?1:2-k
const finish=q=>{
  const {games,Kestrel:a,Rook:b}=q
  a.points=(a.w+.5*a.d)/games
  b.points=(b.w+.5*b.d)/games
  q.delta=(a.w-b.w+.5*(a.d-b.d))/games
  return q
}
const add=(q,a,b)=>{q.games++;count(q.Kestrel,a);count(q.Rook,b)}
const matrix=()=>Array.from({length:3},()=>[0,0,0])
const stratum=()=>Array.from({length:starts},()=>[0,0,0,0])
const score=k=>1-key(k)/2
const outer=()=>({...summary(),matrix:matrix(),blocks:new Map()})
function record(q,m,j,a,b,weight=1){
  add(q,a,b)
  q.matrix[key(b)][key(a)]++
  if(!q.blocks.has(m))q.blocks.set(m,stratum())
  const block=q.blocks.get(m)[j]
  block[0]+=weight*(score(a)-score(b))
  block[1]+=weight*(Number(a===0)-Number(b===0))
  block[2]+=weight*(Number(a===2)-Number(b===2))
  block[3]+=weight
}
export function interval(blocks,reps=20000){
  const groups=[...blocks.values()]
  const distributions=[[],[],[]]
  let state=0x37534817
  const random=()=>{
    state^=state<<13
    state^=state>>>17
    state^=state<<5
    return (state>>>0)/4294967296
  }
  const total=[0,0,0,0]
  for(const block of groups.flat()){
    assert.ok(block[3]>0)
    for(let k=0;k<4;k++)total[k]+=block[k]
  }
  for(let i=0;i<reps;i++){
    const sums=[0,0,0,0]
    for(const rows of groups)for(let j=0;j<rows.length;j++){
      const b=rows[Math.floor(random()*rows.length)]
      for(let k=0;k<4;k++)sums[k]+=b[k]
    }
    for(let k=0;k<3;k++)distributions[k].push(sums[k]/sums[3])
  }
  return Object.fromEntries(['points','lossRate','winRate'].map((k,i)=>{
    const d=distributions[i].sort((a,b)=>a-b)
    return [k,{mean:total[i]/total[3],lo:d[Math.floor(.025*reps)],hi:d[Math.ceil(.975*reps)-1]}]
  }))
}
// Small-sample sensitivity under symmetric independent start-level signs.
// This is descriptive, since the policies were not randomly assigned.
export function sensitivity(blocks){
  const scores=Array.from(blocks.values()).flat().map(x=>x[0]).filter(x=>x!==0)
  const n=scores.length
  if(n>16)return {nonzeroStarts:n}
  const observed=Math.abs(scores.reduce((a,b)=>a+b,0))
  let tail=0
  for(let mask=0;mask<2**n;mask++){
    let delta=0
    for(let j=0;j<n;j++)delta+=((mask>>j)&1?1:-1)*scores[j]
    if(Math.abs(delta)>=observed)tail++
  }
  return {nonzeroStarts:n,signFlipTail:tail/2**n}
}
export function report(source,reps=20000){
  const {pairs,bench}=unpack(source)
  const builds=Object.entries(bench),classes={},cells=[],variants={},lossModes={}
  const scope={all:outer(),targeted:outer(),remaining:outer(),remainingExceptSpread:outer(),equalClass:outer()}
  for(const mode of modes)scope[mode]=outer()
  const sizes={}
  for(const [,v] of builds)sizes[v.build.tank]=(sizes[v.build.tank]??0)+1
  let offset=0
  for(const m of modes)for(const [enemy,{build:{tank}}] of builds){
    const cls=types[tank].name
    const group=classes[cls]??={id:tank,builds:sizes[tank],...summary()}
    const variant=variants[enemy]??=summary(),cell={m,enemy,...summary()}
    const target=targeted.includes(tank)
    for(let j=0;j<starts*2;j++){
      const packed=pairs[offset++],a=packed&3,b=packed>>2
      for(const q of [group,variant,cell])add(q,a,b)
      record(scope.all,m,j>>1,a,b)
      record(scope[m],m,j>>1,a,b)
      record(scope[target?'targeted':'remaining'],m,j>>1,a,b)
      if(!target&&tank!==42)record(scope.remainingExceptSpread,m,j>>1,a,b)
      record(scope.equalClass,m,j>>1,a,b,1/sizes[tank])
      if(a===0){
        const loss=lossModes[cls]??=Object.fromEntries(modes.map(mode=>[mode,0]))
        loss[m]++
      }
    }
    cells.push(finish(cell))
  }
  assert.equal(offset,pairs.length)
  for(const group of Object.values(classes))finish(group)
  for(const group of Object.values(variants))finish(group)
  // Equal class weighting changes the estimand. Keep raw-count summaries
  // separate from the class-weighted estimates.
  const equal=scope.equalClass
  delete scope.equalClass
  const comparison={}
  for(const [k,q] of Object.entries(scope)){
    const {blocks,...result}=finish(q)
    const ci=interval(blocks,reps)
    assert.ok(Math.abs(ci.points.mean-q.delta)<1e-10)
    comparison[k]={...result,starts:blocks.size*starts,...sensitivity(blocks),ci}
  }
  const classMeans={}
  for(const id of ['Kestrel','Rook'])classMeans[id]=Object.values(classes)
    .reduce((s,g)=>s+g[id].points,0)/Object.keys(classes).length
  const equalClass={...classMeans,ci:interval(equal.blocks,reps)}
  const weakest=q=>Object.entries(q).sort((a,b)=>a[1].Kestrel.points-b[1].Kestrel.points).slice(0,10)
  const topLossCells=cells.filter(q=>q.Kestrel.l>=5).sort((a,b)=>b.Kestrel.l-a.Kestrel.l)
  return {seed,limit,modes,startsPerMode:starts,reps,builds:builds.length,comparison,equalClass,
    classes,lossModes,weakestBuilds:Object.fromEntries(weakest(variants)),topLossCells}
}

if(import.meta.main){
  const local=name=>new URL(name,import.meta.url)
  const source=JSON.parse(readFileSync(local('paired.json')))
  const result=report(source)
  if(process.argv[2]==='--save')writeFileSync(local('results.json'),JSON.stringify(result)+'\n')
  else assert.deepEqual(result,JSON.parse(readFileSync(local('results.json'))))
  for(const [id,g] of Object.entries(result.comparison))
    console.log(id,g.games,g.Kestrel.points,g.Rook.points,g.ci.points)
}
