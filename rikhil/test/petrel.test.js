import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {encode,match} from '../season7/polar/bench.js'
import {file,actor,play,subset,Vortex} from '../season7/petrel/game.js'
import {createPlayable} from '../season7/petrel/playable.js'
import {study,panels} from '../season7/petrel/study.js'
const model=read(file('model'))
test('Petrel is frozen to an odd half-rate phase with the full late veto',()=>{
 assert.deepEqual(model,{align:true,odd:true,stable:6,maxOffset:11,fixedUntil:3})
 const v=createPlayable(Vortex,3000,createAgent)
 assert.equal(v.report().changes,0)
 assert.throws(()=>createPlayable({...Vortex,arc:null},3000,createAgent),/Expected Vortex/)
})
test('Measured pilot and ordinary dispatcher agree on native burst and sampled games',()=>{
 const bench=subset(['Twin'])
 for(const [seat,condition] of ['burst','sampled'].entries()){
   const q={seed:2144480000+seat,seat,enemy:'Twin',condition}
   const g=play(q,bench.Twin,model)
   assert.equal(g.changes,0)
   assert.deepEqual(encode(g),match({players:{Vortex},bench,limit:1500},q,'Vortex'))
 }
})
test('Petrel repeats a command only once for duplicate camera ticks',()=>{
 const bot=actor(model,3000)
 const f={tick:0,gridX:5,gridY:3,level:45,tank:42,stats:Vortex.build.stats,
   alive:true,healthFraction:1,entities:[]}
 const a=bot(f)
 assert.deepEqual(bot({...f,enemy:'unused',seed:2144480010,condition:'irrelevant'}),a)
})
test('Directed timing controller replays real course choices in both seats',()=>{
 const {games,spec}=study('odd')
 for(const seat of [0,1]){
  const g=games.Petrel.find(q=>q.seat===seat&&q.changes>0&&q.protected>0)
  assert.ok(g)
  const {seed,condition,enemy,tank,...rest}=g
  const expected={seed,condition,enemy,...rest}
  assert.deepEqual(play({seed,seat,condition,enemy},spec.bench[enemy],model),expected)
 }
})
test('Study validates every seat, identity and unchanged outcome',()=>{
 for(const k in panels)assert.ok(study(k).games.Petrel.length>0)
 const rows=read(file('odd-rows'))
 rows[0].Vortex.seat=1
 assert.throws(()=>study('odd',rows),assert.AssertionError)
})
