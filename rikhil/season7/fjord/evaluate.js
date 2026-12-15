// Each evaluation policy chooses from the same tree, reading only visited
// prefixes. Every scored leaf has a corresponding physical simulation.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {schedule} from '../tandem/collect.js'
import {table} from '../polar/paired.js'
import {config} from './recipe.js'
import {controllers,unpack,path,variants as allVariants} from './archive.js'
import {decide,route} from './index.js'
import {packet,summary} from './data.js'
import {paths} from './tree.js'

export function select(p,r){
  const {history:h}=r
  if(!h.length)return {i:0,a:null,b:null}
  const a=decide(p,0,unpack(h[0][1]),0)
  assert.ok(Number.isInteger(a)&&a>=0&&a<=2)
  const b=h[a+1]?decide(p,1,unpack(h[a+1][1]),a):null
  assert.ok(b===null||Number.isInteger(b)&&b>=0&&b<=2)
  return {i:paths(r)[a][b??a],a,b}
}
export function bestPair(fits){
  const totals=Array(9).fill(0)
  for(const s of fits.manifest.shards)for(let i=0;i<9;i++)totals[i]+=s.points[i]
  const i=totals.indexOf(Math.max(...totals))
  return [Math.floor(i/3),i%3]
}
export function collect(stage,load=packet){
  const c=config(stage),data=[],seen=new Set()
  const usage={jobs:0,ticks:0}
  for(let i=0;i<c.parts;i++){
    const spec=config(stage,i),q=load(stage,i)
    const stats=summary(spec,q),tasks=schedule(spec)
    for(const k of ['jobs','ticks'])usage[k]+=stats[k]
    for(const [j,r] of q.records.entries()){
      const key=2*r.seed+r.seat
      assert.ok(!seen.has(key))
      seen.add(key)
      data.push([tasks[j],r])
    }
  }
  assert.equal(data.length,c.n*2*c.conditions.length*Object.keys(c.bench).length)
  data.sort(([a],[b])=>a.seed-b.seed||a.seat-b.seat)
  return {c,data,usage}
}
export function entrants(stage,variants=allVariants){
  const train=stage==='dev'?'pilot':'train'
  assert.ok(['dev','check','hold','adapt'].includes(stage))
  const c=config(stage)
  const {conditions,n,seed,bench,limit}=c
  const groups={},players={}
  const p=read(path(train,'both'))
  const pair=bestPair(p)
  for(const v of variants){
    const fit=read(path(train,v))
    assert.deepEqual(fit.manifest,p.manifest)
    const all=controllers(train,v,fit)
    for(const [k,x] of Object.entries(all)){
      if(v!=='both'&&x.fixed)continue
      const id=(v==='both'?'':v.toUpperCase())+k
      groups[id]=x
      players[id]=k==='Rapid5'?c.pilot:route(c.pilot,x)
    }
  }
  const picked=Object.keys(groups).find(k=>groups[k].fixed?.join()===pair.join())
  assert.ok(picked)
  return {spec:{players,conditions,n,seed,bench,limit},groups,picked}
}
export function compare(stage,variants=allVariants,load=packet){
  const {data,usage}=collect(stage,load)
  const {spec,groups,picked}=entrants(stage,variants)
  const games={},orders={},hist={}
  for(const id of Object.keys(groups)){
    games[id]=[]
    hist[id]={early:[0,0,0],late:[0,0,0],switches:0}
    orders[id]=[]
  }
  for(const [task,r] of data)for(const [id,rule] of Object.entries(groups)){
    const {i,a,b}=select(rule,r)
    const [result,ticks,hp]=r.rows[i]
    if(a!==null)hist[id].early[a]++
    if(b!==null){hist[id].late[b]++;hist[id].switches+=+(a!==b)}
    games[id].push({...task,result,ticks,hp,tank:42})
    orders[id].push(i)
  }
  const byCell=new Map()
  for(const [j,[t]] of data.entries()){
    const k=t.condition+'/'+t.enemy
    if(!byCell.has(k))byCell.set(k,[])
    byCell.get(k).push(j)
  }
  const sorted=Array.from(byCell.values()).flat()
  for(const id of Object.keys(groups)){
    games[id]=sorted.map(i=>games[id][i])
    orders[id]=sorted.map(i=>orders[id][i])
  }
  return {spec,games,hist,picked,usage,orders,step:byCell.size}
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  const {spec,games,hist,picked,usage}=compare(stage)
  console.log(stage,usage,'fixed schedule selected on training',picked)
  for(const [id,v] of Object.entries(games)){
    const {after:a,delta:d}=table(v,games.Rapid5,spec.seed,false)
    console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)),
      'second changes',hist[id].switches)
  }
}
