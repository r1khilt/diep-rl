import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {comparison,ledger} from '../season7/eddyline/comparison.js'
import {table} from '../season7/polar/paired.js'

test('Eddyline regroups interleaved starts without losing seats or duplicating games',()=>{
  assert.deepEqual(ledger(),{jobs:27400,ticks:8378972})
  const starts=new Set()
  for(const [k,w,l,d] of [['primary',1042,555,3],['transfer',979,141,0],['helios',640,360,0],['ablate',null,null,null]]){
    const {spec,games,base,step}=comparison(k)
    const q=table(games.Eddyline,games[base],spec.seed,false)
    if(w===null)assert.ok(Math.abs(q.after.mean-.6625)<1e-12)
    else assert.deepEqual([q.after.w,q.after.l,q.after.d],[w,l,d])
    for(const [j,row] of games[base].entries()){
      if(row.seat)continue
      assert.ok(!starts.has(row.seed))
      starts.add(row.seed)
      if(j%(2*spec.n))assert.equal(row.seed,games[base][j-2].seed+step)
    }
  }
})

test('An unexpected movement count, new model or shifted layout cannot enter the comparison',()=>{
  for(const change of [q=>q.rows[7].out[1][2]=-1,q=>q.arms[1].tree.arm=1,q=>q.rows[3].job.seed++]){
    const q=read('season7/eddyline/primary.json')
    change(q)
    assert.throws(()=>comparison('primary',q))
  }
})
