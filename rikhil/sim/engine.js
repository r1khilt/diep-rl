// Compile the existing simulation only. Every reset gets fresh game statics,
// random state, definitions and timers, without binding the web server.
import { createRequire } from 'node:module'
import { Script } from 'node:vm'
import { fileURLToPath } from 'node:url'

const src = fileURLToPath(new URL('../diepcustom/src/', import.meta.url))
const localRequire = createRequire(src + 'Client.ts')
const { build } = localRequire('esbuild')
const bundle = await build({
  stdin: {
    resolveDir: src,
    loader: 'ts',
    contents: `
      export { default as Client } from './Client'
      export { AI } from './Entity/AI'
      export { default as Shape } from './Entity/Shape/AbstractShape'
      export { default as Crasher } from './Entity/Shape/Crasher'
      export { default as Game } from './Game'
      export { default as Writer } from './Coder/Writer'
      export { default as tanks, TankCount } from './Const/TankDefinitions'
      export { StatCount, InputFlags, ServerBound, Color, StyleFlags } from './Const/Enums'
      export { mspt, magicNum, AccessLevel } from './config'
    `
  },
  plugins: [{
    name: 'offline-client',
    setup(api) {
      // Client imports only the ban set from the HTTP entry point.
      api.onResolve({ filter: /^\.$/ }, args => {
        if (args.importer === src + 'Client.ts') return { path: 'offline', namespace: 'shim' }
      })
      api.onLoad({ filter: /.*/, namespace: 'shim' }, () => ({
        contents: 'export const bannedClients = new Set()'
      }))
    }
  }],
  platform: 'node', bundle: true, packages: 'external', write: false, format: 'cjs',
  banner: { js: 'const Math = globalThis.Math; Math.random = random;' }
})
const script = new Script(bundle.outputFiles[0].text, { filename: 'offline-server.cjs' })

// Mulberry32. Streams for transport and physics are independent.
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let z = Math.imul(seed ^ seed >>> 15, seed | 1)
    z ^= z + Math.imul(z ^ z >>> 7, z | 61)
    return ((z ^ z >>> 14) >>> 0) / 4294967296
  }
}

export function engine(seed) {
  return engineFactory()(seed)
}

// One active match per factory. Training workers reuse compiled classes, but
// allocate a fresh game and random stream for every match.
export function engineFactory() {
  const module = { exports: {} }
  let advance, random
  script.runInNewContext({
    module, require: localRequire, Buffer, TextEncoder, TextDecoder,
    random: () => random(), process: { env: {} },
    setInterval(callback, ms) {
      if (advance || ms !== module.exports.mspt) throw Error('Unexpected server timer')
      advance = callback
      return 1
    },
    setTimeout() { throw Error('Wall-clock event outside supported episode') }
  })
  const api = module.exports
  const pristine = JSON.stringify(api.tanks)
  let started = false
  return seed => {
    random = rng(seed)
    advance = null
    if (started) {
      api.Game.games.length = 0
      api.Game.globalPlayerCount = 0
      api.AI._aiHashCounter = 0 // Otherwise prior matches shift target selection.
      Object.assign(api.tanks, JSON.parse(pristine))
    }
    started = true
    const game = new api.Game('ffa', 'Offline')
    if (!advance) throw Error('Missing server tick')
    return { ...api, game, advance }
  }
}
