import test from 'node:test'
import assert from 'node:assert/strict'
import { createEpisode, stressProfile } from '../sim/episode.js'
import { measure, compare } from '../sim/measure.js'

test('seeded worlds replay identically when interleaved with other worlds', () => {
  const p = { seed: 42, players: 2, inputTicks: 2, viewTicks: 1, jitterTicks: 2 }
  const a = createEpisode(p), b = createEpisode(p)
  const other = createEpisode({ ...p, seed: 43, movementScale: 1.3, damageScale: 1.1 })
  assert.notDeepEqual(a.audit(), other.audit())
  for (let i = 0; i < 100; i++) {
    const actions = [{ fire: true, aimX: 1, dx: i % 3 - 1 }, { dy: -1, aimY: -1, fire: true }]
    const frames = a.step(actions)
    other.step(actions)
    assert.deepEqual(frames, b.step(actions))
    assert.deepEqual(a.audit(), b.audit())
  }
})

test('movement goes through packet queue, prior flags and physics integration', () => {
  const s = createEpisode({ seed: 2, shapes: 0, inputTicks: 2 })
  const x = s.audit()[0].x
  for (let i = 1; i <= 5; i++) {
    s.step([{ dx: 1 }])
    const [point] = s.audit()
    assert.equal(point.flags !== 0, i >= 3)
    assert.equal(point.x > x, i >= 5)
  }
})

test('view delay is causal and observations cannot mutate history', () => {
  const s = createEpisode({ shapes: 0, viewTicks: 2 })
  assert.deepEqual(s.observe(), [null])
  assert.deepEqual(s.step([{ dx: 1 }]), [null])
  const [frame] = s.step([{ dx: 1 }])
  assert.equal(frame.tick, 0)
  assert.equal(s.audit()[0].flags, 0)
  frame.entities.length = 0
  assert.equal(s.observe()[0].entities.length, 1)
  assert.equal(s.step([{ dx: 1 }])[0].tick, 1)
})

test('screen crop excludes prefetched opponents, keeps visible ones', () => {
  const options = { players: 2, shapes: 0, side: 5000 }
  const outside = createEpisode({ ...options, seed: 17 })
  const [a, b] = outside.audit()
  const y = Math.abs(a.y - b.y) * 0.55
  assert.ok(y > 540 + 28 && y < 720)
  for (const frame of outside.observe()) {
    assert.equal(frame.entities.length, 1)
    assert.equal(frame.entities[0].self, true)
    assert.equal('camera' in frame, false)
  }
  const inside = createEpisode({ ...options, seed: 13 })
  for (const frame of inside.observe()) assert.equal(frame.entities.length, 2)
})

test('a regular player cannot spend unavailable points or upgrade early', () => {
  const s = createEpisode({ shapes: 0 })
  const [o] = s.step([{ stat: 0, tank: 1 }])
  assert.equal(o.stats[0], 0)
  assert.equal(o.tank, 0)
  assert.throws(() => s.step([{ aimY: NaN }]))
  assert.throws(() => s.step([{ flags: 32 }]))
  assert.throws(() => createEpisode({ inputTicks: -1 }))
  assert.equal(s.audit()[0].tick, 1)
})

test('idle client survives a minute of simulated time', () => {
  const s = createEpisode({ shapes: 0 })
  for (let i = 0; i < 1510; i++) s.step([{}])
  assert.equal(s.observe()[0].alive, true)
  assert.equal(s.observe()[0].tick, 1510)
})

test('an extra tick each way moves the delivered trajectory by two ticks', () => {
  const base = measure('turn')
  const delayed = measure('turn', { inputTicks: 1, viewTicks: 1 })
  for (let i = 2; i < delayed.samples.length; i++) {
    assert.equal(delayed.samples[i].x, base.samples[i - 2].x)
    assert.equal(delayed.samples[i].y, base.samples[i - 2].y)
  }
  assert.ok(compare(delayed, base).peak > 0.9)
})

test('probe distinguishes parameter changes and rejects incompatible references', () => {
  const base = measure('coast')
  const faster = measure('coast', { movementScale: 1.1 })
  assert.ok(compare(faster, base).rms > 0.5)
  assert.equal(compare(measure('coast'), base).peak, 0)
  assert.throws(() => compare(base, measure('turn')))
  assert.throws(() => compare(base, { ...base, samples: base.samples.toReversed() }))
  assert.ok(measure('recoil').samples.at(-1).x < 0)
})

test('randomized profiles are repeatable, scale with population and run', () => {
  const p = stressProfile(13, 4)
  assert.deepEqual(p, stressProfile(13, 4))
  assert.notDeepEqual(p, stressProfile(14, 4))
  assert.ok(Math.abs(p.side - 2 * stressProfile(13).side) <= 1)
  const s = createEpisode(p)
  for (let i = 0; i < 50; i++) s.step(Array(4).fill({ dx: 1, aimX: 1, fire: true }))
  assert.ok(s.observe().every(frame => frame.tick >= 46))
})

test('observer colors, damage, reload and projectile speed follow the chosen profile', () => {
  function run(options, aimX, aimY) {
    const s = createEpisode({ seed: 48, players: 2, side: 5000, shapes: 0, ...options })
    const [a, b] = s.observe()
    const own = a.entities.find(o => o.self).color
    assert.equal(b.entities.find(o => o.self).color, own)
    assert.notEqual(b.entities.find(o => !o.self).color, own)
    let frames
    for (let i = 0; i < 15; i++)
      frames = s.step([{ fire: i === 0, aimY: 1 }, { fire: true, aimX, aimY }])
    return frames
  }
  const normal = run({}, 1, 0)[1].entities
  const fast = run({ projectileSpeedScale: 1.5 }, 1, 0)[1].entities
  assert.ok(fast.at(-1).x > normal.at(-1).x)
  assert.ok(run({ reloadScale: 0.7 }, 1, 0)[1].entities.length > normal.length)
  const hp = run({}, -0.205, 0.147)[0].healthFraction
  assert.ok(hp < 1)
  assert.ok(run({ damageScale: 2 }, -0.205, 0.147)[0].healthFraction < hp)
})
