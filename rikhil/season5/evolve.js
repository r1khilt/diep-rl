// League evolution for Vanguard. A cross-entropy search over every decision
// parameter, scored by real games against fixed players and against its own
// earlier champions (a hall of fame), so it cannot win by exploiting one rival.
// All candidates in a generation play the same seeds, seats and conditions.
// Training seeds start at 2,000,000. Resumable.
// node season5/evolve.js [generations=150] [--fresh]   ·   touch runs/s5/STOP to finish early
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { withPool } from '../season4/pool.js'
import { rng } from '../sim/engine.js'
import { conditions, record } from '../season4/panel.js'

const here = name => new URL('../' + name, import.meta.url)
const load = name => JSON.parse(readFileSync(here(name)))
const generations = Number(process.argv[2] ?? 150), fresh = process.argv.includes('--fresh')
const c = { population: 40, elite: 10, seeds: 2, blend: .7, spread: .3, floor: .08, fame: 12, famed: 4, monitor: 10 }
const relay = load('dashboard/relay.json')
const twin = { ...relay.combat, ...relay.compact.combat }
const tuned = (scout, combat) => ({ ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, ...scout }, combat: { ...relay.compact.combat, ...combat } } })
const fixed = {
  Relay: relay, Legacy: load('dashboard/penta.json'), Opening: load('dashboard/candidate.json'),
  Sentry: load('models/sentry.json'), Commander: load('models/commander.json'),
  Rusher: tuned({ engage: 2000 }, { range: 200, pressure: 2 })
}
// [path, low, high, first step size, start]. Unlisted starts come from Vanguard's defaults.
const space = [
  ['vanguard.press', -.6, 1.5, .25, .25], ['vanguard.hold', -1, 1, .25, 0], ['vanguard.latePress', -1, 1, .25, 0],
  ['vanguard.late', 18, 45, 5, 30], ['vanguard.pressLow', 0, 2, .3, 0], ['vanguard.lowLevel', 4, 20, 3, 12],
  ['vanguard.heal', .1, .7, .08, .35], ['vanguard.ready', .4, 1, .08, .8], ['vanguard.pressHealth', .2, .95, .1, .55],
  ['vanguard.pressRange', 220, 750, 70, 448], ['vanguard.rangeEdge', 0, 400, 60, 0], ['vanguard.rushRange', 120, 400, 40, 260],
  ['vanguard.kiteRange', 550, 1300, 100, 900], ['vanguard.guard', 250, 1000, 100, 700],
  ['vanguard.stand', 0, 600, 80, 0], ['vanguard.standEdge', -1, 1, .25, 0],
  ['vanguard.ignore', 0, .3, .03, .08], ['vanguard.memory', 40, 900, 80, 220], ['vanguard.seek', 0, 2.5, .25, .9],
  ['vanguard.dodge', .3, 8, .6, 2.2], ['vanguard.bulletMargin', 0, 50, 5, 16], ['vanguard.fade', .85, 1, .03, 1],
  ['vanguard.tri', .5, 4, .3, 1.55], ['vanguard.crashNear', 1, 12, 1.5, 7], ['vanguard.crashFar', .3, 6, .5, 2], ['vanguard.richGain', -2, 6, .6, 0],
  ...[['roam', .1, 2, .15], ['safety', .2, 3, .2], ['chase', .1, 2, .2], ['earlySpeed', 0, 7, 1], ['avoidCenter', 0, 2, .2],
    ['inward', -.5, 1.5, .2], ['standoff', 20, 300, 25], ['novelty', .2, 3.5, .3], ['rich', .8, 6, .5]]
    .map(([k, lo, hi, s]) => ['farm.' + k, lo, hi, s, relay.compact.scout[k] ?? { novelty: 1.6, rich: 2.5 }[k]]),
  // Classes 2 and 3 were appended later. Saved states are extended on load.
  ...[0, 1, 2, 3].flatMap(t => [['lead', 0, 1.8, .2], ['offset', -6, 12, 2], ['horizon', 3, 42, 3.5], ['orbit', -1.8, 2, .25], ['period', 8, 150, 12],
    ['pressure', .05, 3, .28], ['pursuit', -1, 1, .25], ['shield', 0, 1.2, .16], ['dodge', 0, 6, .55]]
    .map(([k, lo, hi, s]) => ['tiers.' + t + '.' + k, lo, hi, s, twin[k]]))
]
function build(vector) {
  const weights = { ...relay, vanguard: {}, farm: {}, tiers: [{}, {}, {}, {}] }
  space.forEach(([path], i) => {
    const keys = path.split('.'), last = keys.pop()
    keys.reduce((o, k) => o[k], weights)[last] = vector[i]
  })
  return weights
}

mkdirSync(here('runs/s5/'), { recursive: true })
const file = here('runs/s5/evolve.json'), stop = here('runs/s5/STOP')
if (existsSync(stop)) rmSync(stop)
const state = !fresh && existsSync(file) ? load('runs/s5/evolve.json') : !fresh && existsSync(here('models/vanguard-training.json')) ? load('models/vanguard-training.json') :
  { generation: 0, games: 0, ticks: 0, seconds: 0, mean: space.map(s => s[4]), sigma: space.map(s => s[3]), fame: [], history: [] }
for (let i = state.mean.length; i < space.length; i++) { state.mean.push(space[i][4]); state.sigma.push(space[i][3]) }
for (const f of state.fame) for (let i = f.mean.length; i < space.length; i++) f.mean.push(space[i][4])
const random = rng(5150 + state.generation)
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
const save = () => {
  for (const [target, value] of [[file, state], [here('runs/s5/vanguard-mean.json'), build(state.mean)],
    [here('dashboard/vanguard-log.json'), { config: c, space: space.map(([path, lo, hi]) => ({ path, lo, hi })), opponents: Object.keys(fixed),
      generation: state.generation, games: state.games, ticks: state.ticks, seconds: state.seconds, start: space.map(s => s[4]), mean: state.mean, sigma: state.sigma,
      fame: state.fame.map(f => f.generation), history: state.history }]]) {
    writeFileSync(new URL(target.href + '.tmp'), JSON.stringify(value))
    renameSync(new URL(target.href + '.tmp'), target)
  }
}
const kinds = ['standard', 'lag', 'physics']

await withPool(async play => {
  for (let n = 0; n < generations && !existsSync(stop); n++) {
    const started = performance.now(), g = state.generation
    // Candidate 0 is the current mean, so its fitness tracks progress.
    const vectors = [state.mean, ...Array.from({ length: c.population - 1 }, () =>
      space.map(([, lo, hi], i) => Math.max(lo, Math.min(hi, state.mean[i] + state.sigma[i] * normal()))))]
    const league = [...Object.entries(fixed), ...state.fame.slice(-c.famed).map(f => ['fame ' + f.generation, build(f.mean)])]
    const jobs = [], meta = []
    vectors.forEach((vector, v) => league.forEach(([name, opponent], o) => {
      for (let s = 0; s < c.seeds; s++) for (const seat of [0, 1]) {
        const { options, limit } = conditions(2_000_000 + g * 64 + o * c.seeds + s, 'small', kinds[(g + o + s) % 3])
        // Every other generation, half the games start late, so the settings
        // for Triple Shot, Penta Shot and the late gate are actually exercised.
        if (g % 2 && s) options.startLevel = g % 4 === 1 ? 30 : 45
        const mine = build(vector)
        jobs.push({ kind: 'play', options, limit, policies: seat ? [opponent, mine] : [mine, opponent] })
        meta.push({ v, name, seat, limit })
      }
    }))
    const games = await play(jobs)
    const fitness = vectors.map(() => 0), versus = {}
    games.forEach((game, i) => {
      const { v, name, seat, limit } = meta[i], r = record(game, seat, limit)
      fitness[v] += (r.result + .15 * Math.tanh((r.xp[0] - r.xp[1]) / 600)) / (league.length * c.seeds * 2)
      if (v === 0) {
        const t = versus[name] ??= { win: 0, loss: 0, draw: 0 }
        t[r.result > 0 ? 'win' : r.result < 0 ? 'loss' : 'draw']++
      }
    })
    const ranked = vectors.map((_, i) => i).sort((a, b) => fitness[b] - fitness[a]).slice(0, c.elite)
    const raw = ranked.map((_, j) => Math.log(c.elite + .5) - Math.log(j + 1)), total = raw.reduce((a, b) => a + b, 0)
    const old = state.mean
    state.mean = space.map((_, i) => (1 - c.blend) * old[i] + c.blend * ranked.reduce((s, v, j) => s + raw[j] / total * vectors[v][i], 0))
    state.sigma = space.map(([, , , first], i) => Math.max(c.floor * first, Math.sqrt((1 - c.spread) * state.sigma[i] ** 2 +
      c.spread * ranked.reduce((s, v, j) => s + raw[j] / total * (vectors[v][i] - old[i]) ** 2, 0))))
    state.generation++
    state.games += games.length
    const ticks = games.reduce((s, g) => s + g.ticks, 0)
    state.ticks += ticks
    if (state.generation % c.fame === 0) {
      state.fame.push({ generation: state.generation, mean: [...state.mean] })
      writeFileSync(here('runs/s5/fame-' + String(state.generation).padStart(3, '0') + '.json'), JSON.stringify(build(state.mean)))
    }
    const row = { generation: state.generation, games: state.games, mean: fitness[0], best: fitness[ranked[0]],
      average: fitness.reduce((a, b) => a + b, 0) / fitness.length, versus }
    if (state.generation % c.monitor === 0) {
      // The new mean on fixed training seeds. A progress signal, not an evaluation.
      const checks = ['Relay', 'Sentry', 'Commander', 'Rusher'].flatMap(name => Array.from({ length: 16 }, (_, k) => ({ name, seat: k % 2,
        job: { kind: 'play', ...conditions(91601 + (k >> 1), 'small', 'standard'), policies: k % 2 ? [fixed[name], build(state.mean)] : [build(state.mean), fixed[name]] } })))
      const results = await play(checks.map(x => x.job))
      row.monitor = {}
      results.forEach((game, i) => {
        const r = record(game, checks[i].seat, 4500), m = row.monitor[checks[i].name] ??= { win: 0, loss: 0, draw: 0 }
        m[r.result > 0 ? 'win' : r.result < 0 ? 'loss' : 'draw']++
      })
    }
    if (state.generation % 30 === 0) {
      // The full map is too slow to train on. Check it now and then instead.
      const results = await play(Array.from({ length: 8 }, (_, k) => ({ kind: 'play', ...conditions(91651 + (k >> 1), 'full', 'standard'),
        policies: k % 2 ? [fixed.Commander, build(state.mean)] : [build(state.mean), fixed.Commander] })))
      row.full = { win: 0, loss: 0, draw: 0 }
      results.forEach((game, k) => { const r = record(game, k % 2, 24000); row.full[r.result > 0 ? 'win' : r.result < 0 ? 'loss' : 'draw']++ })
    }
    state.seconds += (performance.now() - started) / 1000
    row.seconds = state.seconds
    state.history.push(row)
    save()
    console.log(state.generation, 'mean', row.mean.toFixed(3), 'best', row.best.toFixed(3), 'avg', row.average.toFixed(3),
      Object.entries(versus).map(([k, t]) => k.slice(0, 4) + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' | '),
      row.monitor ? '· monitor ' + Object.entries(row.monitor).map(([k, t]) => k + ' ' + t.win + '-' + t.loss + '-' + t.draw).join(' ') : '',
      row.full ? '· full map vs Commander ' + row.full.win + '-' + row.full.loss + '-' + row.full.draw : '',
      '·', Math.round(ticks / ((performance.now() - started) / 1000)), 'ticks/s')
  }
  console.log('stopped at generation', state.generation, 'games', state.games, 'ticks', state.ticks, 'seconds', Math.round(state.seconds))
})
