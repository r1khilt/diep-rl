import test from 'node:test'
import assert from 'node:assert/strict'
import {detector,createRudder} from '../season7/rudder/index.js'
import {basic,arms} from '../season7/rudder/search.js'
import {play,reference} from '../season7/rudder/game.js'
import {roster} from '../season7/equinox/recipe.js'
import {duel} from '../season6/duel.js'
import {stress} from '../season7/transfer/stress.js'
import {modes} from '../season7/polar/bench.js'
import {rng} from '../sim/engine.js'
import {evolve} from '../season7/rudder/fit.js'
const b={color:15,radius:34,sides:1,x:440,y:0}
function frame(tick,r=14,h=18,hp=1){
 return {tick,alive:true,gridX:0,gridY:0,healthFraction:hp,entities:[b,...[-h,h].map(y=>({...b,radius:r,x:380,y}))]}
}
test('Rudder requires three separated parallel pairs',()=>{
 const watch=detector()
 for(const t of [0,1,8,9])assert.equal(watch(frame(t),b),false)
 assert.equal(watch(frame(16),b),true)
 for(const [r,h] of [[10,18],[14,30],[14,3]]){
  const reject=detector()
  for(const t of [0,8,16,24])assert.equal(reject(frame(t,r,h),b),false)
 }
})
test('Rudder holds the base aim and respects recovery and frame repeats',()=>{
 const a={dx:0,dy:0,aimX:.31,aimY:-.76,fire:true}
 let calls=0
 const bot=createRudder({...basic,rest:20},3000,()=>{calls++;return a})
 for(const t of [0,8,16]){
   const g=bot(frame(t))
   assert.equal(bot(frame(t)),g)
   assert.equal(g.aimX,a.aimX)
   if(t===16)assert.notDeepEqual(g,a)
 }
 assert.equal(calls,3)
 assert.equal(bot(frame(17,14,18,.8)),a)
 assert.notDeepEqual(bot(frame(38,14,18,.8)),a)
})
test('Rudder deterministic mutations and untouched fallback across timings',()=>{
 assert.deepEqual(evolve(basic,rng(1750000100),1),evolve(basic,rng(1750000100),1))
 for(const [seat,condition] of [[0,'center'],[1,'short'],[1,'burst']]){
   const q={seat,condition,seed:1750000050,enemy:'Triplet'}
   const g=play(q,roster.Triplet,arms.Keep,240)
   const params={...q,...modes[condition],limit:240,policies:[reference,roster.Triplet]}
   const ref=params.transport?stress(params):duel(params)
   for(const k of ['ticks','hp','timeout','result'])assert.deepEqual(g[k],ref[k])
 }
})
test('Conservative policy uses actual delivered intervals through first contact',()=>{
 const a={dx:0,dy:0,aimX:.3,aimY:.1,fire:true}
 for(const [kind,ticks] of [
  ['regular',Array.from({length:17},(_,i)=>i)],
  ['sampled',Array.from({length:9},(_,i)=>2*i)],
  ['irregular',[0,2,3,8,11,16]]
 ]){
   const p={regular:basic,sampled:arms.Keep,irregular:basic}
   const bot=createRudder(p,3000,()=>a)
   for(const t of ticks){
     const f=frame(t)
     if(t%8)f.entities=[b]
     bot(f)
   }
   assert.equal(bot.sample().id,kind)
   assert.equal(bot.sample().changed,kind==='sampled'?0:1)
   bot(frame(21))
   assert.equal(bot.sample().id,kind)
 }
})

import {read} from '../season6/common.js'
import {match} from '../season7/polar/bench.js'
import {ledger,spec,verify} from '../season7/rudder/archive.js'
test('The conservative archive replays observed branches through production dispatch',()=>{
 const p=read('season7/rudder/records.json'),rows=verify(p)
 assert.deepEqual(ledger().total,{jobs:19766,ticks:13587374})
 assert.equal(rows.Safe.length,2016)
 for(const category of ['regular','irregular','sampled']){
  const i=rows.Rudder.findIndex(q=>q.id===category&&q.changed>0)
  assert.ok(i>=0)
  for(const j of [i,i^1]){
   const q=rows.Safe[j]
   assert.deepEqual(match(spec,q,'Safe'),[q.result,q.ticks,+q.timeout,...q.hp])
  }
 }
 p.rows[0][2][0]*=-1
 assert.throws(()=>verify(p))
})
