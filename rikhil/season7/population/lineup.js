import assert from 'node:assert/strict'
import {hash} from './population.js'
import {register} from './freeze.js'
import {candidates,choose,design} from './qualify.js'

// Reconstruct the proposed lineup before the separate confirmation gate.
// No blind outcomes enter training.
export function lineup(s,locked){
  const bank=candidates(s,register(s))
  const {training,selection,confirmation,chosen}=locked
  assert.deepEqual(Object.keys(locked).sort(),['chosen','confirmation','selection','training'])
  assert.equal(s.freeze,training)
  assert.deepEqual({selection,confirmation},design(s.seed))
  assert.equal(chosen.length,bank.length)
  return Object.fromEntries(chosen.map(({id,tank,hashes,index,scores},i)=>{
    const group=bank[i]
    assert.equal(id,group.id)
    assert.equal(tank,group.tank)
    assert.deepEqual(hashes,group.list.map(hash))
    assert.equal(scores.length,hashes.length)
    for(const row of scores){
      assert.equal(row.length,3*selection.n*2*selection.modes.length)
      assert.ok(row.every(v=>[-1,0,1].includes(v)))
    }
    assert.equal(index,choose(scores))
    return [id,group.list[index]]
  }))
}
