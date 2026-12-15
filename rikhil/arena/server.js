// Play the bots yourself. Runs the pinned DiepCustom server in real time on
// this machine, with one 1v1 arena per bot. The default human build is
// level-45 Penta Shot. Mirror rooms use Spread Shot at the specified speed.
// Pick the opponent from the gamemode
// buttons in the game menu. A round ends at the first knockout; the
// leaderboard shows rounds won. Bots act only on their own camera frames,
// exactly as in the simulator.
// npm run arena            then open http://127.0.0.1:8090
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { readFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { accept } from './socket.js'
import { capture, packets, duelStats } from '../sim/episode.js'
import { createAgent } from '../season4/agents.js'
import { delayedPilot } from '../season7/tern/index.js'
import { cirrus } from '../season7/plover/playable.js'
import { exact, monsoon } from '../season7/monsoon/playable.js'
import { lagoon, slower } from '../season7/strand/playable.js'
import { playable as ternion } from '../season7/ternion/playable.js'
import { playable as quasar } from '../season7/quasar/playable.js'
import { playable as vega } from '../season7/vega/playable.js'
import { playable as aster } from '../season7/aster/playable.js'
import { playable as helios } from '../season7/helios/playable.js'
import { playable as briar } from '../season7/briar/playable.js'
import { playable as zenith } from '../season7/zenith/playable.js'
import { accelerate } from '../season7/zenith/quick.js'
import { playable as cinder } from '../season7/cinder/playable.js'
import { playable as juno } from '../season7/juno/playable.js'
import { playable as corvus } from '../season7/corvus/playable.js'
import { playable as azimuth } from '../season7/meridian/azimuth/playable.js'
import { playable as equinox7 } from '../season7/meridian/equinox7/playable.js'
import { playable as parhelion } from '../season7/parhelion/index.js'
import { playable as vesper } from '../season7/vesper/playable.js'
import { playable as caldera } from '../season7/caldera/playable.js'
import { playable as overtime } from '../season7/overtime/playable.js'
import { preset, types } from '../season7/builds.js'
import { playable as lyra } from '../season7/lyra/playable.js'
import { equip as pulsar, options as approaches } from '../season7/pulsar/index.js'
import { lossMask } from '../season7/transfer/stress.js'
import { playable } from '../season7/kepler/playable.js'
import { deploy } from '../season7/lumen/playable.js'
import { directory, gameRoute, withMenu } from './menu.js'
import { cameraLink } from './link.js'
import { dannyExports, dannyPlugin } from '../versus/headless.js'
import { loadNet, createBooster, boosterBuild } from '../versus/booster.js'

const PORT = Number(process.env.PORT || 8090), SIDE = 3000, PENTA = 14
const here = name => fileURLToPath(new URL('../' + name, import.meta.url))
// Resolve a checkpoint only when the first player opens its room.
const readModel = name => JSON.parse(readFileSync(here(name)))
const load = name => () => readModel(name)

// Compile the upstream server without its HTTP entry point, with real timers.
const src = here('diepcustom/src/'), client = here('diepcustom/client/')
const localRequire = createRequire(src + 'Client.ts')
const { build } = localRequire('esbuild')
const output = await build({
  stdin: {
    resolveDir: src, loader: 'ts',
    contents: `
      export { default as Client } from './Client'
      export { default as Bullet } from './Entity/Tank/Projectile/Bullet'
      export { default as Game } from './Game'
      export { default as Writer } from './Coder/Writer'
      export { default as tanks, TankCount } from './Const/TankDefinitions'
      export { default as Achievements } from './Const/Achievements'
      export { commandDefinitions } from './Const/Commands'
      export { StatCount, InputFlags, ServerBound, Color, StyleFlags, ColorsHexCode } from './Const/Enums'
      export { mspt, magicNum, AccessLevel } from './config'
    ` + dannyExports
  },
  plugins: [dannyPlugin(src), {
    name: 'no-http-entry',
    setup(api) {
      // Client imports only the ban list from the HTTP entry point.
      api.onResolve({ filter: /^\.$/ }, args => { if (args.importer === src + 'Client.ts') return { path: 'arena', namespace: 'shim' } })
      api.onLoad({ filter: /.*/, namespace: 'shim' }, () => ({ contents: 'export const bannedClients = new Set()' }))
    }
  }],
  platform: 'node', bundle: true, packages: 'external', write: false, format: 'cjs', logLevel: 'error'
})
const upstream = { exports: {} }
new Function('module', 'exports', 'require', output.outputFiles[0].text)(upstream, upstream.exports, localRequire)
const e = upstream.exports

const relay = readModel('dashboard/relay.json')
const bots = [
  ['haven2', 'Haven 2', load('models/haven2.json'), 'Series 07 · Spread Shot with adaptive aim and movement from camera history'],
  ['eddyline', 'Eddyline', () => caldera('Eddyline',readModel), 'Series 07 · play Factory against Zenith with a learned opening maneuver. Both players receive every frame.', { player:{ name:types[52].name, build:preset(52) } }],
  ['eddylinejuno', 'Eddyline Juno', () => caldera('EddylineJuno',readModel), 'Series 07 · play Factory against the same opening maneuver on Juno.', { player:{ name:types[52].name, build:preset(52) } }],
  ['caldera', 'Caldera', () => caldera('Caldera',readModel), 'Series 07 · play Factory against a speed-two pilot with multiple camera-based responses. The bot loses 20% of frames.', { player:{ name:types[52].name, build:preset(52) }, inputTicks:4, drop:.2 }],
  ['calderarank', 'Caldera Rank', () => caldera('CalderaRank',readModel), 'Series 07 · play Auto Trapper against a recurrent policy trained on 19,200 games. Both players receive every frame.', { player:{ name:types[44].name, build:preset(44) } }],
  ['calderamirror', 'Caldera Mirror', () => caldera('CalderaRank',readModel), 'Series 07 · play the same speed-two Spread Shot build as Caldera Rank with full-rate controls.', { mirror:true }],
  ['overtimefour', 'Overtime Four', () => overtime('OvertimeFour',readModel), 'Series 07 · your speed-seven build faces Helios Press with four regeneration points. Both get full-rate controls.', { player:{ name:types[42].name, build:azimuth('AzimuthLinear',readModel).build } }],
  ['overtimesix', 'Overtime Six', () => overtime('OvertimeSix',readModel), 'Series 07 · the same speed-seven matchup with six regeneration points on the bot.', { player:{ name:types[42].name, build:azimuth('AzimuthLinear',readModel).build } }],
  ['equinox7', 'Equinox 7', () => equinox7('Equinox7',readModel), 'Series 07 · play Factory against a speed-seven pilot that predicts minion movement. Both sides get full-rate controls.', { player:{ name:types[52].name, build:preset(52) } }],
  ['equinox7mirror', 'Equinox 7 Mirror', () => equinox7('Equinox7',readModel), 'Series 07 · identical speed-seven builds with full-rate controls. The bot leaves its general movement planner off when it recognizes a mirror.', { mirror:true }],
  ['calderamemory', 'Caldera Memory', () => caldera('CalderaMemory',readModel), 'Series 07 · play Auto Trapper against a three-model recurrent ensemble. Both players receive every frame.', { player:{ name:types[44].name, build:preset(44) } }],
  ['parhelion', 'Parhelion', () => parhelion('Parhelion',readModel), 'Series 07 · play the speed-two build against a speed-seven mirror pilot. The bot receives every other frame and two ticks of input delay.', { slow:true, stride:2, inputTicks:2 }],
  ['parhelionmirror', 'Parhelion Mirror', () => parhelion('Parhelion',readModel), 'Series 07 · identical speed-seven builds. Only the bot loses 20% of frames and has four ticks of input delay.', { mirror:true, inputTicks:4, drop:.2 }],
  ['vesper', 'Vesper', () => vesper('Vesper',readModel), 'Series 07 · play Auto Trapper against a learned late-game strategy. The bot receives alternate frames and two ticks of input delay.', { player:{ name:types[44].name, build:preset(44) }, stride:2, inputTicks:2 }],
  ['vespercore', 'Vesper Core', () => vesper('VesperCore',readModel), 'Series 07 · play Auto Trapper against a late-game policy trained on 5,308 duels. The bot receives alternate frames and two ticks of input delay.', { player:{ name:types[44].name, build:preset(44) }, stride:2, inputTicks:2 }],
  ['vespercamera', 'Vesper Camera', () => vesper('VesperCamera',readModel), 'Series 07 · play Auto Trapper against the timing rule under the same bot handicap as Vesper.', { player:{ name:types[44].name, build:preset(44) }, stride:2, inputTicks:2 }],
  ['azimuthlinear', 'Azimuth Linear', () => azimuth('AzimuthLinear',readModel), 'Series 07 · play the Helios Press speed-two build against the speed-seven mirror specialist. Both get full-rate controls.', { slow:true }],
  ['azimuthmirror', 'Azimuth Mirror', () => azimuth('AzimuthLinear',readModel), 'Series 07 · play Azimuth Linear with identical speed-seven Spread Shot builds and full-rate controls.', { mirror:true }],
  ['azimuth', 'Azimuth', () => azimuth('Azimuth',readModel), 'Series 07 · the speed-seven bot learns to predict your lateral movement. You play the speed-two build.', { slow:true }],
  ['juno', 'Juno', () => juno('Juno',readModel), 'Series 07 · mirror duel with identical speed-two Spread Shot builds and full-rate controls.', { mirror:true }],
  ['corvus', 'Corvus', () => corvus('Corvus',readModel), 'Series 07 · play Penta Shot against Juno’s speed-two Spread Shot with a new response to volleys it sees on camera.'],
  ['junolate', 'Juno Late', () => juno('JunoLate',readModel), 'Series 07 · play Auto Trapper against a pilot that can close the distance after 24 seconds.', { player: { name:types[44].name, build:preset(44) } }],
  ['junolinear', 'Juno Linear', () => juno('JunoLinear',readModel), 'Series 07 · play Gunner Trapper against a linear motion forecast. The bot receives alternate frames.', { player: { name:types[32].name, build:preset(32) }, stride:2, inputTicks:2 }],
  ['junohidden', 'Juno Hidden', () => juno('JunoHidden',readModel), 'Series 07 · play Gunner Trapper against a neural forecast that corrects aim when you leave the camera.', { player: { name:types[32].name, build:preset(32) }, stride:2, inputTicks:2 }],
  ['cinderlearn', 'Cinder Learn', () => cinder('CinderLearn',readModel), 'Series 07 · play Gunner Trapper against a Spread Shot that learns from your visible movement. The bot receives alternate frames.', { player: { name:types[32].name, build:preset(32) }, stride:2, inputTicks:2 }],
  ['cinderfull', 'Cinder Full', () => cinder('CinderFull',readModel), 'Series 07 · try Gunner Trapper against the full-rate version of the adaptive pilot.', { player: { name:types[32].name, build:preset(32) } }],
  ['zenith', 'Zenith', () => accelerate(zenith('Zenith',readModel)), 'Series 07 · both sides use speed two. The bot adjusts movement when it sees a Spread Shot fan.', { mirror:true }],
  ['zenithfive', 'Zenith Five', () => accelerate(zenith('ZenithFive',readModel)), 'Series 07 · both sides use speed five. The bot has a two-tick camera and five ticks of input delay.', { mirror:true, stride:2, inputTicks:5 }],
  ['briartrack', 'Briar Track', () => briar('BriarTrack',readModel), 'Series 07 · try Auto Trapper against a Spread Shot that adjusts its aim when it sees traps.', { player: { name:types[44].name, build:preset(44) } }],
  ['briar', 'Briar', () => briar('Briar',readModel), 'Series 07 · try Tri-Trapper against a Spread Shot that learned to choose among eleven tactics.', { player: { name:types[35].name, build:preset(35) } }],
  ['corona', 'Corona', load('season7/corona/model.json'), 'Series 07 · play a speed-five Spread Shot against a Factory that learns how to move with its escorts.', { fast: true }],
  ['helios', 'Helios', () => helios('Helios',readModel), 'Series 07 · you play speed five against a speed-two bot. Both sides receive every frame.', { mirror: true, fast: true }],
  ['heliospress', 'Helios Press', () => helios('HeliosPress',readModel), 'Series 07 · both sides use speed two. The bot presses forward on a recognized mirror.', { mirror: true }],
  ['heliostree', 'Helios Tree', () => helios('HeliosTree',readModel), 'Series 07 · learns where you are heading. The bot loses 20% of frames and has four ticks of input delay.', { inputTicks: 4, drop: .2 }],
  ['heliosfive', 'Helios Five', () => helios('HeliosFive',readModel), 'Series 07 · two speed-five builds. The bot uses a two-tick camera with five ticks of input delay.', { mirror: true, stride: 2, inputTicks: 5 }],
  ['guardfast', 'Guard vs Five', () => pulsar(lagoon(readModel('models/vortex.json'), readModel('season7/lagoon/local.json'), true), approaches.Guard), 'Series 07 · you use speed five. Guard approaches under cover after recognizing a fast fan.', { mirror: true, fast: true }],
  ['quasar', 'Quasar', () => quasar('Quasar',readModel), 'Series 07 · both use speed two. A recurrent network chooses among eleven tactics.', { mirror: true }],
  ['quasarfast', 'Quasar vs Five', () => quasar('Quasar',readModel), 'Series 07 · you use speed five against Quasar’s learned decisions. Both get every frame.', { mirror: true, fast: true }],
  ['quasarpress', 'Quasar Press', () => quasar('QuasarPress',readModel), 'Series 07 · you use speed five. The bot always chooses the same approach when eligible.', { mirror: true, fast: true }],
  ['pulsarguard', 'Pulsar Guard', () => pulsar(lagoon(readModel('models/vortex.json'), readModel('season7/lagoon/local.json'), true), approaches.Guard), 'Series 07 · both use speed two. A slow fan normally keeps the bot on Strand.', { mirror: true }],
  ['pulsar', 'Pulsar', () => pulsar(lagoon(readModel('models/vortex.json'), readModel('season7/lagoon/local.json'), true), approaches.Nudge), 'Series 07 · both use speed two. The pressure rule requires a fast fan.', { mirror: true }],
  ['vega5', 'Vega 5', () => vega('Vega',readModel), 'Series 07 · two-tick camera and five ticks of delay on the bot', { stride: 2, inputTicks: 5 }],
  ['vegawide8', 'Vega Wide 8', () => vega('VegaWide',readModel), 'Series 07 · durable build with a two-tick camera and eight ticks of bot input delay', { stride: 2, inputTicks: 8 }],
  ['aster8', 'Aster 8', () => aster('AsterMap',readModel), 'Series 07 · learns its own movement and predicts targets near the wall. The bot receives alternate frames and eight ticks of input delay.', { stride: 2, inputTicks: 8 }],
  ['asteraim8', 'Aster Aim 8', () => aster('AsterAim',readModel), 'Series 07 · corrects the target boundary alone. The bot receives alternate frames and eight ticks of input delay.', { stride: 2, inputTicks: 8 }],
  ['aster5', 'Aster 5', () => aster('AsterMapFive',readModel), 'Series 07 · speed five with both corrections. The bot receives alternate frames and five ticks of input delay.', { stride: 2, inputTicks: 5 }],
  ['lyra', 'Lyra', () => lyra('Lyra',readModel), 'Series 07 · learned aim decisions, 20% dropped bot frames and four ticks of bot input delay', { inputTicks: 4, drop: .2 }],
  ['lyrablend', 'Lyra Blend', () => lyra('LyraBlend',readModel), 'Series 07 · fixed aim blend, 20% dropped bot frames and four ticks of bot input delay', { inputTicks: 4, drop: .2 }],
  ['bearing', 'Bearing', () => ternion('Bearing',readModel), 'Series 07 · fixed timing correction against your speed-two Spread Shot. The bot loses 20% of frames.', { mirror: true, slow: true, inputTicks: 4, drop: .2 }],
  ['ternion', 'Ternion Learned', () => ternion('TernionLearned',readModel), 'Series 07 · learned choice against your speed-two Spread Shot. The bot loses 20% of frames.', { mirror: true, slow: true, inputTicks: 4, drop: .2 }],
  ['shield8', 'Shield 8', () => playable('Shield',readModel), 'Series 07 · uncertainty-weighted tracking, two-tick camera and eight ticks of bot input delay', { stride: 2, inputTicks: 8 }],
  ['solis8', 'Solis 8', () => playable('Solis',readModel), 'Series 07 · direct forecast on a two-tick camera with eight ticks of bot input delay', { stride: 2, inputTicks: 8 }],
  ['lumen', 'Lumen', () => deploy('Lumen',readModel), 'Series 07 · combined Spread Shot controller on the normal camera'],
  ['lumen5', 'Lumen 5', () => deploy('Lumen',readModel), 'Series 07 · Lumen with a two-tick camera and five ticks of bot input delay', { stride: 2, inputTicks: 5 }],
  ['kepler5', 'Kepler 5', () => playable('Kepler',readModel), 'Series 07 · learned motion with object attention and memory, two-tick camera and five ticks of bot input delay', { stride: 2, inputTicks: 5 }],
  ['layer5', 'Layer 5', () => playable('Layer',readModel), 'Series 07 · Selene over Lumen for Spread Shot mirrors, two-tick camera and five ticks of bot input delay', { stride: 2, inputTicks: 5 }],
  ['lunar8', 'Lunar 8', () => playable('Lunar',readModel), 'Series 07 · broader release timing, two-tick camera and eight ticks of bot input delay', { stride: 2, inputTicks: 8 }],
  ['lumen8', 'Lumen 8', () => deploy('Lumen',readModel), 'Series 07 · comparison for Lunar 8 on the same delayed camera', { stride: 2, inputTicks: 8 }],
  ['auriga5', 'Auriga 5', () => deploy('Auriga',readModel), 'Series 07 · comparison for Lumen 5 on the same delayed camera', { stride: 2, inputTicks: 5 }],
  ['auriga', 'Auriga', () => deploy('Auriga',readModel), 'Series 07 · Vortex with tracking, timing, Gunner Trapper and mirror responses'],
  ['simple', 'Simple', () => deploy('Simple',readModel), 'Series 07 · linear forecast and position correction with the original two-tick mirror choice'],
  ['strand', 'Strand', () => lagoon(readModel('models/vortex.json'), readModel('season7/lagoon/local.json'), true), 'Series 07 · durable build with Lagoon and Halo tracking'],
  ['vortex', 'Vortex', load('models/vortex.json'), 'Series 07 · Dual 5 with Rocketeer tracking and a neural late-game policy'],
  ['lagoon', 'Lagoon', () => lagoon(readModel('models/vortex.json'), readModel('season7/lagoon/local.json')), 'Series 07 · durable Spread Shot with adaptive tracking on full-rate frames'],
  ['one', 'One', () => slower(readModel('models/vortex.json'), 1), 'Series 07 · Vortex with one projectile speed point, extra health and body damage'],
  ['monsoon', 'Monsoon', () => monsoon(readModel('models/vortex.json'), readModel('season7/monsoon/fit.json')), 'Series 07 · learned motion forecast with a two-tick camera and five ticks of input delay on the bot', { stride: 2, inputTicks: 5 }],
  ['exact', 'Exact', () => exact(readModel('models/vortex.json')), 'Series 07 · timing-only comparison with the same two-tick camera and five ticks of bot input delay', { stride: 2, inputTicks: 5 }],
  ['cirrus', 'Cirrus', () => cirrus(readModel('models/vortex.json')), 'Series 07 · Early timing and Halo tracking with a two-tick camera and one tick of input delay on the bot', { stride: 2, inputTicks: 1 }],
  ['petrel', 'Petrel', () => delayedPilot(readModel('models/vortex.json'), 'Petrel'), 'Series 07 · Vortex with two-tick camera sampling and a one-tick input delay on the bot', { stride: 2, inputTicks: 1 }],
  ['dual5', 'Dual 5', load('models/dual5.json'), 'Series 07 · You both play Spread Shot. Dual 5 reads its camera every other tick.', { mirror: true, stride: 2 }],
  ['arc', 'Arc', load('models/arc.json'), 'Series 07 · Rapid 5 with offscreen tracking against Rocketeer'],
  ['rapid5', 'Rapid 5', load('models/rapid5.json'), 'Series 07 · Experimental Spread Shot with extra durability and recurrent movement'],
  ['windrose', 'Windrose', load('models/windrose.json'), 'Series 07 · Spread Shot with recurrent tactics and five camera-based responses'],
  ['orrery', 'Orrery', load('models/orrery.json'), 'Series 07 · Sextant GRU with pattern checks and two learned responses'],
  ['sextant', 'Sextant', load('models/sextant.json'), 'Series 07 · picks a tactic from visible motion and shot patterns'],
  ['sextantgru', 'Sextant GRU', load('models/sextantgru.json'), 'Series 07 · attention and recurrent memory choose the tactic'],
  ['school', 'School', load('season7/school/local.json'), 'Series 07 · Factory predicting how opponents pursue its formation'],
  ['kitehawk', 'Kitehawk', load('season7/kitehawk/local.json'), 'Series 07 · Factory with a wide flank against Spread Shot'],
  ['osprey', 'Osprey', load('season7/osprey/local.json'), 'Series 07 · Factory with formation control and an opening switch'],
  ['outlier', 'Outlier', load('season7/outlier/local.json'), 'Series 07 · Auto Gunner counter to earlier Spread Shot players'],
  ['equinox', 'Equinox', load('models/equinox.json'), 'Series 07 · camera-based counters to paired shots and traps'],
  ['solstice', 'Solstice', load('models/solstice.json'), 'Series 07 · Polar with a learned forecast for fast opponents'],
  ['facets', 'Facets', load('models/facets.json'), 'Series 07 · experimental long-range forecast on Polar'],
  ['polar', 'Polar', load('models/polar.json'), 'Series 07 · experimental forecasts against Spread Shot, Factory and Streamliner'],
  ['aurora', 'Aurora', load('models/aurora.json'), 'Series 07 · experimental adaptive timing and learned movement forecasts'],
  ['bastion', 'Bastion', load('season7/bastion/local.json'), 'Series 07 · Aurora with a response to Factory minions at half rate'],
  ['garrison', 'Garrison', load('season7/garrison/local.json'), 'Series 07 · Factory specialist for other Factory opponents'],
  ['intercept', 'Intercept', load('season7/intercept/local.json'), 'Series 07 · learned movement forecasts in Spread Shot duels'],
  ['northstar', 'Northstar', load('models/northstar.json'), 'Series 07 · learned movement forecasts and variable-delay tracking'],
  ['pincer', 'Pincer', load('season7/pincer/early.json'), 'Series 07 · Factory with early escape movement'],
  ['tidal', 'Tidal', load('models/tidal.json'), 'Series 07 · Spread Shot with timed mirror and Factory responses'],
  ['flip', 'Flip', load('season7/adapt/flip.json'), 'Series 07 · estimates changes in Spread Shot timing'],
  ['riptide', 'Riptide', load('models/riptide.json'), 'Series 07 · rule-based Spread Shot with predictive steering and delayed tracking'],
  ['jetty', 'Jetty', load('models/jetty.json'), 'Series 07 · rule-based spacing and timing for Spread Shot matchups'],
  ['beacon', 'Beacon', load('models/beacon.json'), 'Series 07 · experimental combined Spread Shot controller'],
  ['forecast', 'Forecast', load('models/forecast.json'), 'Series 07 · Beacon with future fan prediction'],
  ['squall', 'Squall', load('models/squall.json'), 'Series 07 · adapts to fixed delays and dropped frames'],
  ['safe', 'Safe', load('season7/breakwater/safe.json'), 'Series 07 · Breakwater with future fan prediction'],
  ['safestill', 'SafeStill', load('season7/breakwater/safe-still.json'), 'Series 07 · Breakwater using visible shots'],
  ['current', 'Current', load('season7/current/local.json'), 'Series 07 · recurrent movement and aim corrections'],
  ['flank', 'Flank', load('season7/flank/local.json'), 'Series 07 · Streamliner with a wider view'],
  ['direct', 'Direct', load('season7/flank/direct.json'), 'Series 07 · Streamliner with calibrated Factory tracking'],
  ['flow', 'Flow', load('season7/undertow/flow.json'), 'Series 07 · responsive Spread Shot pursuit'],
  ['tempest', 'Tempest', load('models/tempest.json'), 'Series 07 · experimental delayed Skimmer response'],
  ['ribbon', 'Ribbon', load('season7/swell/ribbon.json'), 'Series 07 · handles two-tick camera updates'],
  ['helm', 'Helm', load('season7/ripple/helm.json'), 'Series 07 · projected projectile contacts'],
  ['quay', 'Quay', load('season7/quay/balanced.json'), 'Series 07 · Factory formation and flanking'],
  ['chorus', 'Chorus', load('season7/chorus/local.json'), 'Series 07 · recurrent opening strategy selector'],
  ['kestrel', 'Kestrel', load('models/kestrel.json'), 'Series 07 · Spread Shot with adaptive timing and anti-trap movement'],
  ['summit', 'Summit', load('models/summit.json'), 'Series 07 · delay correction and Skimmer defense'],
  ['duelist', 'Duelist', load('season7/duelist/local.json'), 'Series 07 · learned tactical plan'],
  ['sail', 'Sail', load('season7/typhoon/sail.json'), 'Series 07 · Skimmer with minion response'],
  ['formation', 'Formation', load('season7/formation/local.json'), 'Series 07 · fast Factory build'],
  ['sweep', 'Sweep', load('season7/wild/guard/sweep.json'), 'Series 07 · Spread Shot with Skimmer defense'],
  ['gale', 'Gale', load('season7/wild/gale.json'), 'Series 07 · Skimmer challenger'],
  ['maple', 'Maple', load('models/maple.json'), 'Series 07 · Overlord with paired action learning'],
  ['atlas', 'Atlas', load('models/atlas.json'), 'Series 07 · Overlord trained in a prioritized PPO league'],
  ['pulse', 'Pulse', load('models/pulse.json'), 'Series 07 · Kestrel with recurrent tactical choices'],
  ['snare', 'Snare', load('season7/exploiters/snare.json'), 'Series 07 · Auto Trapper challenger'],
  ['echo', 'Echo', load('models/echo.json'), 'Series 07 · object attention and recurrent PPO'],
  ['vtrace', 'VTrace', load('season7/vtrace/local.json'), 'Series 07 · off-policy Spread Shot'],
  ['cross', 'Cross', load('season7/vtrace/cross.json'), 'Series 07 · fixed timing from VTrace'],
  ['dance', 'Dance', load('models/dance.json'), 'Series 07 · Spread Shot with late pressure'],
  ['bolt', 'Bolt', load('models/bolt.json'), 'Series 07 · Factory-aware Spread Shot'],
  ['citadel', 'Citadel', load('season7/citadel/adaptive.json'), 'Series 07 · Factory escort'],
  ['oracle', 'Oracle', load('models/oracle.json'), 'Series 07 · Overlord with learned course corrections'],
  ['student', 'Student', load('season7/student/local.json'), 'Series 07 · learned Spread Shot specialist selector'],
  ['talon', 'Talon', load('models/talon.json'), 'Series 07 · adaptive PPO Overlord'],
  ['lake', 'Lake', load('models/lake.json'), 'Series 07 · mobile Spread Shot'],
  ['sieve', 'Sieve', load('models/sieve.json'), 'Series 07 · Spread Shot interceptor'],
  ['snow', 'Snow', load('models/snow.json'), 'Series 07 · PPO Overlord'],
  ['pioneer', 'Pioneer', load('models/pioneer.json'), 'Series 07 · PPO Overlord'],
  ['orbit', 'Orbit', load('models/orbit.json'), 'Series 07 · Annihilator'],
  ['prism', 'Prism', load('models/prism.json'), 'Series 07 · Spread Shot'],
  ['danny', 'Danny', { booster: 'models/danny-fix3-2650' }, "Danny's PPO Booster · fix3 update 2650 · his 6,500 arena with shapes"],
  ['tempo', 'Tempo', load('models/tempo.json'), 'Series 06 · level-45 specialist'],
  ['fusion', 'Fusion', load('models/fusion.json'), 'Series 06 · Inside pressure with Tempo defense'],
  ['inside', 'Inside', load('models/inside.json'), 'Series 06 · wall pressure'],
  ['trap', 'Trap', load('models/trap.json'), 'Series 06 · changing aim'],
  ['pivot', 'Pivot', load('models/pivot.json'), 'Series 06 · learned attacks'],
  ['vanguard', 'Vanguard', load('models/vanguard.json'), 'Series 05 pick · evolved rules'],
  ['captain2', 'Captain2', load('models/captain2.json'), 'Series 05 · learned gate on Vanguard'],
  ['captain', 'Captain', () => readModel('models/challenger5.json').roster.Learned, 'Series 05 · first learned gate'],
  ['commander', 'Commander', load('dashboard/commander-model.json'), 'Series 04 pick'],
  ['sentry', 'Sentry', load('models/sentry.json'), 'Series 04 · hand rules'],
  ['relay', 'Relay', relay, 'Series 02 default'],
  ['legacy', 'Legacy', load('dashboard/penta.json'), 'Series 01 combat expert'],
  ['rusher', 'Rusher', { ...relay, compact: { ...relay.compact, scout: { ...relay.compact.scout, engage: 2000 },
    combat: { ...relay.compact.combat, range: 200, pressure: 2 } } }, 'Relay told to brawl at close range']
]

mkdirSync(here('runs/arena/'), { recursive: true })
const log = here('runs/arena/results.jsonl')
const alive = c => { const p = c?.camera?.cameraData.values.player; return p?.hash && p.healthData.values.health > 0 ? p : null }

// Danny's room uses the middle of his duel training format: a 6,500 arena with
// 90 shapes. His Booster keeps his build and never trained in a 3,000 arena.
function arena(key, label, weights, { mirror = false, slow = false, fast = false, stride = 1, inputTicks = 0, drop = 0, player } = {}) {
  const net = weights.booster ? loadNet(weights.booster) : null
  const side = net ? 6500 : SIDE, inside = v => Math.abs(v) < side / 2 - 250
  const humanBuild = player?.build ?? (fast ? { tank: 42, stats: [0,7,7,7,5,4,3,0] }
    : slow ? { tank: 42, stats: [0,7,7,7,2,6,4,0] } : mirror ? weights.build : { tank: PENTA, stats: duelStats })
  const botBuild = net ? boosterBuild(net) : weights.build ?? humanBuild
  const game = new e.Game('ffa', label)
  game.gamemode = key
  const map = game.arena
  map.updateBounds(side, side)
  Object.defineProperty(map.shapes, 'wantedShapes', { value: net ? 90 : 0 })
  map.onGameStarted() // no lobby countdown
  // Rounds place both tanks themselves. This also works outside a server tick,
  // where the upstream search cannot query the collision grid.
  map.findPlayerSpawnLocation = () => ({ x: (Math.random() - .5) * side * .6, y: (Math.random() - .5) * side * .6 })
  const spawn = map.spawnPlayer.bind(map)
  map.spawnPlayer = (tank, owner) => {
    spawn(tank, owner)
    const camera = owner.camera
    camera.setLevel(45)
    const build = owner === bot ? botBuild : humanBuild
    tank.setTank(build.tank)
    build.stats.forEach((value, i) => camera.setStat(i, value))
    camera.cameraData.statsAvailable = 0
  }
  const record = { win: 0, loss: 0, draw: 0 }
  let human = null, bot = null, agent = null, round = null, restart = null, count = 0

  // Both tanks start a round at full health, about 1,100 units apart.
  function startRound(fresh) {
    const me = alive(human)
    if (fresh) {
      const { x, y } = map.findPlayerSpawnLocation()
      me.positionData.x = x
      me.positionData.y = y
    }
    const spawned = !alive(bot)
    if (spawned) bot.createAndSpawnPlayer(label)
    const it = alive(bot), { x, y } = me.positionData.values
    const spots = Array.from({ length: 24 }, (_, i) => [x + 1100 * Math.cos(Math.PI * i / 12), y + 1100 * Math.sin(Math.PI * i / 12)]).filter(([a, b]) => inside(a) && inside(b))
    const [bx, by] = spots[Math.floor(Math.random() * spots.length)] ?? [-x, -y]
    it.positionData.x = bx
    it.positionData.y = by
    for (const tank of [me, it]) {
      tank.setVelocity(0, 0)
      tank.healthData.health = tank.healthData.values.maxHealth
    }
    // Align the new pilot with a fresh firing cycle, including rematches.
    if (weights.build) {
      for (const obj of game.entities.inner.slice()) {
        if (obj instanceof e.Bullet && obj.hash) obj.destroy(false)
      }
      me.setTank(humanBuild.tank)
      // Spawn already equipped the bot before spending its stats. Repeat
      // that reload order only for survivors to match the first volley.
      if (!spawned) {
        bot.camera.setStat(1, 0)
        it.setTank(botBuild.tank)
        bot.camera.setStat(1, botBuild.stats[1])
      }
      // A freshly created stand-in has no remote view to replace. Leaving
      // its camera flagged for deletion strips the team from its drones.
      bot.camera.entityState &= ~4
    }
    // A camera pilot waits for the next view. Do not carry a previous
    // round's held movement or aim into that tick.
    if (!net) {
      bot.inputs.flags = bot.inputs.cachedFlags = 0
      bot.inputs.mouse.x = bot.inputs.mouse.y = 0
    }
    // A fresh controller every life
    agent = net ? createBooster(net, { e, game, client: bot }) : createAgent(weights, SIDE)
    count++
    const missing = drop ? lossMask(count, 1, { drop, burst: 1 }) : undefined
    round = { start: game.tick, number: count, input: cameraLink(stride, inputTicks, missing) }
    // Danny's Booster sees scores, so his room keeps the real ones and the tally stays in the notices.
    if (!net) me.scoreData.score = record.win
    if (!net) it.scoreData.score = record.loss
    human.notify('Round ' + count + ' · ' + label + ' · ' + e.tanks[humanBuild.tank].name + ' vs ' + e.tanks[botBuild.tank].name, 0x000000, 3000, 'round')
  }

  function endRound(result) {
    Object.assign(record, { [result > 0 ? 'win' : result < 0 ? 'loss' : 'draw']: record[result > 0 ? 'win' : result < 0 ? 'loss' : 'draw'] + 1 })
    const seconds = (game.tick - round.start) / 25, me = alive(human), it = alive(bot)
    const text = (result > 0 ? 'You won' : result < 0 ? label + ' won' : 'Draw') + ' round ' + round.number + ' · You ' + record.win + ' – ' + record.loss + ' ' + label
    human?.notify(text, result > 0 ? 0x00aa55 : result < 0 ? 0xcc3322 : 0x000000, 6000, 'result')
    if (me && !net) me.scoreData.score = record.win
    if (it && !net) it.scoreData.score = record.loss
    console.log(label.padEnd(10), 'round', String(round.number).padStart(3), '·', text.split(' · ')[0].padEnd(16), 'in', seconds.toFixed(1).padStart(5), 's · record',
      record.win + '–' + record.loss + '–' + record.draw)
    appendFileSync(log, JSON.stringify({ at: new Date().toISOString(), bot: key, round: round.number, result: result > 0 ? 'win' : result < 0 ? 'loss' : 'draw',
      seconds, health: [me ? me.healthData.values.health / me.healthData.values.maxHealth : 0, it ? it.healthData.values.health / it.healthData.values.maxHealth : 0] }) + '\n')
    round = null
    restart = me ? game.tick + 50 : null // after a bot knockout, the next round starts in 2 s
  }

  // Runs after every server tick: score the round, then let the bot act on
  // its own camera view, as the simulator does after each step.
  function after() {
    if (!human || !bot) return
    const me = alive(human), it = alive(bot)
    // The death screen promises the upstream respawn level. Here everyone returns at 45.
    if (!me && human.camera) human.camera.cameraData.respawnLevel = 45
    if (round && (!me || !it)) endRound(Number(!!me) - Number(!!it))
    else if (!round && me && (restart === null || game.tick >= restart)) startRound(restart === null)
    if (round && agent && net) agent() // writes the bot's inputs itself
    // startRound runs after the camera update. Its first view is stale.
    else if (round && agent && game.tick > round.start) {
      round.input(game.tick-round.start-1, () => {
        const frame = capture(bot, game.tick, e)
        frame.observation.gridX = Math.round(frame.camera.x * frame.camera.zoom)
        frame.observation.gridY = Math.round(frame.camera.y * frame.camera.zoom)
        return packets(e, agent(frame.observation), frame)
      }, bytes => bot.onMessage(bytes.buffer, true))
    }
    if (game.tick % 250 === 0) bot.onMessage(Uint8Array.of(e.ServerBound.Ping).buffer, true)
  }
  const tickLoop = game.tickLoop.bind(game)
  game.tickLoop = () => {
    tickLoop()
    try { after() } catch (error) { console.error(label, 'bot error:', error) }
  }

  return {
    key, label,
    join(ws) {
      if (human && !human.terminated) human.terminate() // newest tab wins
      human = new e.Client(ws, game)
      if (!bot) {
        // A stand-in socket. Closing it ends this bot client, which stops the game ticking once you leave.
        const socket = { send() {}, getUserData: () => ({ ipAddress: 'bot' }) }
        const self = bot = new e.Client(socket, game)
        socket.close = () => self.onClose(1000)
        bot.accessLevel = e.AccessLevel.PublicAccess
        bot.acceptClient()
      }
      round = restart = null
      return human
    },
    leave(who) {
      if (who !== human) return
      human = null
      round = restart = null
      const old = bot
      bot = null
      old?.terminate() // an empty game stops ticking
      if (record.win + record.loss + record.draw) console.log(label.padEnd(10), 'left · record', record.win + '–' + record.loss + '–' + record.draw)
    }
  }
}
const arenas = new Map(bots.map(([key, label, source, , options]) => {
  let room
  return [key, () => room ??= arena(key, label, typeof source === 'function' ? source() : source, options)]
}))

const files = { '/': ['index.html', 'text/html'], '/loader.js': ['loader.js', 'application/javascript'], '/input.js': ['input.js', 'application/javascript'],
  '/dma.js': ['dma.js', 'application/javascript'], '/config.js': ['config.js', 'application/javascript'] }
const opponents = directory(bots)
const clientPage = withMenu(readFileSync(client+'index.html','utf8'), opponents.length)
const catalog = new Map([['/bots/', ['index.html','text/html']], ['/bots/menu.css',['menu.css','text/css']], ['/bots/choose.js',['choose.js','application/javascript']]])
const api = {
  '/api/opponents': JSON.stringify(opponents),
  '/api/': '', '/api/servers': JSON.stringify(bots.map(([gamemode, name]) => ({ gamemode, name }))), '/api/tanks': JSON.stringify(e.tanks),
  '/api/commands': JSON.stringify(Object.values(e.commandDefinitions)), '/api/colors': JSON.stringify(e.ColorsHexCode), '/api/achievements': JSON.stringify(e.Achievements)
}
const server = createServer((req, res) => {
  const base = req.url.split('?')[0]
  if (base === '/' || base === '/bots' || base === '/play')
    return res.writeHead(302, { Location: base === '/bots' ? '/bots/' : '/play/' }).end()
  if (catalog.has(base)) {
    const [name,type] = catalog.get(base)
    return res.writeHead(200, { 'Content-Type': type+'; charset=utf-8' }).end(readFileSync(here('arena/'+name)))
  }
  const route = gameRoute(base, opponents)
  if (route?.list) return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(route.list))
  if (route?.path === '/') {
    if (req.url !== base) return res.writeHead(302, { Location: base }).end()
    return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(clientPage)
  }
  const path = route?.path ?? base
  if (Object.hasOwn(api,path)) return res.writeHead(200, { 'Content-Type': 'application/json' }).end(api[path])
  const file = Object.hasOwn(files,path) && files[path]
  if (file && existsSync(client + file[0])) return res.writeHead(200, { 'Content-Type': file[1] + '; charset=utf-8' }).end(readFileSync(client + file[0]))
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(readFileSync(client + '404.html'))
})
server.on('upgrade', (req, socket, head) => {
  const openRoom = arenas.get(req.url.split('?')[0].slice(1))
  if (!openRoom) return socket.destroy()
  let room
  try { room = openRoom() } catch (error) {
    console.error('Could not open arena room', error.message)
    return socket.destroy()
  }
  let player = null
  const ws = accept(req, socket, head, {
    message: (buffer, binary) => player?.onMessage(buffer, binary),
    close: code => { if (player) { player.onClose(code); room.leave(player) } }
  }, { ipAddress: socket.remoteAddress, gamemode: room.key })
  if (ws) player = room.join(ws)
})
server.on('error', error => { console.error('Arena listener error:', error); process.exit(1) })
server.listen(PORT, '127.0.0.1', () => {
  console.log('Penta Lab arena · http://127.0.0.1:' + server.address().port)
  console.log('Level 45. Pick Pulsar Guard, Pulsar or Dual 5 to try a Spread Shot mirror.')
  for (const [key, label, , about] of bots) console.log('  ' + label.padEnd(10), about)
  console.log('Results are appended to runs/arena/results.jsonl. Ctrl+C to stop.')
})
