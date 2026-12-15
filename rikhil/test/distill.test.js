import {test} from 'node:test'
import assert from 'node:assert/strict'
import {digest,pack,unpack,steps,seed,starts} from '../season7/distill/shard.js'
import {merge} from '../season7/distill/merge.js'
import {names,width} from '../season7/chorus/index.js'
import {schedule} from '../season7/chorus/recipe.js'
const plan=schedule(seed,starts)
const x=Array.from({length:width*steps},(_,i)=>Math.fround(Math.sin(i)))
const shard=offset=>({digest,offset,count:1,usage:{jobs:2*names.length,ticks:100*names.length*2,seconds:1},
  rows:plan.slice(2*offset,2*offset+2).map(row=>pack({...row,x,
    records:Object.fromEntries(names.map(name=>[name,{ticks:100,result:0,timeout:false}]))}))})
test('Teacher shards preserve exact floats, labels and both seats when merged out of order',()=>{
  const data=merge([shard(1),shard(0)],2)
  assert.deepEqual(data[1].x,x)
  assert.deepEqual(data.at(-1),{usage:{jobs:20,ticks:2000,seconds:2}})
  assert.deepEqual(data.slice(1,-1).map(r=>[r.seed,r.seat]),[[seed,0],[seed,1],[seed+1,0],[seed+1,1]])
  assert.equal(unpack(pack({x:null})).x,null)
  assert.throws(()=>pack({x:[...x,0]}))
  assert.throws(()=>unpack({x:'AAAA'}))
})
test('Overlaps, gaps and altered teacher data fail closed',()=>{
  assert.throws(()=>merge([shard(0),shard(0)],2))
  assert.throws(()=>merge([shard(1)],1))
  for(const edit of [r=>r.digest='other',r=>r.usage.ticks++,r=>r.rows[1].seat=0,
    r=>r.rows[0].records.Helm.result=2,r=>delete r.rows[1].records.Summit]){
    const a=shard(0)
    edit(a)
    assert.throws(()=>merge([a],1))
  }
})
