import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rng } from '../sim/engine.js'
import { layout, init, forward, workspace, accumulate } from '../season4/net.js'

test('PPO gradient matches finite differences for one and two action groups', () => {
  for (const [L, samples] of [[layout(6, 5, 4), [[1, -1.3, .8, .4], [2, -1.5, -.6, -1], [0, -3, 1.2, 0], [3, -.2, 1, .2]]],
    [layout(6, 5, 7, [4, 3]), [[1 + 4 * 2, -2.3, .8, .4], [2, -2.9, -.6, -1], [3 + 4, -5, 1.2, 0], [0 + 4 * 2, -.4, 1, .2]]]]) {
    const random = rng(7), theta = Float64Array.from(init(L, random))
    for (let i = 0; i < L.size; i++) theta[i] += .3 * (random() - .5)
    const x = Float64Array.from({ length: 6 }, () => 2 * random() - 1), w = workspace(L)
    const c = { clip: .2, entropy: .02, value: .5 }
    for (const [act, oldLogp, adv, ret] of samples) {
      const loss = t => {
        const v = forward(L, t, x, 0, w)
        let logp = 0, entropy = 0, from = 0, code = act
        for (const size of L.groups) {
          logp += Math.log(w.pi[from + code % size])
          code = Math.floor(code / size)
          for (let a = from; a < from + size; a++) entropy -= w.pi[a] * Math.log(w.pi[a])
          from += size
        }
        const ratio = Math.exp(logp - oldLogp), clipped = Math.max(.8, Math.min(1.2, ratio))
        return -Math.min(ratio * adv, clipped * adv) - c.entropy * entropy + c.value * .5 * (v - ret) ** 2
      }
      const grad = new Float64Array(L.size)
      accumulate(L, theta, grad, x, 0, act, oldLogp, adv, ret, c, w)
      for (let i = 0; i < L.size; i += 3) {
        const up = Float64Array.from(theta), down = Float64Array.from(theta)
        up[i] += 1e-5; down[i] -= 1e-5
        assert.ok(Math.abs((loss(up) - loss(down)) / 2e-5 - grad[i]) < 1e-6, 'parameter ' + i)
      }
    }
  }
})

import { readFileSync } from 'node:fs'
import { createEpisode } from '../sim/episode.js'
import { createSentry, levelFromRadius, strength } from '../season4/sentry.js'
import { createCommander, features, inputs, skills } from '../season4/commander.js'
import { play, selfplay, zoom } from '../season4/jobs.js'

const load = name => JSON.parse(readFileSync(new URL('../' + name + '.json', import.meta.url)))
const relay = load('dashboard/relay'), sentry = { ...relay, sentry: {} }
const net = () => ({ ...sentry, commander: { hidden: 8, every: 10, theta: [...init(layout(inputs, 8, skills.length), rng(3))] } })
const small = { side: 7000, shapes: 100 }

test('per-seat start levels are legal, optional and leave saved profiles unchanged', () => {
  assert.equal('startLevels' in createEpisode({ shapes: 0 }).profile, false)
  const sim = createEpisode({ seed: 5, players: 2, shapes: 0, side: 3000, startLevels: [20, 12] })
  const [a, b] = sim.observe()
  assert.deepEqual([a.level, b.level, a.points, b.points, a.tank, b.tank], [20, 12, 19, 11, 0, 0])
  assert.throws(() => createEpisode({ players: 2, startLevels: [20] }))
  assert.throws(() => createEpisode({ players: 2, startLevels: [20, 46] }))
})

test('rival level is recovered from its rounded on-screen radius', () => {
  for (let mine = 1; mine <= 45; mine += 4) for (let theirs = 1; theirs <= 45; theirs++) {
    const radius = Math.round(50 * 1.01 ** (theirs - 1) * zoom(mine))
    assert.ok(Math.abs(levelFromRadius(radius, zoom(mine)) - theirs) <= 2.2, mine + ' sees ' + theirs)
  }
  for (let level = 2; level <= 28; level++) assert.ok(strength[level] > strength[level - 1])
  assert.ok(strength[10] - strength[5] > .8 && strength[45] - strength[28] < .35)
})

test('Sentry and Commander ignore null, dead and repeated frames', () => {
  for (const make of [() => createSentry(sentry, 7000), () => createCommander(net(), 7000)]) {
    const agent = make()
    assert.deepEqual(agent(null), {})
    assert.deepEqual(agent({ alive: false }), {})
    const sim = createEpisode({ seed: 9, players: 2, ...small, viewTicks: 2, jitterTicks: 2 })
    assert.deepEqual(agent(sim.observe()[0]), {})
    let frames, last
    for (let i = 0; i < 40; i++) {
      frames = sim.step([agent(sim.observe()[0]), {}])
      if (frames[0]) last = agent(frames[0])
    }
    assert.equal(agent(frames[0]), last)
    assert.ok([-1, 0, 1].includes(last.dx) && Number.isFinite(last.aimX))
  }
})

test('controllers are pure functions of their own delivered frames', () => {
  for (const weights of [sentry, net()]) {
    const sim = createEpisode({ seed: 91001, players: 2, ...small, inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
    const agents = [weights.commander ? createCommander(weights, 7000) : createSentry(weights, 7000), createSentry(sentry, 7000)]
    const seen = [], sent = []
    let frames = sim.observe()
    for (let t = 0; t < 400; t++) {
      const actions = agents.map((agent, i) => agent(frames[i]))
      seen.push(structuredClone(frames[0])); sent.push(actions[0])
      frames = sim.step(actions)
    }
    for (const frame of seen) if (frame) assert.deepEqual(Object.keys(frame).sort(),
      ['alive', 'entities', 'gridX', 'gridY', 'healthFraction', 'level', 'points', 'score', 'stats', 'tank', 'tick'])
    const replay = weights.commander ? createCommander(weights, 7000) : createSentry(sentry, 7000)
    seen.forEach((frame, t) => assert.deepEqual(replay(frame), sent[t]))
  }
})

test('pooled games with both audits replay exactly and follow the seats', () => {
  const job = { kind: 'play', options: { seed: 91003, ...small, inputTicks: 1, viewTicks: 1, jitterTicks: 1 }, policies: [sentry, relay], limit: 900, stride: 50 }
  const first = play(job)
  play({ ...job, options: { ...job.options, seed: 91004 }, limit: 200 })
  assert.deepEqual(play(job), first)
  const swapped = play({ ...job, policies: [relay, sentry] })
  assert.notDeepEqual(swapped.players, first.players)
  for (const game of [first, swapped]) game.farming.forEach((f, i) => {
    assert.ok(Math.abs(f.polygonXP + f.crasherXP + f.otherXP - game.trace.at(-1)[5 + 6 * i]) <= 1)
    assert.ok(game.damage[i].enemy >= 0 && game.damage[i].shape >= 0)
  })
  const duel = play({ kind: 'play', options: { seed: 91201, side: 3000, shapes: 0, startLevels: [24, 12] }, policies: [relay, relay], limit: 1500 })
  assert.deepEqual(duel.players.map(p => p.alive), [true, false])
  assert.equal(duel.damage[1].cause, 'enemy')
  assert.ok(duel.damage[1].enemy > 60 && duel.damage[1].shape === 0)
})

test('Commander summaries are bounded and training games record aligned trajectories', () => {
  const job = { kind: 'selfplay', options: { seed: 1000001, ...small }, limit: 600,
    seats: [{ weights: net(), learn: true, sample: 11 }, { weights: net(), sample: 12 }] }
  const game = selfplay(job)
  assert.deepEqual(selfplay(job), game)
  const [learner, frozen] = game.learners
  assert.equal(frozen, null)
  assert.equal(learner.obs.length, learner.act.length * inputs)
  assert.equal(learner.rew.length, learner.act.length)
  assert.equal(learner.logp.length, learner.act.length)
  assert.ok(learner.obs.every(v => v >= -1 && v <= 2) && learner.act.every(a => a < skills.length))
  assert.ok(learner.logp.every(v => v <= 0) && new Set(learner.act).size > 1)
  const out = new Float32Array(inputs)
  features({ f: { level: 1, tick: 0, tank: 0, entities: [] }, z: .55, x: 0, y: 0, side: 7000, hp: 1, ed: Infinity,
    rival: null, fresh: false, edge: 0, threats: [], hurt: 0, rate: 0, dry: false }, 0, out)
  assert.ok(out.every(Number.isFinite))
})

test('Series 04 evaluation used disjoint seeds, both seats and frozen players', () => {
  const stages = ['selection', 'final', 'verify'].map(s => load('dashboard/series4-' + s))
  const ranges = [[92001, 92999], [93001, 93999], [94001, 94999]]
  stages.forEach(({ records, summary }, i) => {
    for (const r of records) assert.ok(r.seed >= ranges[i][0] && r.seed <= ranges[i][1])
    const pairs = new Map()
    for (const r of records) {
      const key = [r.panel, r.player, r.opponent, r.seed].join()
      pairs.set(key, [...(pairs.get(key) ?? []), r.seat])
    }
    for (const seats of pairs.values()) assert.deepEqual(seats, [0, 1])
    for (const s of summary) assert.equal(s.win + s.loss + s.draw, s.games)
  })
  const [selection, final] = stages, chosen = load('models/challenger4')
  assert.equal(selection.ranking[0].player === 'Sentry' ? 'Sentry' : 'Commander', chosen.name)
  assert.equal(final.challenger, chosen.name)
  assert.deepEqual(chosen.roster.Commander, load('models/commander'))
  assert.deepEqual(load('dashboard/commander-model'), load('models/commander'))
  assert.deepEqual(chosen.roster.Sentry, load('models/sentry'))
  assert.equal(final.promote, final.paired.every(p => p.result.low > 0))
  for (const e of load('dashboard/bank').entries) {
    assert.ok(e.seed >= 91001 && e.seed <= 91030 && e.digest.length === 64)
    assert.deepEqual({ result: e.arms.Relay.result, ticks: e.arms.Relay.ticks }, { result: e.original.result, ticks: e.original.ticks })
  }
})

test('a published verification game replays exactly on the patched engine', () => {
  const saved = load('dashboard/series4-verify').records.find(r => r.panel === 'head-to-head' && r.seed === 94010 && r.seat === 0)
  const game = play({ kind: 'play', options: { seed: 94010, ...small }, policies: [load('models/commander'), relay], limit: 4500 })
  assert.equal(game.ticks, saved.ticks)
  assert.deepEqual(game.players.map(p => p.level), saved.level)
  assert.deepEqual(game.farming.map(f => f.polygonXP), saved.xp)
})
