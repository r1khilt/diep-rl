// A fixed selector sees an observation only along its own chosen branch.
// Return lookup is exact for these deterministic, verified trees.
import assert from 'node:assert/strict'
import {config} from './plan.js'
import {dataset,menu,tests} from './data.js'
import {policy} from './policy.js'
import {load} from './fit.js'
import {digest} from '../matched.js'
import {table} from '../polar/paired.js'
import {fixed} from './panel.js'

const decode=([,text])=>{
  const b=Buffer.from(text,'base64')
  return new Int8Array(b.buffer,b.byteOffset,b.length)
}
export const agent=(pilot,model)=>({pilot,build:pilot.build,towline:{model,span:82}})
const valid=i=>assert.ok(Number.isSafeInteger(i)&&i>=0&&i<menu.length)
export function follow(row,choose){
  let i=0,j=0,start
  if(row.start){
    start=decode(row.start)
    i=choose(start)
    valid(i)
  }
  const branch=row.branches[i]
  if(branch.second){
    j=choose(start,decode(branch.second))
    valid(j)
  }
  return {row:branch.ends[j],i,j,second:!!branch.second}
}
export function evaluators(models){
  const arms={Keep:()=>0,Screen:()=>5}
  for(const [id,m] of Object.entries(models))arms[id]=policy(m)
  const f=arms.Towline
  arms.Early=(x,q)=>q?0:f(x)
  arms.Late=(x,q)=>q?f(x,q):0
  return arms
}
export function actor(id,base,models){
  if(id==='Keep')return base
  if(id==='Screen')return fixed(base,11)
  if(id==='Early'||id==='Late'){
    // Used only when replaying a selected timing ablation. This can also
    // be represented in a match by the two chosen fixed actions.
    throw Error('Replay the recorded ablation choices')
  }
  return agent(base,models[id])
}
export const pairing={newstarts:'small',newactors:'small',check:'train',shift:'train'}
export function comparison(stage,train=pairing[stage]){
  assert.ok(tests.includes(stage))
  const c=config(stage,0),{models}=load(train)
  const arms=evaluators(models),players={},bench={},games={},decisions={}
  const {rows,usage,parts}=dataset(stage)
  const count=Object.keys(c.bench).length*Object.keys(c.players).length
  const stride=count*c.conditions.length
  for(const [i,row] of rows.entries()){
    const {task:t}=row,id=t.player+t.enemy
    if(i<count*2)bench[id]={pilot:t.player,rival:t.enemy}
    assert.deepEqual(bench[id],{pilot:t.player,rival:t.enemy})
  }
  const cells=Array.from({length:stride},(_,j)=>rows.flatMap((row,i)=>(i>>1)%stride===j?[row]:[]))
  const sorted=cells.flat()
  for(const [id,choose] of Object.entries(arms)){
    players[id]=models[id]?digest(models[id]):id
    const log=decisions[id]=[]
    games[id]=sorted.map(row=>{
      const {task:t}=row
      const {row:[result,ticks,changes],i,j,second}=follow(row,choose)
      log.push({i,j,second,changes,task:t})
      return {seed:t.seed,seat:t.seat,enemy:t.player+t.enemy,tank:52,condition:t.mode,result,ticks}
    })
  }
  const spec={seed:c.seed,n:c.n,conditions:c.conditions,bench,players,limit:c.limit,source:digest(parts)}
  return {spec,games,decisions,usage,step:stride}
}
export function report(stage,train){
  const {spec,games,decisions,usage}=comparison(stage,train)
  console.log(stage,usage)
  for(const [k,row] of Object.entries(games)){
    const {after:v,delta:d,changed}=table(row,games.Keep,spec.seed,false)
    const z=decisions[k]
    const counts=z.reduce((a,{i,j})=>[a[0]+ +(i!==0),a[1]+ +(j!==0)],[0,0])
    console.log(k,v.w,v.l,v.d,...[v.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changed,...counts)
  }
}
if(import.meta.main)for(const k of process.argv.slice(2))report(k)
