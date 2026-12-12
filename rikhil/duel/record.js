// Regenerate three held-out matches with a spectator trace and verify the outcomes.
import { readFileSync, writeFileSync } from 'node:fs'
import { createEpisode, createDuel } from '../sim/episode.js'
import { createPenta } from './progression.js'
import { createPlayer } from './player.js'
import { scenario } from './match.js'
import assert from 'node:assert/strict'
const data = JSON.parse(readFileSync('dashboard/data.json'))
const model = JSON.parse(readFileSync('models/penta.json'))
for (const [id,seed,stride] of [[1,63000,6],[2,62004,1],[3,62005,1]]) {
  const farm = id === 1
  const sim = farm ? createEpisode({seed,side:7000,shapes:100,players:2}) : createDuel(scenario(seed,seed%2))
  const bots = farm ? [createPenta(model),createPenta()] : [createPlayer(model.combat),createPlayer()]
  const expected = farm ? data.progression[0] : data.matrix.find(r=>r.a===14&&r.b===0).games.find(g=>g.seed===seed&&g.seat===0)
  const frames = []
  let obs = sim.observe()
  for(let t=1;t<=expected.ticks;t++) {
    obs=sim.step(bots.map((b,i)=>b(obs[i])))
    if(t%stride && t!==expected.ticks) continue
    frames.push({t,...sim.telemetry()})
  }
  const end = sim.audit()
  assert.equal(end[0].health>0,farm?expected.players[0].alive:expected.kill===1)
  assert.equal(end[1].health>0,farm?expected.players[1].alive:expected.kill===-1)
  if(farm) assert.deepEqual(end.map(p=>p.score),expected.players.map(p=>p.score))
  else assert.equal((end[0].health-end[1].health)/138,expected.margin)
  writeFileSync('runs/episode'+id+'.json',JSON.stringify({id,seed,stride,frames}))
  console.log(id, frames.length, end.map(p=>p.health))
}
