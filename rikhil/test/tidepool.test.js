import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {features,allow,logOdds} from '../season7/tidepool/gate.js'
import {createTidepool,timing} from '../season7/tidepool/index.js'
import {play,reference} from '../season7/tidepool/game.js'
import {target} from '../season7/weir/fit.js'
import {match,encode} from '../season7/polar/bench.js'
import {createReef} from '../season7/harbor/reef/index.js'
import {panel as paired} from '../season7/tidepool/compare.js'
test('Tidepool transfer restores each start, pilot and matched arm behind the browser comparison',()=>{
 const seen=new Set()
 for(const id of ['rapid','variable'])for(const test of ['burst','shift','off']){
   const {spec,games,usage}=paired(id,test)
   const q=games.Tidepool
   assert.equal(usage.games,test==='off'?72:1152)
   for(const r of q)if(!r.seat){
     assert.ok(!seen.has(r.seed))
     seen.add(r.seed)
   }
   const i=test==='off'?1:q.findIndex(r=>r.changes>0)
   assert.ok(i>=0)
   const g=q[i]
   assert.deepEqual(play(g,spec.bench[g.enemy],spec.players.Tidepool,spec.limit,spec.pilot),g)
   if(test==='off')assert.ok(q.every(r=>!r.changes))
 }
 const p=read('season7/tidepool/rapid-burst-rows.json')
 p[2].Tidepool.seed++
 assert.throws(()=>paired('rapid','burst',p))
})
const {models}=read('season7/tidepool/fit.json')
const red=(x,y,radius,sides)=>({x,y,radius,sides,self:false,color:15})
const frame=tick=>({alive:true,tick,gridX:0,gridY:0,healthFraction:1,entities:[
 red(330,10,34,1),red(400,60,15,3),red(240,9,7,1)]})
const command=Object.freeze({fire:true,dx:-1,dy:1,aimX:.4,aimY:.04})
test('Timing counts source gaps once and bins the long tail',()=>{
 const t=timing()
 for(const i of [0,2,7,20]){
  t.observe(frame(i))
  t.remember(frame(i),command)
 }
 const f=features(t.vec())
 assert.equal(f.n,3)
 assert.deepEqual(f.gaps,[0,1,0,0,1,0,0,0,1])
 assert.equal(allow(models.full,t.vec()),false)
})
test('Tidepool forced control reproduces Reef and caches duplicate frames',()=>{
 const a=createTidepool({force:true},3000,()=>command)
 const b=createReef(read('season7/harbor/reef/burst-model.json'),3000,()=>command)
 for(const i of [0,1,6,9,10,13,15,20,31]){
  const out=a(frame(i))
  assert.equal(out,a(frame(i)))
  assert.deepEqual(out,b(frame(i)))
 }
 assert.ok(a.sample().changes)
})
test('Causal pilot ignores labels, random seed fields and opponent identity',()=>{
 const make=()=>createTidepool({model:models.full},3000,()=>command)
 const a=make(),b=make()
 for(let t=0;t<200;t+=t%8===0?5:1){
  assert.deepEqual(a(frame(t)),b({...frame(t),condition:'untrusted',enemy:'unknown',seed:2050000000}))
 }
})
test('The camera-only control arm reproduces Variable on both seats',()=>{
 for(const seat of [0,1]){
  const q={seed:2059950000,seat,enemy:'GunnerTrapper',condition:'burst'}
  const v=play(q,target.GunnerTrapper,{})
  assert.deepEqual(encode(v),match({players:{Variable:reference},bench:target,limit:1500},q,'Variable'))
 }
})
test('Identical gap data give identical gap scores when action agreement changes',()=>{
 const vec=[80,5,12,32,24,13,4,4,2,1,0,0,...Array(24).fill(0)]
 const other=vec.slice()
 other[15]=12
 assert.equal(logOdds(models.gaps,vec),logOdds(models.gaps,other))
 assert.notEqual(logOdds(models.full,vec),logOdds(models.full,other))
})
import {support} from '../season7/tidepool/gate.js'
test('Support gate needs both gap types, enough releases and no late-lag peak',()=>{
 const {model}=read('season7/tidepool/support.json')
 const vec=[80,5,12,32,24,13,4,4,2,1,0,0,...Array(24).fill(0)]
 for(const j of [17,18,19])vec[j]=6
 assert.ok(support(model,vec))
 for(const patch of [{8:0},{6:0,7:0},{2:1},{21:8,22:8,23:8}]){
  assert.equal(support(model,Object.assign([...vec],patch)),false)
 }
})
import {early} from '../season7/tidepool/gate.js'
import {Rapid5} from '../season7/sundial/speed.js'
test('Early gate rejects repeated blackouts and slow command response',()=>{
 const model=read('season7/tidepool/early.json')
 const v=[30,8,10,16,7,4,1,1,0,1,0,0,...Array(24).fill(0)]
 for(const j of [17,18,19])v[j]=4
 assert.ok(early(model,v))
 assert.equal(early(model,Object.assign([...v],{9:2})),false)
 assert.equal(early(model,Object.assign([...v],{21:7,22:7,23:7})),false)
})
test('Rapid5 control remains byte-identical to native scoring',()=>{
 const q={seed:2059950001,seat:1,condition:'burst',enemy:'GunnerTrapper'}
 const g=play(q,target.GunnerTrapper,{},1500,Rapid5)
 assert.deepEqual(encode(g),match({players:{Rapid5},bench:target,limit:1500},q,'Rapid5'))
})
