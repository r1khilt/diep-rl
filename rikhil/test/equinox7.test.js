import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {game} from '../season7/lagoon/game.js'
import {createAgent} from '../season4/agents.js'
import {load,train,Linear,Press} from '../season7/meridian/equinox7/bench.js'
import {plan,panels} from '../season7/meridian/equinox7/panels.js'
import {arms} from '../season7/meridian/equinox7/confirm.js'
import {report,hash} from '../season7/meridian/equinox7/report.js'
import {playable,createEquinox7,names} from '../season7/meridian/equinox7/playable.js'
import {tracker} from '../season7/meridian/equinox7/tracker.js'

test('Equinox7 records retain one legal build and the same frozen timing weights',()=>{
 for(const id of names){
  const q=playable(id,read)
  assert.equal(q.build.stats.join(),'1,7,7,7,7,2,2,0')
  assert.equal(q.build.stats.reduce((a,b)=>a+b),33)
  assert.equal(typeof createEquinox7(q,3000,createAgent),'function')
  if(id!=='Equinox7Lean')assert.equal(hash(q.equinox7.model),hash(Press.fastZenith.pilot.pilot.vega))
 }
 const q=playable('Equinox7',read)
 assert.throws(()=>playable('Unknown',read))
 assert.throws(()=>createEquinox7({...q,build:Linear.build},3000,createAgent))
 assert.throws(()=>createEquinox7({...q,pilot:q},3000,createAgent))
 assert.throws(()=>createEquinox7({...q,equinox7:{id:'Equinox7',model:null}},3000,createAgent))
 assert.throws(()=>createEquinox7(q,0,createAgent))
})
test('Equinox7 match counts, bootstrap and disjoint paired starts reproduce',()=>{
 const {metrics,ledger}=report()
 assert.deepEqual(load('ledger'),ledger)
 assert.deepEqual(load('report'),metrics)
 const seen=new Set()
 for(const k in ledger.stages){
   const rows=load(k)
   if(k in panels){
     assert.deepEqual(rows.map(r=>r[0]),plan(k))
     for(const [t,g] of rows){
       assert.ok(!seen.has(t.seed))
       assert.deepEqual(Object.keys(g),Object.keys(arms))
       for(const [score,ticks] of Object.values(g)){
         assert.ok([-1,0,1].includes(score)&&ticks>=1&&ticks<=1500)
       }
     }
   }
   for(const [t] of rows){
     assert.ok(t.seed>=2008800000&&t.seed<2009000000)
     seen.add(t.seed)
   }
 }
})
test('Equinox7 detector distinguishes public body and projectile signatures',()=>{
 const f=(tick,sides,radius)=>({tick,gridX:0,gridY:0,entities:[
   {x:150,y:15,radius:34,color:15,sides:1},{x:80,y:10,radius,sides,color:15}]})
 for(const [s,r,expected] of [[1,33,'large'],[3,14,'swarm'],[4,31,'factory'],[1,9,'gun']]){
  const sense=tracker(true)
  for(let j=0;j<4;j++)sense(f(j,s,r))
  assert.equal(sense(f(4,s,r)).family,expected)
 }
})
test('Equinox7 replays both Factory seats from delivered camera fields only',()=>{
 const keys=new Set(['alive','tick','gridX','gridY','entities','tank','stats','healthFraction','points','score','level'])
 const q=playable('Equinox7',read)
 const pair=load('repeat').filter(([t])=>t.enemy==='Factory').slice(0,2)
 assert.equal(pair.length,2)
 for(const [t,g] of pair){
   const actual=game(q.pilot,train.Factory,t,(base,side)=>{
     const agent=createEquinox7(q,side,()=>base)
     const act=f=>{
       const frame=new Proxy(f,{get(o,k){
        if(typeof k==='string')assert.ok(keys.has(k),k)
        return o[k]
       }})
       const a=agent(frame)
       assert.deepEqual(agent(frame),a)
       return a
     }
     act.usage=agent.usage
     return act
   })
   assert.deepEqual(actual,g.Equinox7)
   assert.deepEqual(game(q,train.Factory,t),g.Equinox7)
 }
})
test('The three public Equinox7 presets reproduce their matched transfer results',()=>{
 const rivals=panels.transfer[2]
 const pair=load('transfer').slice(0,2)
 assert.deepEqual(pair.map(([t])=>t.seat),[0,1])
 for(const [t,g] of pair)for(const [id,arm] of [['Equinox7','Equinox7'],['Equinox7Lean','Lean'],['Equinox7Aim','Aim']]){
   const player=playable(id,read)
   assert.deepEqual(game(player,rivals[t.enemy],t),g[arm])
 }
})
