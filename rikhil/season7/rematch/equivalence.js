// Shadow controllers see Squall's delivered camera on a limited replay.
// They never affect any action. Stop short of claiming global equivalence.
import assert from 'node:assert/strict'
import {createAgent} from '../../season4/agents.js'
import {read} from '../../season6/common.js'
import {compileAway} from '../away.js'
import {native} from '../phase/native.js'
import {isolated} from '../fairness/round.js'
import {entrants,controls} from './weights.js'

const raw=read('runs/s7/rematch-camera.json')
const play=native(isolated(compileAway()))
const n=3,counts={}
const rows=raw.rows.filter(g=>g.id==='Squall'&&g.seed<raw.recipe.seed+n)
let decisions=0,ticks=0
for(const g of rows){
  const {enemy,side,seed,seat,limit}=g
  const others=['Tidal','SafeStill']
  const shadow=others.map(id=>createAgent(entrants[id],side))
  const c=counts[enemy]??={games:0,decisions:0,Tidal:0,SafeStill:0}
  const r=play({policies:[entrants.Squall,controls[enemy]],seed,seat,limit,inspect(i,f,a){
    if(i!==seat)return
    c.decisions++
    decisions++
    for(const [j,id] of others.entries()){
      const b=shadow[j](f)
      if(['dx','dy','aimX','aimY','fire','alternate'].some(k=>a[k]!==b[k]))c[id]++
    }
  }})
  assert.deepEqual(r.starts,g.positions)
  assert.equal(r.side,side)
  assert.equal(r.ticks,g.ticks)
  assert.equal(r.result,g.result)
  ticks+=r.ticks
  c.games++
}
assert.equal(rows.length,2*n*Object.keys(controls).length)
assert.equal(ticks,decisions*2)
console.log(JSON.stringify({seed:raw.recipe.seed,n,games:rows.length,decisions,ticks,counts}))
