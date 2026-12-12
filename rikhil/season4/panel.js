// Shared bookkeeping for Series 04 panels. A record always describes a game
// from the named player's side, whichever seat it sat in.
import { rng } from '../sim/engine.js'

// Evaluation worlds. Lag and physics variation are separate conditions.
export function conditions(seed, map, condition) {
  const options = map === 'full' ? { seed, side: 22300, shapes: 1000 } : { seed, side: 7000, shapes: 100 }
  if (condition === 'lag') Object.assign(options, { inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
  if (condition === 'physics') {
    const random = rng(seed ^ 0x1234)
    for (const key of ['movementScale', 'reloadScale', 'projectileSpeedScale', 'damageScale']) options[key] = .95 + .1 * random()
  }
  return { options, limit: map === 'full' ? 24000 : 4500 }
}

export function record(game, seat, limit) {
  const flip = xs => seat ? [xs[1], xs[0]] : [xs[0], xs[1]]
  const players = flip(game.players), farming = flip(game.farming), damage = flip(game.damage)
  const result = Number(players[0].alive) - Number(players[1].alive)
  return {
    ticks: game.ticks, result, timeout: game.ticks >= limit && result === 0,
    level: players.map(p => p.level), xp: farming.map(f => f.polygonXP),
    first1000: farming.map(f => f.first1000), first5000: farming.map(f => f.first5000),
    shared: farming.map(f => f.shared), polygons: farming.map(f => f.polygons),
    reached: players.map(p => p.levels), penta: players.map(p => p.milestones[14] ?? null),
    hurt: damage.map(d => Math.round(d.enemy)), cause: damage.map(d => d.cause)
  }
}

export function tally(records) {
  const n = records.length, count = fn => records.reduce((s, r) => s + (fn(r) ? 1 : 0), 0)
  const mean = fn => n ? records.reduce((s, r) => s + fn(r), 0) / n : 0
  const ahead = (a, b) => (a ?? Infinity) < (b ?? Infinity)
  return {
    games: n, win: count(r => r.result > 0), loss: count(r => r.result < 0), draw: count(r => r.result === 0),
    timeout: count(r => r.timeout), first1000: count(r => ahead(r.first1000[0], r.first1000[1])),
    first5000: count(r => ahead(r.first5000[0], r.first5000[1])), moreXP: count(r => r.xp[0] > r.xp[1]),
    xp: mean(r => r.xp[0]), margin: mean(r => r.xp[0] - r.xp[1]),
    shared: mean(r => r.shared[0] + r.shared[1]), penta: count(r => r.penta[0] !== null),
    level45: count(r => r.reached[0][45] !== undefined), level30: count(r => r.reached[0][30] !== undefined),
    level15: count(r => r.reached[0][15] !== undefined), ticks: mean(r => r.ticks)
  }
}

// Seeds are the unit of analysis. Two seats on one seed are not independent,
// so each seed contributes one number: its mean over seats and opponents.
export function bySeed(records, value = r => r.result) {
  const groups = new Map()
  for (const r of records) (groups.get(r.seed) ?? groups.set(r.seed, []).get(r.seed)).push(value(r))
  return new Map([...groups].map(([seed, xs]) => [seed, xs.reduce((a, b) => a + b, 0) / xs.length]))
}

// Mean with a percentile bootstrap interval over seeds. Deterministic.
export function interval(values, resamples = 10000, level = .95) {
  const n = values.length, mean = values.reduce((a, b) => a + b, 0) / n
  const random = rng(20261212), draws = new Float64Array(resamples)
  for (let b = 0; b < resamples; b++) {
    let sum = 0
    for (let i = 0; i < n; i++) sum += values[Math.floor(random() * n)]
    draws[b] = sum / n
  }
  draws.sort()
  return { mean, low: draws[Math.floor((1 - level) / 2 * resamples)], high: draws[Math.ceil((1 + level) / 2 * resamples) - 1], seeds: n }
}

// Paired difference between two players that faced the same opponents on the
// same seeds. Positive favours the first player.
export function paired(a, b, value) {
  const left = bySeed(a, value), right = bySeed(b, value)
  const seeds = [...left.keys()].filter(seed => right.has(seed))
  return interval(seeds.map(seed => left.get(seed) - right.get(seed)))
}
