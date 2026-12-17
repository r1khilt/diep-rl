// Danny's PPO Booster (danny/booster/diep_rl/model.py, checkpoint fix3 update 2650)
// running in plain JS. Only the actor runs here, with argmax actions as in his
// live play and held-out validation. Weights come from versus/export.py.
import { readFileSync } from 'node:fs'

const PENTA = 14, BOOSTER = 23

export function loadNet(name = 'models/danny-fix3-2650') {
  const at = suffix => new URL('../' + name + suffix, import.meta.url)
  const meta = JSON.parse(readFileSync(at('.json')))
  const bytes = readFileSync(at('.f32'))
  const all = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
  const w = {}
  let offset = 0
  for (const [key, shape] of meta.tensors) {
    const n = shape.reduce((a, b) => a * b, 1)
    w[key] = all.subarray(offset, offset += n)
  }
  if (offset !== all.length || !meta.pool_fix) throw Error('Unexpected weights ' + name)

  const { self, tanks, proj, shapes } = meta.layout, hidden = meta.hidden
  // y = silu(W x + b) for a row of x starting at `from`.
  function dense(key, x, from, n, out, silu = true) {
    const W = w[key + '.weight'], b = w[key + '.bias'], rows = b.length
    for (let o = 0; o < rows; o++) {
      let s = b[o]
      for (let i = 0, r = o * n; i < n; i++) s += W[r + i] * x[from + i]
      out[o] = silu ? s / (1 + Math.exp(-s)) : s
    }
    return out
  }
  function norm(key, x) {
    const g = w[key + '.weight'], b = w[key + '.bias'], n = x.length
    let mean = 0, v = 0
    for (let i = 0; i < n; i++) mean += x[i]
    mean /= n
    for (let i = 0; i < n; i++) v += (x[i] - mean) ** 2
    const scale = 1 / Math.sqrt(v / n + 1e-5)
    for (let i = 0; i < n; i++) x[i] = (x[i] - mean) * scale * g[i] + b[i]
    return x
  }
  const e = w['actor.enc.tanks.net.0.bias'].length, h1 = new Float64Array(hidden), h2 = new Float64Array(hidden)
  const r1 = new Float64Array(e), r2 = new Float64Array(e), width = hidden + 6 * e
  const joined = new Float64Array(width), t1 = new Float64Array(hidden * 2), t2 = new Float64Array(hidden * 2)
  // Masked mean and max over the rows that are present (feature 0). Empty rows
  // contribute nothing to either, so skipping them is exact.
  function pool(key, x, from, [k, f], out) {
    const sum = out.subarray(0, e), max = out.subarray(e, 2 * e)
    sum.fill(0); max.fill(-Infinity)
    let count = 0
    for (let row = 0; row < k; row++) {
      const start = from + row * f
      if (x[start] < .5) continue
      count++
      dense(key + '.net.2', dense(key + '.net.0', x, start, f, r1), 0, e, r2)
      for (let i = 0; i < e; i++) { sum[i] += r2[i]; if (r2[i] > max[i]) max[i] = r2[i] }
    }
    for (let i = 0; i < e; i++) { sum[i] /= Math.max(count, 1); if (!count) max[i] = 0 }
  }
  function logits(x) {
    dense('actor.self_enc.2', dense('actor.self_enc.0', x, 0, self, h1), 0, hidden, h2)
    joined.set(h2, 0)
    let from = self
    pool('actor.enc.tanks', x, from, tanks, joined.subarray(hidden, hidden + 2 * e)); from += tanks[0] * tanks[1]
    pool('actor.enc.proj', x, from, proj, joined.subarray(hidden + 2 * e, hidden + 4 * e)); from += proj[0] * proj[1]
    pool('actor.enc.shapes', x, from, shapes, joined.subarray(hidden + 4 * e, width))
    norm('actor.norm', joined)
    const z = norm('actor.out_norm', dense('actor.trunk.2', dense('actor.trunk.0', joined, 0, width, t1), 0, 2 * hidden, t2))
    const head = (key, n) => dense(key, z, 0, 2 * hidden, new Float64Array(n), false)
    return [head('move', meta.n_move), head('aim', meta.n_aim), head('fire', 2)]
  }
  const argmax = v => v.reduce((best, x, i) => x > v[best] ? i : best, 0)
  return { meta, logits, act: x => logits(x).map(argmax) }
}

// Danny's display-order build "regen/maxhp/body/bspeed/pen/damage/reload/move"
// in server stat order, as his parseBuild maps it.
export const boosterBuild = net => {
  const display = net.meta.build.split('/').map(Number)
  return { tank: BOOSTER, stats: display.map((_, i) => display[7 - i]) }
}

const MOVES = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)])]

// A controller for one life. It reads the server entities on its own 16:9
// screen through Danny's writeObservation, decides every frame_skip ticks and
// writes the client's inputs directly each tick, as his env and live server do:
// move in one of 8 directions, aim at a point 400 units away, hold fire.
// Returns null so the caller sends no input packet for this client.
// `limit` is the match length in ticks; 0 means no clock, as on his live server.
// `delay` holds each decision back that many ticks, like the latency in his env.
export function createBooster(net, { e, game, client, limit = 0, delay = 0 }) {
  const tank = client.camera.cameraData.values.player
  const alive = () => client.camera?.cameraData.values.player === tank && tank.hash !== 0 && !tank.deletionAnimation && tank.healthData.values.health > 0
  const player = { tank, camera: client.camera, isAlive: alive }
  const obs = new Float32Array(e.OBS_DIM), start = game.tick, noise = { posSigma: 0, dropProb: 0 }
  const queue = [] // [first call it applies to, move, aim, fire]
  let calls = 0, move = 0, aim = 0, fire = 0, active = null
  const agent = () => {
    if (!alive()) return null
    const call = calls++
    if (call % net.meta.frame_skip === 0) {
      const angle = aim / net.meta.n_aim * 2 * Math.PI
      // The observation encoder's mask belongs to the imported module.
      // Apply this checkpoint's mask only while encoding its own view.
      e.maskedClassIds.clear()
      for (const id of net.meta.mask_class_ids) e.maskedClassIds.add(id)
      try {
        e.writeObservation(game, e.snapshotWorld(game), player, noise, {
          lastMove: move, lastAimCos: Math.cos(angle), lastAimSin: Math.sin(angle), lastFire: fire,
          timeLeftFrac: limit ? 1 - (game.tick - start) / limit : 1
        }, obs, 0)
      } finally {
        e.maskedClassIds.clear()
      }
      ;[move, aim, fire] = net.act(obs)
      queue.push([call + delay, move, aim, fire])
    }
    while (queue[0]?.[0] <= call) active = queue.shift()
    if (!active) return null // nothing has arrived yet
    const [, m, a, f] = active
    const angle = a / net.meta.n_aim * 2 * Math.PI, { x, y } = tank.positionData.values
    const inputs = client.inputs
    inputs.flags = f ? e.InputFlags.leftclick : 0
    inputs.mouse.x = x + Math.cos(angle) * 400
    inputs.mouse.y = y + Math.sin(angle) * 400
    inputs.movement.x = MOVES[m][0]
    inputs.movement.y = MOVES[m][1]
    return null
  }
  agent.last = () => ({ move, aim, fire, obs })
  return agent
}

export { PENTA, BOOSTER }
