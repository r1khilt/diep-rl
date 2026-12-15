import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {verify} from '../season7/wild/auk-search.js'
import {match} from '../season7/polar/bench.js'
import {baseline,targets} from '../season7/auk/games.js'
import {audit} from '../season7/auk/audit.js'

const load=k=>read('season7/auk/'+k+'.json')
test('Auk registry agrees with the original recorded matchup and audited ledger',()=>{
  assert.deepEqual(audit(),load('audit'))
  const p=load('fixed'),actor={...baseline,auk:load('local')}
  for(const seat of [0,1]){
    const [result,ticks,a,b,changes]=p.rows.Auk[seat]
    assert.ok(changes>0)
    const task={condition:'center',seat,seed:p.config.seed,enemy:'Hunter'}
    assert.deepEqual(match({players:{Auk:actor},bench:targets,limit:1500},task,'Auk'),
      [result,ticks,+(a>0&&b>0),a,b])
  }
})

test('Independent search verifies ranks, participants, seeds and counters',()=>{
  const p=load('island')
  assert.deepEqual(verify('smoke',p),{jobs:64,ticks:18971})
  assert.throws(()=>verify('main',p))
  for(const change of [
    q=>q.name='wild7-sextile-smoke',q=>q.done=false,q=>q.usage.ticks++,
    q=>q.shards[1].seed++,q=>q.shards[1].rounds[0].ranking.reverse(),
    q=>q.shards[1].rounds[0].data.config.enemies.reverse()
  ]){
    const q=structuredClone(p)
    change(q)
    assert.throws(()=>verify('smoke',q))
  }
})
