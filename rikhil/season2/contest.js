// Replay the published games with score attribution and add new mirror matches.
import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from '../duel/pool.js'

const load = name => JSON.parse(readFileSync('dashboard/' + name + '.json'))
const relay = load('relay'), legacy = load('penta')
const groups = {
  full: load('duels'),
  small: load('response').matches[2],
  mirror: Array.from({length: 8}, (_, i) => ({seed: 86001 + i, seat: 0}))
}
const report = {}
await withPool(async play => {
  for (const [key, records] of Object.entries(groups)) {
    const full = key !== 'small'
    const jobs = records.map(({seed, seat, stress}) => {
      const opponent = key === 'mirror' ? relay : legacy
      const opts = { seed, side: full ? 22300 : 7000, shapes: full ? 1000 : 100 }
      if (stress) Object.assign(opts, {inputTicks: 1, viewTicks: 1, jitterTicks: 1})
      return ['farm', opts, seat ? [opponent, relay] : [relay, opponent], full ? 24000 : 4500, false, 0, true]
    })
    const matches = await play(jobs)
    report[key] = matches.map(({ticks, players, farming}, i) => {
      const {seed, seat, stress} = records[i]
      if (seat) { players.reverse(); farming.reverse() }
      if (key !== 'mirror') {
        assert.equal(ticks, records[i].ticks)
        assert.deepEqual(players, records[i].players)
      }
      if (!stress) farming.forEach((t,j) =>
        assert.ok(Math.abs(t.polygonXP + t.crasherXP + t.otherXP - players[j].score) < .001))
      return {seed, seat, stress, ticks, players, farming}
    })
    console.log(key, report[key].length, 'games')
  }
})
writeFileSync('dashboard/contest.json', JSON.stringify(report))
