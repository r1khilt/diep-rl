import {readStudies} from '../season7/catalog.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {signature,detector,observe} from '../season7/tack/detect.js'
import {createTack} from '../season7/tack/index.js'
import {Rapid5,Five,file,trim,play,entireField} from '../season7/tack/game.js'
import {match,encode} from '../season7/polar/bench.js'
const narrow=[-16,65,36,61],wide=[-14,55,60,19]
const cfg=read(file('detector')).selected
test('Tack identifies two distinct pairs under rotation',()=>{
 assert.equal(signature(narrow),1)
 assert.equal(signature(wide),2)
 assert.equal(signature([-65,-16,-61,36]),1)
 assert.equal(signature([...wide,15,52]),0)
 assert.equal(signature([-18,53,18,53]),0)
})
test('Tack rejects a single width, repeated parallel pairs and stale evidence',()=>{
 const watch=detector(cfg)
 assert.equal(watch(0,narrow),false)
 assert.equal(watch(8,narrow),false)
 assert.equal(watch(50,wide),false)
 assert.equal(watch(52,narrow),true)
})
test('Tack ignores allies, triangles and occluded rivals',()=>{
 const b={x:81,y:23,color:15,sides:1,radius:34}
 const a={...b,x:b.x+35,radius:14}
 const row=[a,{...a,color:2},{...a,sides:3},{...a,self:true}]
 assert.deepEqual(observe({entities:row}),[])
 assert.deepEqual(observe({entities:[b,...row]}),[35,0])
})
test('Tack gate rejects the complete development negative set',()=>{
 for(const g of read(file('negatives'))){
  const watch=detector(cfg)
  for(const [t,...row] of g.frames)assert.equal(watch(t,row),false,g.enemy)
 }
})
test('Tack control wrappers reproduce both native builds and scoring',()=>{
 assert.deepEqual(Five.build,Rapid5.build)
 const players={Rapid5,Five}
 for(const [seat,condition] of ['center','burst'].entries()){
  const q={seed:2119950000+seat,condition,seat,enemy:'PentaShot'}
  for(const name in players){
   const act=(side,base)=>name==='Five'?base:createTack({detector:cfg,keep:true},side,base,trim)
   const row=play(q,entireField.PentaShot,act)
   assert.deepEqual(encode(row),match({players,limit:1500,bench:entireField},q,name))
  }
 }
})
import {createPlayable} from '../season7/tack/playable.js'
import {createAgent} from '../season4/agents.js'
test('Directed Tack rejects outgoing paired shapes in the wrong direction',()=>{
 const body={color:15,sides:1,radius:34,x:0,y:420}
 const pair=sign=>[0,2].map(i=>({...body,radius:14,x:narrow[i],y:body.y+sign*narrow[i+1]}))
 assert.equal(signature(observe({entities:[body,...pair(-1)]},true)),1)
 assert.deepEqual(observe({entities:[body,...pair(1)]},true),[])
})
test('Playable Tack matches the corrected Booster control on the failure seed',()=>{
 const q={seed:2113100066,seat:1,condition:'clean',enemy:'Booster'}
 const g=play(q,entireField.Booster,side=>createPlayable(Rapid5,side,createAgent))
 assert.equal(g.at,null)
 assert.equal(g.changes,0)
 assert.deepEqual(encode(g),match({players:{Rapid5},bench:entireField,limit:1500},q,'Rapid5'))
 assert.throws(()=>createPlayable(Five,3000,createAgent),/Rapid5/)
})
test('Directed evidence uses an unmodified Rapid5 control',()=>{
 for(const k of ['strict-negative','strict-confirm']){
   const rows=read(file(k+'-rows'))
   for(const {Rapid5,Tack} of rows){
     assert.equal(Rapid5.changes,0)
     if(!Tack.changes)assert.deepEqual(encode(Rapid5),encode(Tack))
   }
   if(k==='strict-confirm')assert.ok(rows.some(({Tack})=>Tack.changes>0))
 }
})

import {compare as tackComparison} from '../season7/tack/compare.js'
import {score as browserScore} from '../dashboard/study-score.js'
test('The directed policy in the agent registry reproduces both seats and the corrected totals',()=>{
  const {spec,games}=tackComparison('strict-confirm')
  const stats=read(file('strict-confirm')).all
  const study=readStudies().tackdirected
  const delta=browserScore(study,'Tack','Rapid5')
  assert.equal(delta.starts,252)
  assert.ok(Math.abs(delta.delta-6/504)<1e-10)
  for(const [id,v] of Object.entries(games)){
    assert.equal(v.length,504)
    assert.equal(v.filter(g=>g.result===1).length,stats[id].w)
    assert.equal(v.filter(g=>g.result===-1).length,stats[id].l)
    for(const g of v.slice(0,2))assert.deepEqual(match(spec,g,id).slice(0,2),[g.result,g.ticks])
  }
  const Tack={...spec.players.Tack,tack:{...spec.players.Tack.tack,keep:true}}
  assert.throws(()=>createAgent(Tack,3000),/Tack pilot/)
  const broken=read(file('strict-confirm-rows'))
  broken[0].Rapid5=broken[0].Tack
  assert.throws(()=>tackComparison('strict-confirm',broken))
  const audit=read(file('report'))
  assert.equal(audit.games,7808)
  assert.equal(audit.ticks,4096425)
})
