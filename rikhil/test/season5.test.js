import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rng } from '../sim/engine.js'
import { createEpisode } from '../sim/episode.js'
import { createPlayer } from '../duel/player.js'
import { createVanguard } from '../season5/vanguard.js'
import { createGunner, shape, inputs, moves, aims } from '../season5/gunner.js'
import { init, accumulate, workspace } from '../season4/net.js'
import { spar, grad } from '../season4/jobs.js'

const relay = JSON.parse(readFileSync(new URL('../dashboard/relay.json', import.meta.url)))
const always = { press: -9, hold: -9, latePress: -9 }
const vanguard = { ...relay, vanguard: {} }, brawl = { ...relay, vanguard: always }
const L = shape(8), net = seed => ({ ...brawl, gunner: { hidden: 8, theta: [...init(L, rng(seed))], critic: [...init(L, rng(seed + 1))] } })
const lab = { seed: 91205, side: 3000, shapes: 18, startLevels: [20, 20] }

test('a held key moves the tank two ticks later, as the planner assumes', () => {
  const sim = createEpisode({ seed: 2, shapes: 0 }), start = sim.audit()[0].x, thrust = 2.55
  for (let n = 1; n <= 19; n++) {
    sim.step([{ dx: 1 }])
    const m = Math.max(0, n - 2), expected = 10 * thrust * (m - 9 * (1 - .9 ** m))
    assert.ok(Math.abs(sim.audit()[0].x - start - expected) < .01, 'tick ' + n)
  }
})

test('Vanguard measures added delay from its own motion', () => {
  for (const [extra, wanted] of [[{}, 0], [{ inputTicks: 1, viewTicks: 1 }, 2], [{ inputTicks: 2, viewTicks: 2 }, 4]]) {
    const sim = createEpisode({ seed: 91001, side: 7000, shapes: 100, ...extra }), agent = createVanguard(vanguard, 7000)
    let [f] = sim.observe(), right = 0
    for (let t = 0; t < 400; t++) { [f] = sim.step([agent(f)]); if (t >= 150) right += agent.delay() === wanted }
    assert.ok(right >= 240, JSON.stringify(extra) + ' ' + right)
  }
})

test('the combat controller keeps its range unless one is passed', () => {
  const sim = createEpisode({ seed: 13, players: 2, shapes: 0, side: 5000 })
  const a = createPlayer(relay.combat, true), b = createPlayer(relay.combat, true), c = createPlayer(relay.combat, true)
  let frames = sim.observe(), differs = false
  for (let t = 0; t < 60; t++) {
    const same = a(frames[0]), far = c(frames[0], 900)
    assert.deepEqual(b(frames[0], relay.combat.range), same)
    differs ||= far.dx !== same.dx || far.dy !== same.dy
    frames = sim.step([same, {}])
  }
  assert.ok(differs)
})

test('Vanguard and Gunner ignore empty frames and depend only on their own frames', () => {
  for (const make of [() => createVanguard(vanguard, 7000), () => createGunner(net(3), 7000)]) {
    const agent = make()
    assert.deepEqual(agent(null), {})
    assert.deepEqual(agent({ alive: false }), {})
    const sim = createEpisode({ seed: 91002, players: 2, side: 7000, shapes: 100, inputTicks: 1, viewTicks: 1, jitterTicks: 1 })
    const other = createVanguard(brawl, 7000), seen = [], sent = []
    let frames = sim.observe()
    for (let t = 0; t < 500; t++) {
      const actions = [agent(frames[0]), other(frames[1])]
      seen.push(structuredClone(frames[0])); sent.push(actions[0])
      frames = sim.step(actions)
    }
    const replay = make()
    seen.forEach((frame, t) => assert.deepEqual(replay(frame), sent[t]))
    assert.ok(sent.some(a => a.fire) && sent.every(a => a.dx === undefined || [-1, 0, 1].includes(a.dx)))
  }
})

test('lab duels record aligned Gunner trajectories whose rewards add up', () => {
  const job = { kind: 'spar', options: lab, limit: 500, seats: [{ weights: net(5), learn: true, sample: 21 }, { weights: brawl }] }
  const game = spar(job)
  assert.deepEqual(spar(job), game)
  const [learner, scripted] = game.learners
  assert.equal(scripted, null)
  for (const key of ['logp', 'val', 'rew']) assert.equal(learner[key].length, learner.act.length)
  assert.equal(learner.obs.length, learner.act.length * inputs)
  assert.ok(learner.act.every(a => a < moves * aims) && learner.obs.every(v => v >= -1 && v <= 1.01))
  const total = learner.rew.reduce((a, b) => a + b, 0)
  assert.ok(Math.abs(total - (game.dealt[0] - game.dealt[1] + game.result)) < 1e-4)
  const taught = spar({ ...job, seats: [{ weights: brawl, teach: true }, { weights: brawl }] }).learners[0]
  assert.ok(taught.act.length > 50 && taught.act.every(a => a < moves))
})

test('shared-memory gradient shards equal the single-thread gradient', () => {
  const n = 40, random = rng(9), share = typed => { const copy = new typed.constructor(new SharedArrayBuffer(typed.byteLength)); copy.set(typed); return copy }
  const obs = share(Float32Array.from({ length: n * inputs }, () => 2 * random() - 1)), act = share(Uint8Array.from({ length: n }, () => Math.floor(random() * moves * aims)))
  const logp = share(Float32Array.from({ length: n }, () => -4 * random() - 1)), adv = share(Float32Array.from({ length: n }, () => 2 * random() - 1))
  const ret = share(Float32Array.from({ length: n }, () => 2 * random() - 1)), order = share(Uint32Array.from({ length: n }, (_, i) => n - 1 - i))
  const theta = share(init(L, rng(1))), critic = share(init(L, rng(2))), c = { clip: .2, entropy: .001, value: 1 }
  const shared = Object.fromEntries(Object.entries({ theta, critic, obs, act, logp, adv, ret, order }).map(([k, v]) => [k, v.buffer]))
  const parts = [grad({ L, c, shared, from: 0, to: 17 }), grad({ L, c, shared, from: 17, to: n })]
  const actor = new Float64Array(L.size), judge = new Float64Array(L.size), w = workspace(L)
  for (let s = 0; s < n; s++) {
    accumulate(L, theta, actor, obs, s * inputs, act[s], logp[s], adv[s], ret[s], { ...c, value: 0 }, w)
    accumulate(L, critic, judge, obs, s * inputs, act[s], logp[s], adv[s], ret[s], { ...c, actor: 0 }, w)
  }
  for (let i = 0; i < L.size; i++) {
    assert.ok(Math.abs(parts[0].sum[i] + parts[1].sum[i] - actor[i]) < 1e-9)
    assert.ok(Math.abs(parts[0].judged[i] + parts[1].judged[i] - judge[i]) < 1e-9)
  }
  assert.ok(actor.slice(L.wv).every(v => v === 0) && judge.slice(L.wp, L.wv).every(v => v === 0))
})

test('paired rollouts are deterministic and only score the options they tried', async () => {
  const { branch } = await import('../season4/jobs.js')
  const learner = { ...brawl, gunner: { hidden: 8, every: 2, theta: [...init(L, rng(5))] } }
  const job = { kind: 'branch', options: lab, learner, opponent: brawl, seat: 1, limit: 400, points: 3, alts: 4, pick: 9 }
  const out = branch(job)
  assert.deepEqual(branch(job), out)
  assert.ok(out.states.length > 0 && out.simulated > out.ticks)
  for (const s of out.states) {
    const tried = [...s.move, ...s.aim].filter(v => !Number.isNaN(v))
    assert.equal(tried.length, 2 + 4)
    assert.ok(Number.isFinite(s.move[s.chosen[0]]) && s.move[s.chosen[0]] === s.aim[s.chosen[1]])
    assert.equal(s.obs.length, inputs)
  }
})

test('distillation moves the policy toward measured preferences among tried options', async () => {
  const { distill, forward, optimizer } = await import('../season4/net.js')
  const random = rng(4), n = 60, theta = init(L, rng(6)), w = workspace(L)
  const obs = Float32Array.from({ length: n * inputs }, () => 2 * random() - 1), targets = new Float32Array(n * (moves + aims)).fill(NaN)
  // Moves 2 and 5 were tried and 5 measured better. Aim was never tried.
  for (let s = 0; s < n; s++) { targets[s * (moves + aims) + 2] = .1; targets[s * (moves + aims) + 5] = .9 }
  forward(L, theta, obs, 0, w)
  const before = [...w.pi]
  const fit = distill(L, theta, optimizer(L), obs, targets, { epochs: 40, minibatch: 20, rate: 3e-3, maxNorm: 5 }, random)
  forward(L, theta, obs, 0, w)
  assert.ok(w.pi[5] / w.pi[2] > 4 && w.pi[5] / w.pi[2] > before[5] / before[2])
  assert.ok(fit.loss < .5)
  const aimBefore = before.slice(moves), aimAfter = [...w.pi].slice(moves)
  assert.ok(Math.abs(aimAfter.reduce((a, b) => a + b, 0) - 1) < 1e-9 && aimBefore.length === aims)
})

const saved = name => JSON.parse(readFileSync(new URL('../' + name + '.json', import.meta.url)))
test('Series 05 evaluation used new disjoint seeds, both seats and the frozen players', () => {
  const ranges = { selection: [95001, 95999], final: [96001, 96999], verify: [97001, 97999], confirm: [99001, 99999], confirm2: [100001, 100999] }, stages = {}
  for (const [stage, [low, high]] of Object.entries(ranges)) {
    const d = stages[stage] = saved('dashboard/series5-' + stage), pairs = new Map()
    for (const r of d.records) {
      assert.ok(r.seed >= low && r.seed <= high)
      const key = [r.panel, r.player, r.opponent, r.seed].join()
      pairs.set(key, [...(pairs.get(key) ?? []), r.seat])
    }
    for (const seats of pairs.values()) assert.deepEqual(seats, [0, 1])
    for (const s of d.summary) assert.equal(s.win + s.loss + s.draw, s.games)
  }
  const chosen = saved('models/challenger5'), { selection, final, confirm } = stages
  assert.equal(selection.ranking[0].player, chosen.pick)
  assert.deepEqual(chosen.roster.Vanguard, saved('models/vanguard'))
  assert.deepEqual(saved('dashboard/vanguard'), saved('models/vanguard'))
  assert.equal(chosen.roster.Vanguard.captain, undefined)
  assert.deepEqual(chosen.roster.Learned.captain, saved('models/captain'))
  const [small, full] = final.paired, [again, wide] = confirm.paired
  assert.equal(final.promote, small.result.low > 0 && small.direct.mean >= 0 && full.direct.mean >= 0 && full.result.mean > -.1)
  assert.equal(confirm.promote, again.direct.low > 0 && again.result.mean >= 0 && wide.direct.mean >= 0 && wide.result.mean > -.1)
  assert.equal(final.challenger, 'Vanguard')
  assert.equal(confirm.incumbent, 'Vanguard')
  const [near, far] = stages.confirm2.paired
  assert.equal(stages.confirm2.promote, near.direct.low > 0 && near.result.mean >= 0 && far.direct.mean >= 0 && far.result.mean > -.1)
  assert.deepEqual({ ...saved('models/captain2'), captain: undefined }, { ...saved('models/vanguard'), captain: undefined })
})

test('a published Series 05 final game replays exactly', async () => {
  const { play } = await import('../season4/jobs.js')
  const record = saved('dashboard/series5-final').records.find(r => r.panel === 'small direct' && r.seat === 0 && r.condition === 'lag')
  const game = play({ kind: 'play', options: { seed: record.seed, side: 7000, shapes: 100, inputTicks: 1, viewTicks: 1, jitterTicks: 1 },
    policies: [saved('models/vanguard'), saved('models/commander')], limit: 4500 })
  assert.equal(game.ticks, record.ticks)
  assert.deepEqual(game.players.map(p => p.level), record.level)
  assert.deepEqual(game.farming.map(f => f.polygonXP), record.xp)
})
