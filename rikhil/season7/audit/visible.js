// Verify legal account progression separately from fast level-45 fixtures.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {progressionWorker,duelWorker} from '../../sim/episode.js'
import {legal,preset,route} from '../builds.js'
import {options} from '../../season6/duel.js'
import {citadel,escort} from '../citadel/index.js'
import {opponents} from '../league.js'
const start=377000000,progress=progressionWorker()
for(const [i,id] of legal.entries()){
  const sim=progress({startLevel:45,players:1,seed:start+i,side:5000,shapes:0})
  let f=sim.observe()[0]
  assert.equal(f.points,33)
  for(const tank of route(id).slice(1))f=sim.step([{tank}])[0]
  for(const [stat,n] of preset(id).stats.entries())for(let k=0;k<n;k++)f=sim.step([{stat}])[0]
  assert.equal(f.tank,id)
  assert.equal(f.points,0)
  assert.deepEqual(f.stats,preset(id).stats)
}
const make=duelWorker(),input=read('runs/s7/elite-in.json')
const candidates={...input.players,Citadel:citadel(undefined,{swarm:escort}),Student:read('season7/student/local.json')}
const frames=['tick','alive','healthFraction','level','score','tank','points','stats','entities','gridX','gridY'].sort()
const objects=['x','y','sides','radius','color','self'].sort()
let checks=0
for(const [i,[name,p]] of Object.entries(candidates).entries()){
  const rival=i%2?opponents.Overlord:opponents.Spread
  const sim=make(options(start+100+i,'lag'),'center',[p.build,rival.build])
  const act=createAgent(p,3000),shifted=createAgent(p,3000),other=createAgent(rival,3000)
  let [f,g]=sim.observe()
  for(let t=0;t<100;t++){
    if(f&&!f.alive||g&&!g.alive)break
    if(f){
      assert.deepEqual(Object.keys(f).sort(),frames)
      for(const o of f.entities){
        assert.deepEqual(Object.keys(o).sort(),objects)
        assert.ok([o.x,o.y,o.radius].every(Number.isInteger))
        assert.ok(Math.hypot(Math.max(0,Math.abs(o.x)-960),Math.max(0,Math.abs(o.y)-540))<=o.radius+1.21)
      }
    }
    const a=act(f)
    assert.deepEqual(a,shifted(f&&{...f,tick:f.tick+1733}),name+' changed after shifting the tick origin')
    assert.deepEqual(a,act(f),name+' changed on a repeated frame')
    assert.ok(!('tank' in a||'stat' in a))
    ;[f,g]=sim.step([a,other(g)])
    checks++
  }
}
console.log(legal.length,'legal progression paths and',checks,'frames across',Object.keys(candidates))
