import { createCorvus } from '../season7/corvus/playable.js'
import { createCorona } from '../season7/corona/index.js'
import { createCinder } from '../season7/cinder/index.js'
import { createQuick } from '../season7/zenith/quick.js'
import { createRollout } from '../season7/rollout/index.js'
import { createCassini } from '../season7/cassini/index.js'
import { create as createEclipse } from '../season7/eclipse/index.js'
import { createAzimuth } from '../season7/meridian/azimuth/playable.js'
import { createEquinox7 } from '../season7/meridian/equinox7/playable.js'
import { create as createVesper } from '../season7/vesper/index.js'
import { createEddylineAgent } from '../season7/eddyline/playable.js'
import { create as createParhelion } from '../season7/parhelion/index.js'
import { createVital } from '../season7/overtime/build.js'
import { createAster } from '../season7/aster/index.js'
import { createHelios } from '../season7/helios/index.js'
import { create as createBriar } from '../season7/briar/index.js'
import { create as createQuasar } from '../season7/quasar/index.js'
import { createPulsar } from '../season7/pulsar/index.js'
import { createLyra } from '../season7/lyra/index.js'
import { createVega } from '../season7/vega/index.js'
import { createTernionAgent } from '../season7/ternion/playable.js'
import { createKepler } from '../season7/kepler/index.js'
import { createSeleneAgent } from '../season7/selene/index.js'
import { createLumen } from '../season7/lumen/index.js'
import { createAuriga } from '../season7/auriga/index.js'
import { createTack } from '../season7/tack/index.js'
import { createDelayed } from '../season7/tern/index.js'
import { createStrand } from '../season7/strand/index.js'
import { createTowline } from '../season7/towline/index.js'
import { createUndertow2 } from '../season7/undertow2/index.js'
import { createArc } from '../season7/spindle/rock/index.js'
import { createOverlook } from '../season7/overlook/index.js'
import { createDownbeat } from '../season7/downbeat/index.js'
import { createYawl } from '../season7/yawl/index.js'
import { createSkiff } from '../season7/skiff/index.js'
import { createKnot } from '../season7/knot/index.js'
import { createAuk } from '../season7/auk/index.js'
import { createVolleyAuk } from '../season7/auk/volley-gate.js'
import { createRelay } from '../season7/relay/index.js'
import { createLuff } from '../season7/luff/index.js'
import { createTandem } from '../season7/tandem/index.js'
import { createSextile } from '../season7/sextile/index.js'
import { createRudder } from '../season7/rudder/index.js'
import { makeTiller } from '../season7/tiller/index.js'
import { createTrim } from '../season7/trim/index.js'
import { createBallast } from '../season7/ballast/index.js'
import { createSchool } from '../season7/school/index.js'
import { createKitehawk } from '../season7/kitehawk/index.js'
import { createOsprey } from '../season7/osprey/index.js'
import { createGust } from '../season7/gust/index.js'
import { createPrismArc } from '../season7/prismarc/index.js'
import { createStarling } from '../season7/starling/index.js'
import { createTrellis } from '../season7/trellis/index.js'
import { createUpdraft } from '../season7/updraft/index.js'
import { createSwitchback } from '../season7/switchback/index.js'
import { createLeeward } from '../season7/leeward/index.js'
import { createBramble } from '../season7/bramble/index.js'
import { createTurnstile } from '../season7/turnstile/index.js'
import { createSextant } from '../season7/sextant/index.js'
import { createCompass } from '../season7/compassaim/index.js'
import { createSurgeTrap } from '../season7/surge/breach.js'
import { createHaloAim } from '../season7/haloaim/index.js'
import { createLodestar } from '../season7/lodestar/index.js'
import { createKeel } from '../season7/keel/index.js'
import { createSonar } from '../season7/sonar/index.js'
import { createHarrier } from '../season7/harrier/index.js'
import { createPosterior } from '../season7/posterior/index.js'
import { createFacets } from '../season7/facets/index.js'
import { createBulwark } from '../season7/bulwark/index.js'
import { createGlint } from '../season7/glint/index.js'
import { createBastion } from '../season7/bastion/index.js'
import { createCascade } from '../season7/cascade/index.js'
import { createGuardedLens } from '../season7/lens/guard.js'
import { createVenture } from '../season7/venture/index.js'
import { createSquint } from '../season7/squint/index.js'
import { createOrbitals } from '../season7/orbitals/index.js'
import { createCorral } from '../season7/corral/index.js'
import { createPincer } from '../season7/pincer/index.js'
import { createResponse } from '../season7/response/index.js'
import { createDrift } from '../season7/drift/index.js'
import { createContact } from '../season7/contact/index.js'
import { createFanSelect } from '../season7/fanselect/index.js'
import { createMeridian } from '../season7/meridian/index.js'
import { createIntercept } from '../season7/intercept/index.js'
import { createAdapt } from '../season7/adapt/index.js'
import { createLookout } from '../season7/lookout/index.js'
import { createCurrent } from '../season7/current/index.js'
import { createFlank } from '../season7/flank/index.js'
import { createRiptide } from '../season7/riptide/index.js'
import { createJetty } from '../season7/jetty/index.js'
import { createBreakwater } from '../season7/breakwater/index.js'
import { createLee } from '../season7/lee/index.js'
import { createUndertow } from '../season7/undertow/index.js'
import { createContrast } from '../season7/contrast/index.js'
import { createParallax } from '../season7/parallax/index.js'
import { createQuay } from '../season7/quay/index.js'
import { createVeto } from '../season7/veto/index.js'
import { createHarbor } from '../season7/harbor/index.js'
import { createSwell } from '../season7/swell/index.js'
import { createChorus } from '../season7/chorus/index.js'
import { createRipple } from '../season7/ripple/index.js'
import { createDuelist } from '../season7/duelist/index.js'
import { createFormation } from '../season7/formation/index.js'
import { createTyphoon } from '../season7/typhoon/index.js'
import { createGuard } from '../season7/wild/guard/index.js'
import { createRecovery } from '../season7/recovery/index.js'
import {createWild} from '../season7/wild/index.js'
import { createRegret } from '../season7/regret/index.js'
import { createSnare } from '../season7/exploiters/snare.js'
import { createNettle } from '../season7/nettle/index.js'
import { createTransfer } from '../season7/transfer/index.js'
import { createPhase } from '../season7/phase/index.js'
import { createCrush } from '../season7/crush/index.js'
import { createSight } from '../season7/sight/index.js'
import { createVTrace } from '../season7/vtrace/index.js'
import { createMemory } from '../season7/memory/index.js'
import { createCitadel } from '../season7/citadel/index.js'
import { createStudent } from '../season7/student/index.js'
import { createOracle } from '../season7/oracle/index.js'
import { createFlock } from '../season7/flock/index.js'
import { createStriker } from '../season7/striker/index.js'
import { createPilot } from '../season7/pilot.js'
import { createTempo } from '../season6/tempo.js'
// One place that turns saved weights into a controller. A controller only ever
// receives its own delivered frame and the public map side.
import { createScout } from '../season2/policy.js'
import { createPenta } from '../duel/progression.js'
import { createSentry } from './sentry.js'
import { createCommander } from './commander.js'
import { createVanguard } from '../season5/vanguard.js'
import { createGunner } from '../season5/gunner.js'
import { createCaptain } from '../season5/captain.js'

// `random` is only passed while training, to sample and record a Commander.
export function createAgent(weights, side, random) {
  if (weights.corvus) return createCorvus(weights, side, createAgent)
  if (weights.vital) return createVital(weights, side, createAgent)
  if (weights.cinder) return createCinder(weights, side, createAgent)
  if (weights.fastZenith) return createQuick(weights, side, createAgent)
  if (weights.rollout) return createRollout(weights, side, createAgent)
  if (weights.cassini) return createCassini(weights, side, createAgent)
  if (weights.eclipse) return createEclipse(weights, side, createAgent)
  if (weights.azimuth) return createAzimuth(weights, side, createAgent)
  if (weights.equinox7) return createEquinox7(weights, side, createAgent)
  if (weights.vesper) return createVesper(weights, side, createAgent)
  if (weights.eddyline) return createEddylineAgent(weights, side, createAgent)
  if (weights.parhelion) return createParhelion(weights, side, createAgent)
  if (weights.corona) return createCorona(weights, side)
  if (weights.briar) return createBriar(weights, side, createAgent)
  if (weights.helios) return createHelios(weights, side, createAgent)
  if (weights.aster) return createAster(weights, side, createAgent)
  if (weights.quasar) return createQuasar(weights, side, createAgent)
  if (weights.pulsar) return createPulsar(weights, side, createAgent)
  if (weights.lyra) return createLyra(weights, side, createAgent)
  if (weights.vega) return createVega(weights, side, createAgent)
  if (weights.ternion) return createTernionAgent(weights, side, createAgent)
  if (weights.kepler) return createKepler(weights, side, createAgent)
  if (weights.selene) return createSeleneAgent(weights, side, createAgent)
  if (weights.lumen) return createLumen(weights, side, createAgent)
  if (weights.auriga) return createAuriga(weights, side, createAgent)
  if (weights.undertow2) return createUndertow2(weights, side, createAgent)
  if (weights.towline) return createTowline(weights, side, createAgent)
  if (weights.petrel) {
    return createDelayed(weights, side, createAgent)
  }
  if (weights.lagoonPolicy) return createStrand(weights, side, createAgent)
  if (weights.arc && weights.pilot) {
    const {build,arc,pilot}=weights
    if (build?.tank!==42||pilot.build?.tank!==42||pilot.arc||
      build.stats.join()!==pilot.build.stats.join()) throw Error('Invalid Arc pilot')
    return createArc(arc,side,createAgent(pilot,side))
  }
  if (weights.overlook) return createOverlook(weights, side, createAgent)
  if (weights.downbeat) return createDownbeat(weights, side, createAgent)
  if (weights.yawl) {
    const {yawl,...pilot}=weights
    const w=yawl.weights?.Auto5?.w
    if (weights.build?.tank!==42||!Array.isArray(w)||w.length!==8||!w.every(Number.isFinite)||
      ![undefined,'Auto5','Streamliner'].includes(yawl.only)||
      (yawl.drive!==undefined&&!Number.isFinite(yawl.drive))) throw Error('Invalid Yawl pilot')
    return createYawl(yawl,side,createAgent(pilot,side))
  }
  if (weights.skiff) {
    if (weights.build?.tank!==42) throw Error('Skiff needs Spread Shot')
    const {skiff,...pilot}=weights
    return createSkiff(skiff,side,createAgent(pilot,side),weights.build.stats)
  }
  if (weights.knot) {
    if (weights.build?.tank!==42) throw Error('Knot needs Spread Shot')
    const {knot,...pilot}=weights
    return createKnot(knot,side,createAgent(pilot,side),weights.build.stats)
  }
  if (weights.auk) {
    const {auk,...pilot}=weights
    const wrap=auk.volley?createVolleyAuk:createAuk
    return wrap(auk,side,createAgent(pilot,side))
  }
  if (weights.relay) {
    const {relay,...pilot}=weights
    return createRelay(relay,side,createAgent(pilot,side),weights.build.stats[4])
  }
  if (weights.luff) {
    const {luff,...pilot}=weights
    return createLuff(luff,side,createAgent(pilot,side),weights.build.stats[4])
  }
  if (weights.tack) {
    const {tack,trim,...pilot}=weights
    if (pilot.build?.tank!==42||pilot.build.stats.join()!=='0,7,7,7,5,4,3,0'||trim?.gate!=='rapid'||
        !tack.detector||!tack.routes||tack.keep) throw Error('Invalid Tack pilot')
    return createTack(tack,side,createAgent(pilot,side),trim)
  }
  if (weights.trim) {
    const {trim,...pilot}=weights
    return createTrim(trim,side,createAgent(pilot,side),weights.build.stats[4])
  }
  if (weights.ballast) return createBallast(weights, side, createAgent)
  if (weights.school) return createSchool(weights, side)
  if (weights.kitehawk) return createKitehawk(weights, side)
  if (weights.osprey) return createOsprey(weights, side)
  // Rollout workers pull options from the outermost policy.
  if (weights.tandem) {
    const {tandem,...pilot}=weights
    return createTandem(tandem,side,createAgent(pilot,side),createAgent)
  }
  if (weights.sextile) {
    const {sextile,...base}=weights
    return createSextile(sextile,side,createAgent(base,side))
  }
  if (weights.rudder) {
    const {rudder,...base}=weights
    return createRudder(rudder,side,createAgent(base,side))
  }
  if (weights.tiller) {
    const {tiller,...base}=weights
    return makeTiller(tiller,side,createAgent(base,side))
  }
  if (weights.gust) {
    const {gust,...base}=weights
    return createGust(gust,side,createAgent(base,side))
  }
  if (weights.prismarc) {
    const {prismarc,...base}=weights
    return createPrismArc(prismarc,side,createAgent(base,side),createAgent)
  }
  if (weights.starling) {
    const {starling,...base}=weights
    return createStarling(starling,side,createAgent(base,side))
  }
  if (weights.trellis) {
    const {trellis,...base}=weights
    return createTrellis(trellis,side,createAgent(base,side))
  }
  if (weights.updraft) {
    const {updraft,...base}=weights
    return createUpdraft(updraft,side,createAgent(base,side))
  }
  if (weights.switchback) {
    const {switchback,...base}=weights
    if (base.turnstile) throw Error('Switchback already includes Turnstile')
    return createSwitchback(switchback,side,createAgent(base,side))
  }
  if (weights.leeward) {
    const {leeward,...base}=weights
    return createLeeward(leeward,side,createAgent(base,side))
  }
  if (weights.bramble) {
    const {bramble,...base}=weights
    return createBramble(bramble,side,createAgent(base,side))
  }
  if (weights.turnstile) {
    const {turnstile,...base}=weights
    return createTurnstile(turnstile,side,createAgent(base,side))
  }
  if (weights.sextant) {
    const {sextant,...base}=weights
    return createSextant(weights,side,createAgent(base,side))
  }
  if (weights.surgeTrap) {
    const {surgeTrap,...base}=weights
    return createSurgeTrap(surgeTrap,side,createAgent(base,side))
  }
  if (weights.haloaim) {
    const {haloaim,...base}=weights
    return createHaloAim(weights,side,createAgent(base,side))
  }
  if (weights.compassAim !== undefined) {
    const {compassAim,glint,...base}=weights
    return createCompass(weights,side,createAgent(base,side))
  }
  if (weights.sonar) {
    const {sonar,glint,...base}=weights
    return createSonar(weights,side,createAgent(base,side))
  }
  if (weights.harrier) {
    const {harrier,...base}=weights
    return createHarrier(weights,side,createAgent(base,side))
  }
  if (weights.facets) {
    const {facets,glint,...base}=weights
    return createFacets(weights,side,createAgent(base,side))
  }
  if (weights.glint) {
    const {glint,...base}=weights
    return createGlint(weights,side,createAgent(base,side))
  }
  if (weights.keel) {
    const {keel,...base}=weights
    return createKeel(weights,side,createAgent(base,side))
  }
  if (weights.bulwark) {
    const {bulwark,bastion,...base}=weights
    return createBulwark(weights,side,createAgent(base,side))
  }
  if (weights.bastion) {
    const {bastion,...base}=weights
    return createBastion(weights,side,createAgent(base,side))
  }
  if (weights.lens) {
    const {lens,...base}=weights
    return createGuardedLens(weights,side,createAgent(base,side))
  }
  if (weights.squint) {
    const {squint,...base}=weights
    return createSquint(weights,side,createAgent(base,side))
  }
  if (weights.drift) {
    const {drift,...base}=weights
    return createDrift(weights,side,createAgent(base,side))
  }
  if (weights.lodestar) {
    const {lodestar,meridian,...base}=weights
    return createLodestar(weights,side,createAgent(base,side))
  }
  if (weights.meridian) {
    const {meridian,...base}=weights
    return createMeridian(weights,side,createAgent(base,side))
  }
  if (weights.response) {
    const {response,...base}=weights
    return createResponse(weights,side,createAgent(base,side))
  }
  if (weights.contact) {
    const {contact,...base}=weights
    return createContact(weights,side,createAgent(base,side))
  }
  if (weights.cascade) {
    const {cascade,...base}=weights
    return createCascade(weights,side,createAgent(base,side))
  }
  if (weights.posterior) {
    const {posterior,orbitals,intercept,...base}=weights
    return createPosterior(weights,side,createAgent(base,side))
  }
  if (weights.orbitals) {
    const {orbitals,...base}=weights
    return createOrbitals(weights,side,createAgent(base,side))
  }
  if (weights.venture) {
    const {venture,...base}=weights
    return createVenture(weights,side,createAgent(base,side))
  }
  if (weights.intercept) {
    const {intercept,...base}=weights
    return createIntercept(weights,side,createAgent(base,side))
  }
  // Generic pilots already use adapt for class-specific styles (e.g. Forge).
  // Only the V-trace family uses it for tracking Spread Shot cadence.
  if (weights.adapt && weights.vtrace && !weights.pilot) {
    const {adapt,...base}=weights
    return createAdapt(weights,side,createAgent(base,side))
  }
  if (weights.lookout) {
    const {lookout,...base}=weights
    return createLookout(weights,side,createAgent(base,side))
  }
  if (weights.riptide) {
    return createRiptide(weights,side,createAgent)
  }
  if (weights.jetty) {
    const {jetty,...base}=weights
    return createJetty(weights,side,createAgent(base,side))
  }
  if (weights.current) {
    const {current,...base}=weights
    return createCurrent(weights,side,createAgent(base,side))
  }
  if (weights.breakwater) {
    const {breakwater,...base}=weights
    return createBreakwater(weights,side,createAgent(base,side))
  }
  if (weights.memory) {
    const {memory,...base}=weights
    return createMemory(weights,side,createAgent(base,side))
  }
  if (weights.undertow) {
    const {undertow,...base}=weights
    return createUndertow(weights,side,createAgent(base,side))
  }
  if (weights.contrast) {
    const {contrast,...base}=weights
    return createContrast(weights,side,createAgent(base,side))
  }
  if (weights.parallax) {
    const {parallax,...base}=weights
    return createParallax(weights,side,createAgent(base,side))
  }
  if (weights.veto) {
    const {veto,...base}=weights
    return createVeto(weights,side,createAgent(base,side))
  }
  if (weights.chorus) {
    const {chorus,...base}=weights
    return createChorus(weights,side,createAgent(base,side))
  }
  if (weights.swell) {
    const {swell,...base}=weights
    return createSwell(weights,side,createAgent(base,side))
  }
  if (weights.ripple) {
    const {ripple,...base}=weights
    return createRipple(weights,side,createAgent(base,side))
  }
  if (weights.duelist) {
    const {duelist,...base}=weights
    return createDuelist(weights,side,createAgent(base,side))
  }
  if (weights.harbor) {
    const {harbor,...base}=weights
    return createHarbor(weights,side,createAgent(base,side))
  }
  if (weights.lee) {
    const {lee,...base}=weights
    return createLee(weights,side,createAgent(base,side))
  }
  if (weights.guard) {
    const {guard,...base}=weights
    return createGuard(weights,side,createAgent(base,side))
  }
  if (weights.recovery) {
    const {recovery,...base}=weights
    return createRecovery(weights,side,createAgent(base,side))
  }
  if (weights.regret) {
    const {regret,...base}=weights
    return createRegret(weights,side,createAgent(base,side))
  }
  if (weights.snare) {
    const {snare,...base}=weights
    return createSnare(weights,side,createAgent(base,side))
  }
  if (weights.nettle) {
    const {nettle,...base}=weights
    return createNettle(weights,side,createAgent(base,side))
  }
  if (weights.transfer) {
    const {transfer,...base}=weights
    return createTransfer(weights,side,createAgent(base,side))
  }
  if (weights.phase) {
    const {phase,...base}=weights
    return createPhase(weights,side,createAgent(base,side))
  }
  if (weights.crush) {
    const {crush,...base}=weights
    return createCrush(weights,side,createAgent(base,side))
  }
  if (weights.fanselect) return createFanSelect(weights,side)
  if (weights.flank) return createFlank(weights,side)
  if (weights.sight) return createSight(weights,side)
  if (weights.pincer) return createPincer(weights,side)
  if (weights.quay) return createQuay(weights,side)
  if (weights.formation) return createFormation(weights,side)
  if (weights.citadel) return createCitadel(weights, side)
  if (weights.vtrace) return createVTrace(weights, side)
  if (weights.student) return createStudent(weights, side)
  if (weights.corral) return createCorral(weights, side)
  if (weights.oracle) return createOracle(weights, side)
  if (weights.flock) return createFlock(weights, side)
  if (weights.striker) return createStriker(weights, side)
  if (weights.typhoon) return createTyphoon(weights,side)
  if (weights.wild) return createWild(weights,side)
  if (weights.pilot) return createPilot(weights, side)
  if (weights.tempo) return createTempo(weights, side)
  if (weights.captain) return createCaptain(weights, side, random)
  if (weights.gunner) return createGunner(weights, side, random)
  if (weights.vanguard) return createVanguard(weights, side)
  if (weights.commander) return createCommander(weights, side, random)
  if (weights.sentry) return createSentry(weights, side)
  return weights.scout ? createScout(weights, side) : createPenta(weights)
}
