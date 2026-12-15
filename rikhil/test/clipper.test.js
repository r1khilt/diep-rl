import test from 'node:test'
import assert from 'node:assert/strict'
import {batch} from '../season7/clipper/index.js'
import {spec,check,native} from '../season7/clipper/bench.js'
for(const [i,condition] of ['center','burst','physics','near'].entries()){
 test('Clipper '+condition,()=>{
   const task={seed:2000000000+i,condition,seat:i%2,enemy:'Twin'}
   const s={...spec,limit:i===2?2:500,players:{...spec.players,Other:spec.bench.Triplet}}
   const b=batch(s,task)
   check(native(s,task),b.results)
   assert.ok(b.fallback.includes('Other'))
   assert.equal(b.shared,4)
 })
}
test('Clipper replays early and late divergences through native matches',()=>{
 const task={seed:2000010000,seat:0,condition:'center',enemy:'Triplet'}
 const b=batch(spec,task)
 assert.deepEqual(b.splits,{Off:86,Far:520})
 assert.equal(b.physical,3)
 check(native(spec,task),b.results)
})
test('Clipper rejects illegal builds and out-of-scope seeds',()=>{
 const task={seed:2000000001,seat:0,condition:'center',enemy:'Twin'}
 const bad={...spec.players.Haven2,build:{tank:42,stats:[]}}
 assert.throws(()=>batch({...spec,players:{bad}},task),/Illegal duel build/)
 assert.throws(()=>batch(spec,{...task,seed:2001000000}),assert.AssertionError)
})
