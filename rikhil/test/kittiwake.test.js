import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {Rapid5} from '../season7/sundial/speed.js'
import {clock} from '../season7/kittiwake/clock.js'
import {fit,predict} from '../season7/kittiwake/tree.js'
import {createKittiwake} from '../season7/kittiwake/index.js'
import {play,file,subset} from '../season7/kittiwake/game.js'
import {match,encode} from '../season7/polar/bench.js'
import {study} from '../season7/kittiwake/study.js'
import {table} from '../season7/polar/paired.js'

test('Kittiwake confirmation preserves every seat and checks missing and extra decisions',()=>{
  const {spec,games}=study('main')
  const r=table(games.Kittiwake,games.Rapid5,spec.seed,false)
  assert.equal(r.starts,200)
  assert.deepEqual([r.after.w,r.after.l,r.after.d],[366,29,5])
  assert.ok(Math.abs(r.delta.mean-.05375)<1e-10)
  assert.equal(study('shift').games.Rapid5.length,200)
  assert.equal(study('off').games.Rapid5.length,128)
  const rows=read(file('strict-main-rows'))
  rows[0].Kittiwake.seat=1
  assert.throws(()=>study('main',rows))
})
const command=Object.freeze({dx:1,dy:-1,aimX:.41,aimY:.03,fire:true})
const red=(x,y,radius)=>({x,y,color:15,self:false,radius,sides:1})
const frame=tick=>({tick,gridX:3,gridY:5,healthFraction:1,alive:true,entities:[red(420,25,34),red(250,16,14),red(275,38,14)]})
test('Tree learns occupied lags and does not mark missing observations negative',()=>{
 const rows=Array.from({length:600},(_,i)=>i%2?{x:[1],y:[0,3]}:{x:[0],y:[1,2]})
 const tree=fit(rows)
 assert.ok(predict(tree,[1])[0]>.9)
 assert.ok(predict(tree,[0])[0]<.1)
 assert.ok(predict(tree,[0])[2]>0)
})
test('Source clock distinguishes half cadence and a burst',()=>{
 const c=clock()
 let s
 for(let i=0;i<=20;i+=2)s=c.observe(frame(i))
 assert.equal(s.half,true)
 s=c.observe(frame(26))
 assert.equal(s.half,false)
 assert.equal(s.irregular,true)
 assert.equal(s.peak,6)
})
test('Kittiwake preserves regular frames, caches duplicate commands and ignores scenario hints',()=>{
 const model=read(file('model'))
 let n=0
 const a=createKittiwake(model,3000,()=>{n++;return command})
 const b=createKittiwake(model,3000,()=>command)
 for(let i=0;i<80;i++){
  const f=frame(i)
  assert.equal(a(f),command)
  assert.equal(a(f),command)
  assert.deepEqual(a(f),b({...f,condition:'sampled',enemy:'unknown'}))
 }
 assert.equal(n,80)
 assert.equal(a.report().changes,0)
})
test('Harness scores Rapid5 exactly like native match',()=>{
 const bench=subset(['Twin'])
 for(const [seat,condition] of ['burst','sampled'].entries()){
   const q={seed:2142980000+seat,seat,condition,enemy:'Twin'}
   assert.deepEqual(encode(play(q,bench.Twin)),match({players:{Rapid5},bench,limit:1500},q,'Rapid5'))
 }
})
import {narrow} from '../season7/kittiwake/narrow.js'
test('Narrow gate needs an inbound pair of exposures and rejects mixed shapes',()=>{
 const watch=narrow()
 const tracked=tick=>({...frame(tick),entities:[red(400,0,34),red(330,0,14),red(285,0,14)]})
 assert.equal(watch(tracked(1)),null)
 assert.equal(watch(tracked(5)),'drift')
 assert.equal(watch(tracked(11)),'tree')
 assert.equal(watch({...tracked(14),entities:[red(100,0,18)]}),null)
 assert.equal(watch(tracked(20)),null)
})
test('A long interval alone is insufficient for using the tree',()=>{
 const watch=narrow()
 const tracked=tick=>({...frame(tick),entities:[red(400,0,34),red(330,0,14)]})
 watch(tracked(1))
 assert.equal(watch(tracked(7)),'drift')
 assert.equal(watch(tracked(13)),'drift')
})
import {createPlayable} from '../season7/kittiwake/playable.js'
import {mutate} from '../season7/kittiwake/game.js'
test('Playable strict policy replays recorded changes in both modes',()=>{
 const enemies=mutate(['Triplet','Twin','PentaShot','MachineGun','Streamliner'],2142310000,4)
 const records=read(file('strict-main-rows'))
 for(const k of ['sampled','burst']){
  const {Kittiwake:g}=records.find(r=>r.Kittiwake.condition===k&&r.Kittiwake.changes)
  const {condition,seed,enemy,seat}=g
  assert.deepEqual(play({condition,seed,enemy,seat},enemies[enemy],createPlayable),g)
 }
})
