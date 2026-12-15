import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {load} from '../season7/tiller/archive.js'
import {training,unseen} from '../season7/tiller/recipe.js'
import {bench,players,panels} from '../season7/tiller/transfer.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {paired} from '../season7/polar/paired.js'
import {recipe} from '../season7/polar/experiment.js'
import {game} from '../season7/tiller/game.js'

const c=panels.transfer
const data=read('season7/tiller/transfer.json')
test('All four large Tiller fits transfer unchanged onto the deployed Windrose pilot',()=>{
  const prior=new Set(Object.values({...training,...unseen}).map(digest))
  assert.equal(Object.values(bench).length,6)
  for(const w of Object.values(bench))assert.ok(!prior.has(digest(w)))
  const {Windrose,...rest}=players
  assert.deepEqual(Windrose,read('models/windrose.json'))
  for(const [id,{tiller,...base}] of Object.entries(rest)){
    assert.equal(digest(base),digest(Windrose))
    const stage=id.endsWith('First')?'scale':'repeat',method=id.startsWith('PPO')?'ppo':'rloo'
    assert.deepEqual(tiller,load(stage)[method].policy)
    const stat=paired(c,data,id,'Windrose',false)
    assert.equal(stat.whole.starts,1512)
    assert.ok(stat.whole.delta.lo<0&&stat.whole.delta.hi>0)
  }
  const p=recipe('tiller',panels,'transfer',220)
  assert.equal(p.total,15120)
  assert.equal(p.total,data.usage.jobs)
  assert.throws(()=>plan({...c,seed:1615000000}))
})

test('Windrose transfer replays a changed and paired game through both Tiller dispatch paths',()=>{
  check(c,data)
  const jobs=plan(c)
  for(const id of ['PPO','Group']){
    const j=data.records[id].findIndex((r,i)=>r[0]!==data.records.Windrose[i][0])
    assert.ok(j>=0)
    for(const i of [j,j^1]){
      const q=jobs[i],expected=data.records[id][i]
      assert.deepEqual(match(c,q,id),expected)
      const g=game({...c,pilot:players.Windrose},{...q,mode:q.condition},players[id].tiller)
      assert.deepEqual([g.result,g.ticks,+g.timeout,...g.hp],expected)
    }
  }
})
