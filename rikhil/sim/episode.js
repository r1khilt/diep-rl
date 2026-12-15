import { engine, engineFactory, rng } from './engine.js'
import { watchFarm } from './farm-audit.js'
import { watchDamage } from './damage-audit.js'

function integer(value, low, high, name) {
  if (!Number.isInteger(value) || value < low || value > high)
    throw RangeError(`${name} must be an integer in [${low}, ${high}]`)
  return value
}

// Ordered transport. If jitter bunches packets together, hand them all to
// Client.onMessage in order and let the server do its normal coalescing.
function channel(delay, jitter, random) {
  const queue = []
  return (tick, value, deliver) => {
    const offset = Math.floor(random() * (2 * jitter + 1)) - jitter
    const due = Math.max(queue.at(-1)?.due ?? tick, tick + delay + offset)
    queue.push({ due, value })
    while (queue[0]?.due <= tick) deliver(queue.shift().value)
  }
}

const defaults = {
  seed: 1, players: 1, side: 22300, shapes: 1000, startLevel: 1,
  inputTicks: 0, viewTicks: 0, jitterTicks: 0,
  movementScale: 1, reloadScale: 1, projectileSpeedScale: 1, damageScale: 1
}

function settings(options) {
  for (const key of Object.keys(options)) {
    if (!Object.hasOwn(defaults, key) && key !== 'startLevels' && key !== 'seatTiming') throw Error('Unknown option: ' + key)
  }
  const p = { ...defaults, ...options }
  // Optional per-seat start levels for controlled duels. Absent by default so
  // that saved profiles and checkpoint digests keep their original shape.
  if (p.startLevels !== undefined) {
    if (!Array.isArray(p.startLevels) || p.startLevels.length !== p.players) throw RangeError('startLevels')
    p.startLevels.forEach(level => integer(level, 1, 45, 'startLevels'))
    p.startLevels = Object.freeze([...p.startLevels])
  }
  integer(p.seed, 0, 0xffffffff, 'seed')
  integer(p.players, 1, 32, 'players')
  integer(p.startLevel, 1, 45, 'startLevel')
  integer(p.side, 2500, 30000, 'side')
  integer(p.shapes, 0, 2000, 'shapes')
  for (const key of ['inputTicks', 'viewTicks', 'jitterTicks']) integer(p[key], 0, 50, key)
  // Optional per-seat queues. Copy and freeze overrides so a caller cannot
  // change a running game's link. Legacy profiles retain their exact keys.
  if (p.seatTiming !== undefined) {
    const keys = ['inputTicks', 'viewTicks', 'jitterTicks']
    if (!Array.isArray(p.seatTiming) || p.seatTiming.length !== p.players) throw RangeError('seatTiming')
    p.seatTiming = Object.freeze(Array.from(p.seatTiming, row => {
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          Object.keys(row).some(key => !keys.includes(key))) throw TypeError('seatTiming')
      return Object.freeze(Object.fromEntries(keys.map(key =>
        [key, integer(Object.hasOwn(row, key) ? row[key] : p[key], 0, 50, key)])))
    }))
  }
  for (const key of Object.keys(p).filter(k => k.endsWith('Scale'))) {
    if (!Number.isFinite(p[key]) || p[key] < 0.5 || p[key] > 2) throw RangeError(key)
  }
  return Object.freeze(p)
}

function configure(e, p) {
  const arena = e.game.arena
  arena.updateBounds(p.side, p.side)
  Object.defineProperty(arena.shapes, 'wantedShapes', { value: p.shapes })
  for (const tank of e.tanks) {
    if (!tank) continue
    tank.speed *= p.movementScale
    for (const barrel of tank.barrels) {
      barrel.reload *= p.reloadScale
      barrel.bullet.speed *= p.projectileSpeedScale
      barrel.bullet.damage *= p.damageScale
    }
  }
  arena.onGameStarted() // Skip the lobby countdown.
}

function connect(e, p, id) {
  const client = new e.Client({ send() {} }, e.game)
  client.accessLevel = e.AccessLevel.PublicAccess
  client.acceptClient()
  e.game.clientsAwaitingSpawn.set(client, 'player' + id)
  const seed = p.seed ^ Math.imul(id + 1, 0x9e3779b9)
  const link = p.seatTiming?.[id] ?? p
  return {
    client, frame: null,
    up: channel(link.inputTicks, link.jitterTicks, rng(seed)),
    down: channel(link.viewTicks, link.jitterTicks, rng(~seed))
  }
}

export function packets(e, action, frame) {
  for (const key of Object.keys(action)) {
    if (!['dx', 'dy', 'aimX', 'aimY', 'fire', 'alternate', 'stat', 'tank'].includes(key))
      throw Error('Unknown action: ' + key)
  }
  const { dx = 0, dy = 0, aimX = 0, aimY = 0, fire = false, alternate = false, stat, tank } = action
  integer(dx, -1, 1, 'dx')
  integer(dy, -1, 1, 'dy')
  if (![aimX, aimY].every(v => Number.isFinite(v) && Math.abs(v) <= 1)) throw RangeError('aim')
  if (typeof fire !== 'boolean' || typeof alternate !== 'boolean') throw TypeError('buttons')
  const f = e.InputFlags
  const flags = (dx < 0 ? f.left : dx > 0 ? f.right : 0) |
    (dy < 0 ? f.up : dy > 0 ? f.down : 0) |
    (fire ? f.leftclick : 0) | (alternate ? f.rightclick : 0)
  // Aim relative to the last delivered camera, never the current hidden one.
  const messages = []
  if (stat !== undefined) integer(stat, 0, e.StatCount - 1, 'stat')
  if (tank !== undefined) integer(tank, 0, e.tanks.length - 1, 'tank')
  if (!frame) return messages
  const { x, y, zoom } = frame.camera
  const write = (h) => new e.Writer().u8(h)
  const headers = e.ServerBound
  // Writer shares a backing buffer between packets.
  messages.push(Uint8Array.from(write(headers.Input).vu(flags)
    .vf(x + aimX * 960 / zoom).vf(y + aimY * 540 / zoom).write()))
  if (stat !== undefined) {
    messages.push(Uint8Array.from(write(headers.StatUpgrade).vi(stat ^ (e.magicNum % e.StatCount)).write()))
  }
  if (tank !== undefined) {
    messages.push(Uint8Array.from(write(headers.TankUpgrade).vi(tank ^ (e.magicNum % e.TankCount)).write()))
  }
  return messages
}

export function capture(client, tick, { Color, StyleFlags }) {
  const camera = client.camera
  const c = camera.cameraData.values
  const self = c.player
  const zoom = c.FOV
  const entities = []
  // Camera.view also includes a prefetch margin and minimap objects.
  for (const obj of camera.view) {
    if (!obj.hash || !obj.positionData || obj.isChild || obj.styleData.values.opacity <= 0) continue
    if (!(obj.styleData.values.flags & StyleFlags.isVisible)) continue
    const pos = obj.positionData.values
    const x = (pos.x - c.cameraX) * zoom
    const y = (pos.y - c.cameraY) * zoom
    const size = obj.physicsData.values.size * zoom
    if (Math.hypot(Math.max(0, Math.abs(x) - 960), Math.max(0, Math.abs(y) - 540)) > size) continue
    // Match the observer-specific team color in Native/UpcreateCompiler.
    let color = obj.styleData.values.color
    if (color === Color.Tank && obj.relationsData.values.team !== self?.relationsData.values.team)
      color = Color.EnemyTank
    entities.push({ x: Math.round(x), y: Math.round(y), radius: Math.round(size),
      sides: obj.physicsData.values.sides, color, self: obj === self })
  }
  // Avoid leaking server entity insertion order.
  entities.sort((a, b) => a.x - b.x || a.y - b.y || a.radius - b.radius || a.color - b.color)
  return {
    camera: { x: c.cameraX, y: c.cameraY, zoom },
    observation: {
      tick, alive: !!self?.hash && self.healthData.values.health > 0,
      healthFraction: self?.hash ? Math.round(100 * self.healthData.values.health / self.healthData.values.maxHealth) / 100 : 0,
      level: c.level, score: c.score, tank: c.tank, points: c.statsAvailable,
      stats: Array.from(c.statLevels.values), entities
    }
  }
}

export function createEpisode(options = {}) {
  return start(options, engine, false)
}

// Fixed mirror duel, level 45 Penta Shot, 33 legal points in server stat order.
export const duelStats = Object.freeze([7, 7, 7, 7, 5, 0, 0, 0])
export function createDuel(options = {}, layout = 'center') {
  return start({ side: 2500, ...options, players: 2, shapes: 0, startLevel:45 }, engine, true, false, layout)
}

// `builds` optionally replaces Penta Shot for a seat: { tank, stats } in server stat order.
export function duelWorker() {
  const allocate = engineFactory()
  return (options, layout = 'center', builds) => start({ side: 2500, shapes: 0, ...options, players: 2, startLevel:45 }, allocate, true, true, layout, builds)
}

export function progressionWorker() {
  const allocate = engineFactory()
  return options => start(options, allocate, false, true)
}

function start(options, allocate, duel, fast = false, layout = 'center', builds = []) {
  const profile = settings(options)
  const e = allocate(profile.seed)
  configure(e, profile)
  if (duel) {
    e.game.enableAchievements = false
    const r = rng(profile.seed ^ 0xdeadbeef)
    const angle = r() * 2 * Math.PI, distance = 320 + 520 * r()
    let sign = 1
    e.game.arena.findPlayerSpawnLocation = () => {
      const d = distance * sign
      sign *= -1
      return { x: Math.cos(angle) * d, y: Math.sin(angle) * d }
    }
    if (layout === 'arena') {
      // Same placement rule as a fresh human round in arena/server.js.
      const x = (r() - .5) * profile.side * .6, y = (r() - .5) * profile.side * .6
      const spots = Array.from({length:24}, (_,i) => [x + 1100*Math.cos(i*Math.PI/12), y + 1100*Math.sin(i*Math.PI/12)])
        .filter(([u,v]) => Math.max(Math.abs(u), Math.abs(v)) < profile.side/2 - 250)
      const [u,v] = spots[Math.floor(r()*spots.length)] ?? [-x,-y]
      let first = true
      e.game.arena.findPlayerSpawnLocation = () => {
        const position = first ? {x,y} : {x:u, y:v}
        first = false
        return position
      }
    } else if (layout === 'spread' || layout === 'arrival') {
      // The spawn rule of Danny's duel training: the first tank anywhere at
      // least 300 from the walls, the second 600–2200 away from it.
      const limit = profile.side / 2 - 300, clamp = v => Math.max(-limit, Math.min(limit, v))
      const x = clamp((r() - .5) * profile.side), y = clamp((r() - .5) * profile.side)
      let second = [clamp(-x), clamp(-y)]
      for (let i = 0; i < 20; i++) {
        const d = 600 + 1600 * r(), a = r() * 2 * Math.PI, u = clamp(x + Math.cos(a) * d), v = clamp(y + Math.sin(a) * d)
        if (Math.hypot(u - x, v - y) >= 480) { second = [u, v]; break }
      }
      let first = true
      e.game.arena.findPlayerSpawnLocation = () => {
        const position = first ? { x, y } : { x: second[0], y: second[1] }
        first = false
        return position
      }
    } else if (layout !== 'center') throw RangeError('Unknown duel layout')
  }
  const peers = Array.from({ length: profile.players }, (_, i) => connect(e, profile, i))
  e.advance() // Spawn through the arena's waiting list.
  for (const [i, { client: { camera } }] of peers.entries()) {
    const level = profile.startLevels?.[i] ?? profile.startLevel
    if (level <= 1) continue
    camera.setLevel(level)
    // Curriculum starts still have to spend every stat and upgrade legally.
    if (!duel) continue
    const build = builds[i] ?? { tank: 14, stats: duelStats }
    camera.cameraData.values.player.setTank(build.tank)
    build.stats.forEach((value, i) => camera.setStat(i, value))
    camera.cameraData.statsAvailable = 0
    // Optional stress case for a camera still marked for replacement on
    // the first automatic volley. Match the sibling's headless spawn flag.
    if (layout === 'arrival') camera.entityState |= 4
  }
  e.advance() // Populate the first camera view.
  let tick = 0
  function publish() {
    for (const peer of peers) {
      const frame = capture(peer.client, tick, e)
      {
        // Rounded grid offset relative to the arena center, in screen pixels.
        frame.observation.gridX = Math.round(frame.camera.x * frame.camera.zoom)
        frame.observation.gridY = Math.round(frame.camera.y * frame.camera.zoom)
      }
      peer.down(tick, frame, f => { peer.frame = f })
    }
  }
  publish()
  const observe = () => peers.map(peer => fast ? peer.frame?.observation ?? null : structuredClone(peer.frame?.observation ?? null))
  return {
    profile, tickMs: e.mspt, observe,
    step(actions) {
      if (!Array.isArray(actions) || actions.length !== peers.length) throw RangeError('One action per player')
      // A null action sends nothing: that controller wrote its inputs itself.
      const inputs = peers.map((peer, i) => actions[i] === null ? [] : packets(e, actions[i], peer.frame))
      for (const [i, peer] of peers.entries()) {
        const client = peer.client
        if (tick % 250 === 0) client.onMessage(Uint8Array.of(e.ServerBound.Ping).buffer, true)
        peer.up(tick, inputs[i], batch => {
          for (const bytes of batch) client.onMessage(bytes.buffer, true)
        })
      }
      e.advance()
      tick++
      publish()
      return observe()
    },
    // Server access for Danny's Booster, whose observation is built from the
    // server entities on its own screen, as on his live server.
    server: () => ({ e, clients: peers.map(peer => peer.client) }),
    // Privileged diagnostics for offline comparisons only. Never pass to a policy.
    watchFarm() {
      if (tick !== 0 || peers.length !== 2) throw Error('Start the farm audit at tick zero of a 1v1')
      return watchFarm(e, peers.map(p => p.client.camera.cameraData.values), () => tick + 1)
    },
    watchDamage() {
      if (tick !== 0 || peers.length !== 2) throw Error('Start the damage audit at tick zero of a 1v1')
      return watchDamage(e, peers.map(p => p.client.camera.cameraData.values), () => tick + 1)
    },
    telemetry() {
      const bodies = peers.map(p => p.client.camera.cameraData.values.player)
      const players = bodies.map((o,i) => {
        const c = peers[i].client.camera.cameraData.values
        return [o.positionData.values.x, o.positionData.values.y, o.positionData.values.angle,
          o.healthData.values.health / o.healthData.values.maxHealth, c.level, c.score, c.tank]
      })
      const objects = []
      for (const obj of e.game.entities.inner) {
        if (!obj?.positionData || obj.isChild || bodies.includes(obj) || obj.deletionAnimation) continue
        const { x,y } = obj.positionData.values
        const owner = bodies.indexOf(obj.relationsData.values.owner)
        objects.push([Math.round(x), Math.round(y), owner < 0 ? obj.styleData.values.color : owner, Math.round(obj.physicsData.values.size)])
      }
      return {players,objects}
    },
    audit() {
      return peers.map(({ client, frame }) => {
        const c = client.camera.cameraData.values
        const body = c.player
        return {
          tick, x: body?.positionData.values.x ?? null, y: body?.positionData.values.y ?? null,
          health: body?.healthData.values.health ?? 0, score: c.score, level: c.level,
          flags: client.inputs.flags, radius: body?.physicsData.values.size ?? null,
          deliveredX: frame?.camera.x ?? null, deliveredY: frame?.camera.y ?? null
        }
      })
    }
  }
}

// Synthetic training distribution, not a fit to a production server.
// Vary space per player while keeping expected shape density roughly fixed.
export function stressProfile(seed, players = 1) {
  integer(seed, 0, 0xffffffff, 'seed')
  integer(players, 1, 32, 'players')
  const random = rng(seed ^ 0x243f6a88)
  const scale = () => (95 + Math.floor(random() * 11)) / 100
  const side = Math.round(Math.sqrt(players) * (3500 + random() * 1500))
  return settings({
    seed, players, side, shapes: Math.round(1000 * (side / defaults.side) ** 2),
    inputTicks: Math.floor(random() * 4), viewTicks: Math.floor(random() * 4),
    jitterTicks: Math.floor(random() * 2),
    movementScale: scale(), reloadScale: scale(), projectileSpeedScale: scale(), damageScale: scale()
  })
}
