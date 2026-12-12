// Copies the live Series 05 training states into compact tracked checkpoints,
// because runs/ is ignored by git. Safe to run during training.
// node season5/backup.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
if (existsSync(here('runs/s5/evolve.json'))) {
  const state = load('runs/s5/evolve.json')
  writeFileSync(here('models/vanguard-training.json'), JSON.stringify(state))
  writeFileSync(here('models/vanguard-mean.json'), JSON.stringify(load('runs/s5/vanguard-mean.json')))
  console.log('evolution checkpoint at generation', state.generation)
}
if (existsSync(here('runs/s5/captain.json'))) {
  const { iteration, games, ticks, seconds, clone, theta } = load('runs/s5/captain.json')
  writeFileSync(here('models/captain-training.json'), JSON.stringify({ iteration, games, ticks, seconds, clone, hidden: 64, every: 15, theta: theta.map(v => Number(v.toPrecision(7))) }))
  console.log('Captain checkpoint at iteration', iteration)
}
if (existsSync(here('runs/s5/captain2.json'))) {
  const { iteration, games, ticks, seconds, clone, theta } = load('runs/s5/captain2.json')
  writeFileSync(here('models/captain2-training.json'), JSON.stringify({ iteration, games, ticks, seconds, clone, hidden: 64, every: 15, theta: theta.map(v => Number(v.toPrecision(7))) }))
  console.log('Captain2 checkpoint at iteration', iteration)
}
if (existsSync(here('runs/s5/gunner.json'))) {
  const { iteration, games, ticks, seconds, clone, theta } = load('runs/s5/gunner.json')
  writeFileSync(here('models/gunner-training.json'), JSON.stringify({ iteration, games, ticks, seconds, clone, theta: theta.map(v => Number(v.toPrecision(7))) }))
  console.log('Gunner checkpoint at iteration', iteration)
}
