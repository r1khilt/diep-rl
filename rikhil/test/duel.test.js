import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createDuel, duelStats, duelWorker } from '../sim/episode.js'
import { match } from '../duel/match.js'
import { upgrade } from '../duel/progression.js'
const { combat } = JSON.parse(readFileSync('models/penta.json'))

test('fresh and reused training engines reproduce a saved head-to-head game', () => {
  const worker = duelWorker()
  match(worker, {}, combat, 42, true, 20)
  const result = match(worker, combat, {}, 62004, false, 900)
  assert.deepEqual(result, match(createDuel, combat, {}, 62004, false, 900))
  assert.equal(result.ticks, 482)
  assert.equal(result.kill, 1)
})

test('upgrade path spends all 33 points on the same build as duel starts', () => {
  const f = { points:33, stats:Array(8).fill(0), tank:0, level:14 }
  assert.equal(upgrade(f).tank,undefined)
  for(const [level,tank] of [[15,1],[30,3],[45,14]]) {
    f.level = level
    f.tank = upgrade(f).tank
    assert.equal(f.tank,tank)
  }
  while (f.points) {
    f.stats[upgrade(f).stat]++
    f.points--
  }
  assert.deepEqual(f.stats,duelStats)
  for (const player of createDuel().observe()) {
    assert.deepEqual(player.stats,f.stats)
    assert.equal(player.tank,14)
    assert.equal(player.level,45)
    assert.equal(player.points,0)
  }
})

test('AI targeting is reset between pooled matches with crashers', async () => {
  const { progressionWorker } = await import('../sim/episode.js')
  const { rollout } = await import('../duel/rollout.js')
  const policy = JSON.parse(readFileSync('models/penta.json'))
  const make = progressionWorker()
  const run = () => rollout(make, {seed:65002}, [policy], 1150)
  const first = run()
  assert.deepEqual(run(), first)
})
