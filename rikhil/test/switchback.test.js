import test from 'node:test'
import assert from 'node:assert/strict'
import {category,createSwitchback} from '../season7/switchback/index.js'
import {params,bench,play,reference} from '../season7/switchback/game.js'
import {fit} from '../season7/switchback/train.js'
import {duel} from '../season6/duel.js'
import {stress} from '../season7/transfer/stress.js'
import {modes} from '../season7/polar/bench.js'
test('Switchback uses observed gaps and release offset',()=>{
 assert.equal(category({half:true}),'sampled')
 assert.equal(category({jitter:true,offset:2}),'irregular')
 assert.equal(category({offset:2}),'regular')
 assert.equal(category({offset:5}),'shifted')
})
test('Switchback admits supported paired gains and defaults to pilot',()=>{
 const g=[0,-1,1].map(result=>({result,decision:{key:'Twin-regular',t:138}}))
 assert.equal(fit([g]).rules['Twin-regular'],0)
 assert.equal(fit(Array(20).fill(g)).rules['Twin-regular'],2)
 assert.equal(fit(Array(20).fill(g.toReversed())).rules['Twin-regular'],0)
})
test('Switchback can delay commitment and ignores duplicate deliveries',()=>{
 const raw={fire:false,dx:0,dy:0}
 const b={color:15,sides:1,radius:34,x:420,y:0}
 const bot=createSwitchback({...params,fixed:2},3000,()=>raw)
 for(let tick=0;tick<=580;tick++){
  const f={tick,gridX:0,gridY:0,alive:true,entities:[b,...(tick%4?[]:[{...b,radius:14,x:351}])]}
  const a=bot(f)
  if(tick<576)assert.equal(a,raw)
  else assert.notEqual(a,raw)
  assert.equal(bot(f),a)
 }
 assert.equal(bot.sample().decision.t,136)
 assert.equal(bot.sample().overrides,5)
})
test('Forced controls match standard dispatcher under full and lossy delivery',()=>{
 const enemy=bench(1580000200,0).Triplet
 for(const [fixed,condition] of [[0,'center'],[1,'center'],[1,'burst']]){
   const q={seat:fixed,seed:1580000031,condition,enemy:'Triplet'}
   const pilot=fixed?{...reference,turnstile:params.tactics}:reference
   const args={...q,...modes[condition],policies:[pilot,enemy],limit:500}
   const ref=args.transport?stress(args):duel(args)
   const actual=play(q,enemy,{...params,fixed},500)
   for(const k of ['result','ticks','hp','timeout'])assert.deepEqual(actual[k],ref[k])
 }
})
