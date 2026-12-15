import test from 'node:test'
import assert from 'node:assert/strict'
import {createWeir,defaults} from '../season7/weir/index.js'
import {play,reference} from '../season7/weir/game.js'
import {roster} from '../season7/equinox/recipe.js'
import {modes} from '../season7/polar/bench.js'
import {duel} from '../season6/duel.js'
import {stress} from '../season7/transfer/stress.js'
import {change} from '../season7/weir/fit.js'
import {rng} from '../sim/engine.js'
const body={color:15,sides:1,radius:34,x:470,y:0}
function frame(tick,trap=15,small=7){
 return {alive:true,tick,gridX:0,gridY:0,entities:[body,{...body,sides:3,radius:trap},{...body,radius:small}]}
}
const a={fire:true,aimX:.31,aimY:.23,dx:0,dy:0}
test('Weir requires Gunner evidence and does not change Auto Trapper',()=>{
 for(const [r,s] of [[12,10],[15,10],[12,7],[15,14]]){
   const bot=createWeir(defaults,3000,()=>a)
   assert.equal(bot(frame(1,r,s)),a)
   assert.equal(bot(frame(5,r,s)),a)
 }
})
test('Weir uses the same choice on duplicate deliveries and times out old targets',()=>{
 let calls=0
 const bot=createWeir(defaults,3000,()=>{calls++;return a})
 const q=bot(frame(1))
 assert.equal(q.dx,1)
 assert.equal(q.aimX,a.aimX)
 assert.equal(bot(frame(1)),q)
 assert.equal(calls,1)
 assert.equal(bot({...frame(140),entities:[]}),a)
})
test('Weir keeps all off-target actions during changes of cadence',()=>{
 const bot=createWeir({adaptive:true,regular:{keep:true},sampled:{keep:true},irregular:defaults},3000,()=>a)
 assert.equal(bot(frame(1)),a)
 assert.equal(bot(frame(3)),a)
 assert.equal(bot(frame(6)).dx,1)
})
test('Weir control matches native full and delayed delivery',()=>{
 for(const [condition,seat] of [['center',0],['burst',1]]){
   const q={condition,seat,seed:1930000051,enemy:'GunnerTrapper'}
   const g=play(q,roster.GunnerTrapper,{keep:true},280)
   const cfg={...q,...modes[condition],limit:280,policies:[reference,roster.GunnerTrapper]}
   const ref=cfg.transport?stress(cfg):duel(cfg)
   for(const k of ['ticks','hp','result','timeout'])assert.deepEqual(g[k],ref[k])
 }
 assert.deepEqual(change(defaults,rng(1930000012),1),change(defaults,rng(1930000012),1))
})
import {costs,match,defaults as evadeDefaults} from '../season7/weir/evade.js'
test('Weir matches each observed small circle at most once',()=>{
 const rows=[{x:130,y:0,r:7},{x:131,y:1,r:7}]
 const prev=[{x:150,y:0,r:7}]
 match(rows,prev,1)
 assert.equal(rows.filter(q=>q.steps).length,1)
 assert.equal(rows[0].u,-20)
})
test('Weir projected path ranks leaving an incoming line above coasting',()=>{
 const row=[{x:390,y:0,r:7,u:-19,v:0,steps:3}]
 const risk=costs(row,{x:0,y:0,ux:0,uy:0},evadeDefaults,2)
 assert.ok(risk[4]>risk[1])
 assert.equal(risk[1],risk[7])
 assert.ok(risk.every(Number.isFinite))
})
test('Weir delayed aim waits for a five tick gap and leaves movement intact',()=>{
 const p={tide:true,move:false,aim:true,lead:.9,delay:8,stack:.94,wing:0,center:.8}
 const bot=createWeir(p,3000,()=>a)
 assert.equal(bot(frame(0)),a)
 assert.equal(bot(frame(4)),a)
 const out=bot(frame(9))
 assert.deepEqual([out.dx,out.dy,out.fire],[a.dx,a.dy,a.fire])
 assert.notEqual(out.aimX,a.aimX)
 assert.equal(bot(frame(9)),out)
 const other=createWeir(p,3000,()=>a)
 assert.equal(other(frame(0,12,10)),a)
 assert.equal(other(frame(10,12,10)),a)
})
import {fit} from '../season7/weir/learn.js'
import {select} from '../season7/weir/tide.js'
test('Weir delay fit learns paired response differences and abstains on ties',()=>{
 const rows=Array.from({length:120},(_,i)=>({x:[1,i%2?1:-1],y:i%2?[0,1,0,0]:[0,0,0,1]}))
 const policy=fit(rows)
 assert.equal(select(policy,[1,1]),1)
 assert.equal(select(policy,[1,-1]),3)
 assert.equal(select(fit(rows.map(r=>({...r,y:[1,1,1,1]}))),[1,1]),0)
})

import {read} from '../season6/common.js'
test('Weir separates the timing streams from game records and checks the frozen confirmation',()=>{
  const {ledger,total}=read('season7/weir/ledger.json')
  const sum=entries=>Object.fromEntries(['jobs','ticks'].map(k=>[k,entries.reduce((s,r)=>s+r[k],0)]))
  assert.deepEqual(sum(Object.values(ledger)),total)
  assert.deepEqual(sum(Object.entries(ledger).filter(([k])=>!/streams$/i.test(k)).map(([,v])=>v)),
    {jobs:35681,ticks:11827816})
  const q=read('season7/weir/confirm.json')
  assert.deepEqual(q.usage,ledger.confirm)
  const {Weir,Haven2,delta,grid}=q.stats.all
  assert.equal(Weir.games,2*delta.starts)
  assert.equal(Weir.games,Haven2.games)
  assert.equal(Weir.ticks+Haven2.ticks,q.usage.ticks)
  assert.equal(grid.flat().reduce((a,b)=>a+b,0),Weir.games)
  for(const u of [Weir,Haven2]){
    assert.equal(u.w+u.d+u.l,u.games)
    assert.equal((u.w+u.d/2)/u.games,u.points)
  }
  assert.ok(Math.abs(Weir.points-Haven2.points-delta.mean)<1e-11)
})
