import assert from 'node:assert/strict'
import test from 'node:test'
import {createAgent} from '../season4/agents.js'
import {game} from '../season7/lagoon/game.js'
import {Ternion,panels} from '../season7/ternion/scale.js'
import {createTernion} from '../season7/ternion/index.js'
import {plan,match} from '../season7/polar/bench.js'

test('The frozen Ternion response reproduces both seats in the registered agent',()=>{
  const used=new Set()
  for(const c of Object.values(panels)){
    for(const q of plan(c))if(!q.seat){
      assert.ok(!used.has(q.seed)&&q.seed>=1797950000&&q.seed<1797980000)
      used.add(q.seed)
    }
  }
  const c=panels.slow
  for(const job of plan(c).filter(q=>q.condition==='jitter').slice(0,2)){
    const task={...job,mode:job.condition}
    const g=game(Ternion.pilot,c.bench[job.enemy],task,(act,side)=>createTernion({fixed:8},side,act))
    assert.deepEqual(match(c,job,'Ternion').slice(0,2),g.slice(0,2))
  }
  assert.throws(()=>createAgent({...Ternion,ternion:{fixed:7}},4200))
  assert.throws(()=>createAgent({...Ternion,pilot:Ternion},4200))
})
