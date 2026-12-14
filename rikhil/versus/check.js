// Port check: Danny's Booster against his own scripted Penta Shot in this
// engine, under the settings of his `python -m diep_rl.evaluate --deterministic
// --opponent "Penta Shot"`: his duel arena with shapes, stock physics, 2 ticks of
// latency for both, full-skill bot, 90 seconds. Compare the record with his.
//   node versus/check.js [games=200] [first seed=17900000]
import { duelWorker } from '../sim/episode.js'
import { options } from '../season6/duel.js'
import { loadNet, createBooster, boosterBuild, PENTA } from './booster.js'

const [games = 200, first = 17900000] = process.argv.slice(2).map(Number)
const LIMIT = 90 * 25, DELAY = 2, SKIP = 2
// His scripted Penta Shot build, 0/2/3/7/7/7/7/0, in server stat order.
const bullet = { tank: PENTA, stats: [0, 7, 7, 7, 7, 3, 2, 0] }

// His BotBrain decides every frame_skip ticks on the server state and its
// decisions arrive DELAY ticks later, aimed at a fixed world point.
function scripted(e, client) {
  const tank = client.camera.cameraData.values.player
  const me = { tank, camera: client.camera, isAlive: () => tank.healthData.values.health > 0 }
  const brain = e.BotBrain.random(PENTA, 1)
  const queue = []
  let calls = 0, active = null
  return () => {
    const call = calls++
    if (call % SKIP === 0) queue.push([call + DELAY, brain.decide(e.game, e.snapshotWorld(e.game), me, SKIP)])
    while (queue[0]?.[0] <= call) active = queue.shift()[1]
    if (!active) return null
    const inputs = client.inputs
    inputs.flags = active.fire ? e.InputFlags.leftclick : 0
    inputs.mouse.x = active.aimX
    inputs.mouse.y = active.aimY
    inputs.movement.x = active.mx
    inputs.movement.y = active.my
    return null
  }
}

const net = loadNet(), make = duelWorker(), tally = { win: 0, loss: 0, draw: 0 }
const started = performance.now()
let ticks = 0
for (let seed = first; seed < first + games; seed++) {
  const sim = make(options(seed, 'danny'), 'spread', [boosterBuild(net), bullet])
  const { e, clients } = sim.server()
  const agents = [createBooster(net, { e, game: e.game, client: clients[0], limit: LIMIT, delay: DELAY }), scripted(e, clients[1])]
  let hp = sim.audit().map(p => p.health), t = 0
  while (t < LIMIT && hp[0] > 0 && hp[1] > 0) {
    sim.step(agents.map(agent => agent()))
    hp = sim.audit().map(p => p.health)
    t++
  }
  ticks += t
  tally[hp[0] > 0 && hp[1] <= 0 ? 'win' : hp[0] <= 0 && hp[1] > 0 ? 'loss' : 'draw']++
}
const pct = k => (100 * tally[k] / games).toFixed(1) + '%'
console.log(`${games} games: win ${pct('win')}  loss ${pct('loss')}  draw ${pct('draw')}  (${tally.win}–${tally.loss}–${tally.draw})`)
console.log(`${ticks} ticks in ${((performance.now() - started) / 1000).toFixed(1)} s`)
