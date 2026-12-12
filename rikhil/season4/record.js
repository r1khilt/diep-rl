// Records one game for the film room: positions of both tanks, every shape and
// every bullet, plus the skill each new controller was using. Spectator data
// for rendering only. node season4/record.js <fileA> <fileB> <seed> [condition] [out]
import { readFileSync, writeFileSync } from 'node:fs'
import { createEpisode } from '../sim/episode.js'
import { createAgent } from './agents.js'
import { conditions } from './panel.js'

const [fileA, fileB, seed, condition = 'standard', out = 'runs/s4/episode5.json'] = process.argv.slice(2)
const load = file => JSON.parse(readFileSync(file))
const { options, limit } = conditions(Number(seed), 'small', condition)
const sim = createEpisode({ ...options, players: 2 })
const agents = [load(fileA), load(fileB)].map(weights => createAgent(weights, sim.profile.side))
const frames = []
const snap = tick => {
  const { players, objects } = sim.telemetry()
  frames.push({ tick, players: players.map(p => p.map((v, i) => i === 2 || i === 3 ? Math.round(v * 100) / 100 : Math.round(v))),
    objects, skills: agents.map(a => a.skill?.() ?? a.mode?.() ?? null) })
}
let view = sim.observe(), ticks = 0
snap(0)
while (ticks < limit) {
  view = sim.step(agents.map((agent, i) => agent(view[i])))
  ticks++
  const over = view.some(f => f && !f.alive)
  if (ticks % 4 === 0 || over) snap(ticks)
  if (over) break
}
const alive = view.map(f => !!f?.alive)
writeFileSync(out, JSON.stringify({ seed: Number(seed), condition, side: sim.profile.side, ticks, alive, frames }))
console.log('recorded', frames.length, 'frames', ticks, 'ticks', 'alive', alive.join('/'), 'levels', frames.at(-1).players.map(p => p[4]).join('/'))
