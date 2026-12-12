// Copies the live training state into a compact tracked checkpoint, because
// runs/ is ignored by git. Safe to run while training: the state file is
// replaced atomically. node season4/backup.js
import { writeFileSync } from 'node:fs'
import { here, load } from './league.js'

const state = load('runs/s4/rl/state.json')
const round = theta => Array.from(theta, v => Number(v.toPrecision(7)))
// Every fifth snapshot is enough to rebuild a spread of past opponents.
const pool = state.pool.filter(p => p.iteration % 50 === 0).map(p => ({ iteration: p.iteration, theta: round(p.theta) }))
writeFileSync(here('models/commander-training.json'), JSON.stringify({ iteration: state.iteration, games: state.games,
  ticks: state.ticks, seconds: state.seconds, rating: state.rating, theta: round(state.theta), pool }))
console.log('checkpoint at iteration', state.iteration, '· snapshots kept', pool.length)
