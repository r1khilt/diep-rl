import test from 'node:test'
import assert from 'node:assert/strict'
import {council,choose,margin,gate,observe} from '../season7/council/index.js'
import {pilots,train,fresh} from '../season7/council/field.js'
import {fit,tally} from '../season7/council/fit.js'
import {digest} from '../season7/matched.js'
import {game} from '../season7/council/run.js'
import {panel} from '../season7/council/compare.js'
import {audit} from '../season7/council/audit.js'
import {read} from '../season6/common.js'
test('All Council branches reconstruct and a real switch replays in each held panel',()=>{
 assert.deepEqual(audit(),read('season7/council/audit.json'))
 for(const id of ['fresh','fixed']){
  const {spec,games}=panel(id)
  const switched=games.Council.filter(g=>g.pick)
  assert.equal(switched.length,5)
  const entry=switched[0]
  const q=game(entry,spec.bench[entry.enemy],spec.players.Council)
  assert.deepEqual(q.g.slice(0,2),[entry.result,entry.ticks])
  assert.equal(games.Council.reduce((n,g,i)=>n+g.result-games.Haven2[i].result,0),0)
 }
})
const f=tick=>({tick,alive:true,gridX:0,gridY:0,healthFraction:1,entities:[]})
test('all experts share the entire build',()=>{
 for(const q of pilots)assert.deepEqual(q.build,pilots[0].build)
 assert.throws(()=>council([...pilots,{build:{tank:42,stats:[]}}],5000,()=>()=>({}),0))
})
test('prefix is played once by Haven2 and replayed to the chosen expert',()=>{
 const calls=pilots.map(()=>[])
 const create=w=>frame=>{
  const id=pilots.indexOf(w)
  calls[id].push(frame.tick)
  return {id}
 }
 const act=council(pilots,5000,create,2)
 for(const t of [0,15,15,31])assert.equal(act(f(t)).id,0)
 assert.deepEqual(calls[2],[])
 assert.equal(act(f(34)).id,2);assert.equal(act(f(34)).id,2)
 assert.deepEqual(calls,[[0,15,31],[],[0,15,31,34]])
 assert.equal(act.decision().t,34)
})
test('zero margin and threshold ties keep the prior',()=>{
 assert.equal(choose({threshold:.1,forest:[[.1],[-.1]]},[]),0)
 assert.equal(choose({threshold:0,forest:[[0],[0]]},[]),0)
 assert.equal(margin([[0,1,-.2,.2]],[3]),.2)
})
test('features are finite without a tracked body',()=>{
 const read=observe(5000)
 for(const t of [0,1,4,gate])assert.ok(read(f(t)).every(Number.isFinite))
})
test('paired forest learns a conditional advantage',()=>{
 const rows=Array.from({length:120},(_,i)=>({x:[i%2],g:[[0],[i%2?1:-1],[-1]]}))
 const model=fit(rows,2040900000,32)
 assert.equal(choose(model,[1]),1);assert.equal(choose(model,[0]),0)
 assert.equal(tally(rows,model).better,60)
})
test('all ten fresh opponents differ from training',()=>{
 const ids=new Set(Object.values(train).map(q=>digest(q)))
 for(const q of Object.values(fresh))assert.ok(!ids.has(digest(q)))
})
test('reject out-of-range seeds',()=>{
 assert.throws(()=>game({seed:2039999999,seat:0,condition:'center'},train.Hunter,0))
})
