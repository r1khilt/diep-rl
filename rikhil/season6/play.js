import {playable as ternion} from '../season7/ternion/playable.js'
import {playable as quasar,names as quasarIds} from '../season7/quasar/playable.js'
import {playable as aster,names as asterIds} from '../season7/aster/playable.js'
import {playable as helios,names as heliosIds} from '../season7/helios/playable.js'
import {playable as briar,names as briarIds} from '../season7/briar/playable.js'
import {playable as zenith,names as zenithIds} from '../season7/zenith/playable.js'
import {accelerate} from '../season7/zenith/quick.js'
import {playable as cinder,names as cinderIds} from '../season7/cinder/playable.js'
import {playable as juno,names as junoIds} from '../season7/juno/playable.js'
import {playable as corvus,names as corvusIds} from '../season7/corvus/playable.js'
import {playable as rollout,names as rolloutIds} from '../season7/rollout/playable.js'
import {playable as eclipse,names as eclipseIds} from '../season7/eclipse/playable.js'
import {playable as azimuth} from '../season7/meridian/azimuth/playable.js'
import {playable as equinox7,names as equinox7Ids} from '../season7/meridian/equinox7/playable.js'
import {playable as parhelion,names as parhelionIds} from '../season7/parhelion/index.js'
import {playable as vesper,names as vesperIds} from '../season7/vesper/playable.js'
import {playable as overtime,names as overtimeIds} from '../season7/overtime/playable.js'
import {playable as caldera,names as calderaIds} from '../season7/caldera/playable.js'
import {soloFeeds} from '../season7/orion/feeds.js'
import {playable as vega,names as vegaIds} from '../season7/vega/playable.js'
import {playable as lyra,names as lyraIds} from '../season7/lyra/playable.js'
import {options as approaches,equip as equipPulsar} from '../season7/pulsar/index.js'
import {playable,names as newPilots} from '../season7/kepler/playable.js'
import {deploy,names} from '../season7/lumen/playable.js'
import {duel} from './duel.js'
import {stress} from '../season7/transfer/stress.js'
import {modes} from '../season7/polar/bench.js'
import {delayed} from '../season7/tern/feeds.js'
import {delayedPilot} from '../season7/tern/index.js'
import {cirrus,changeTracking} from '../season7/plover/playable.js'
import {exact,monsoon} from '../season7/monsoon/playable.js'
import {lagoon,slower} from '../season7/strand/playable.js'
import {fixed,read} from './common.js'
const [seed='8300000',opponent='Vanguard',condition='standard',seat='0',seconds='60',player='Tempo']=process.argv.slice(2)
const weights={...fixed,Tempo:read('models/tempo.json'),Base:read('models/tempo-base.json'),Danny:{booster:'models/danny-fix3-2650'}}
for(const name of ['Haven2','Rapid5','Dual5','Vortex','Arc','Windrose','Orrery','Sextant','SextantGRU','Equinox','Solstice','Facets','Polar','Northstar','Aurora','Riptide','Jetty','Beacon','Forecast','Squall','Tempest','Tidal','Summit','Atlas','Maple','Pulse','Kestrel','Echo','Dance','Bolt','Breach','Oracle','Talon','Lake','Sieve','Snow','Pioneer','Orbit','Prism','Press','Trap','Rally','Commit','Hunt','Pivot','Inside','Corner','Fusion']){
  if(player===name||opponent===name)weights[name]=read('models/'+name.toLowerCase()+'.json')
}
for(const [name,model] of [['Corona','corona/model'],['School','school/local'],['Kitehawk','kitehawk/local'],['Osprey','osprey/local'],['Outlier','outlier/local'],['Bastion','bastion/local'],['Garrison','garrison/local'],['Pincer','pincer/early'],['Coastline','drift/coastline'],['Intercept','intercept/local'],['Flip','adapt/flip'],
  ['Safe','breakwater/safe'],['SafeStill','breakwater/safe-still'],['Current','current/local'],
  ['Flank','flank/local'],['Direct','flank/direct'],['Flow','undertow/flow'],['Quay','quay/balanced'],['Ribbon','swell/ribbon'],['Harbor','harbor/strict'],['Chorus','chorus/local'],['Helm','ripple/helm'],['Duelist','duelist/local'],['Surge','duelist/surge'],['Formation','formation/local'],['Sail','typhoon/sail'],['Sweep','wild/guard/sweep'],['Gale','wild/gale'],['Snare','exploiters/snare'],['Phase','phase/phase'],['VTrace','vtrace/local'],['Cross','vtrace/cross'],['Citadel','citadel/adaptive'],['Student','student/local'],['Flock','flock/local']]){
  if(player===name||opponent===name)weights[name]=read('season7/'+model+'.json')
}
for(const id of ['Petrel','Tern','Frozen','Early']){
  if(player===id||opponent===id)weights[id]=delayedPilot(read('models/vortex.json'),id)
}
for(const id of ['Halo','Plover','Cirrus']){
  if(player===id||opponent===id){
    const vortex=read('models/vortex.json')
    weights[id]=id==='Cirrus'?cirrus(vortex):changeTracking(vortex,id==='Halo'?{cadence:false}:{third:true})
  }
}
for(const id of new Set([player,opponent])){
  if(quasarIds.includes(id)){weights[id]=quasar(id,read);continue}
  if(asterIds.includes(id)){weights[id]=aster(id,read);continue}
  if(heliosIds.includes(id)){weights[id]=helios(id,read);continue}
  if(briarIds.includes(id)){weights[id]=briar(id,read);continue}
  if(zenithIds.includes(id)){weights[id]=accelerate(zenith(id,read));continue}
  if(cinderIds.includes(id)){weights[id]=cinder(id,read);continue}
  if(junoIds.includes(id)){weights[id]=juno(id,read);continue}
  if(corvusIds.includes(id)){weights[id]=corvus(id,read);continue}
  if(rolloutIds.includes(id)){weights[id]=rollout(id,read);continue}
  if(eclipseIds.includes(id)){weights[id]=eclipse(id,read);continue}
  if(id.startsWith('Azimuth')){weights[id]=azimuth(id,read);continue}
  if(equinox7Ids.includes(id)){weights[id]=equinox7(id,read);continue}
  if(parhelionIds.includes(id)){weights[id]=parhelion(id,read);continue}
  if(vesperIds.includes(id)){weights[id]=vesper(id,read);continue}
  if(overtimeIds.includes(id)){weights[id]=overtime(id,read);continue}
  if(calderaIds.includes(id)){weights[id]=caldera(id,read);continue}
  if(['Bearing','TernionLearned'].includes(id)){weights[id]=ternion(id,read);continue}
  if(vegaIds.includes(id)){weights[id]=vega(id,read);continue}
  if(lyraIds.includes(id)){weights[id]=lyra(id,read);continue}
  if(id.startsWith('Pulsar')&&Object.hasOwn(approaches,id.slice(6))){
    const strand=lagoon(read('models/vortex.json'),read('season7/lagoon/local.json'),true)
    weights[id]=equipPulsar(strand,approaches[id.slice(6)])
    continue
  }
  if(newPilots.includes(id)){weights[id]=playable(id,read);continue}
  if(names.includes(id)){weights[id]=deploy(id,read);continue}
  if(!['Exact','Monsoon','Lagoon','Strand','One','Two'].includes(id))continue
  const v=read('models/vortex.json')
  if(id==='Exact')weights[id]=exact(v)
  else if(id==='Monsoon')weights[id]=monsoon(v,read('season7/monsoon/fit.json'))
  else if(id==='One'||id==='Two')weights[id]=slower(v,id==='One'?1:2)
  else weights[id]=lagoon(v,read('season7/lagoon/local.json'),id==='Strand')
}
// Reproduce representative class trials with the frozen Wild roster.
for(const [name,id] of Object.entries({Twin:1,Triplet:2,PentaShot:14,Ranger:22,Assassin:15,Predator:28,Hunter:19,AutoTrapper:44,GunnerTrapper:32,AutoGunner:39,Sprayer:29,Hybrid:25,Rocketeer:55,MegaTrapper:34,TriTrapper:35})){
  if(player===name||opponent===name)weights[name]=read('season7/wild/first-wave.json').roster[id]
}
if(!Object.hasOwn(weights,opponent)||!Object.hasOwn(weights,player)) throw Error('Choose '+Object.keys(weights).join(', '))
if(!['0','1'].includes(seat)||!Number.isInteger(+seconds)||+seconds<1||+seconds>600)throw Error('Expected seat 0 or 1 and duration 1–600 s')
const mode=Object.hasOwn(modes,condition)?modes[condition]:Object.hasOwn(delayed,condition)?delayed[condition]:
  Object.hasOwn(soloFeeds,condition)?soloFeeds[condition]:{condition}
const play=mode.transport?stress:duel
const g=play({seed:+seed,...mode,seat:+seat,policies:[weights[player],weights[opponent]],limit:+seconds*25})
console.log('Level 45 · seed',seed,condition,'·',player,'in seat',+seat+1,'·',g.ticks/25,'s')
console.table(g.hp.map((hp,i)=>({player:i?opponent:player,hp:Math.round(hp),
  ...(g.channels?{frames:g.channels[i].used}:{damageTaken:Math.round(g.hurt[i])})})))
console.log(g.timeout?'Time limit · draw':g.result===0?'Double knockout':g.result>0?'First player won':'Second player won')
