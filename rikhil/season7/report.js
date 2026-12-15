import {ledger as rayLedger} from './ray/count.js'
import {ledger as eddylineLedger} from './eddyline/comparison.js'
import {ledger as closingLedger} from './argos/closing/comparison.js'
import {ledger as ternionLedger} from './ternion/comparison.js'
import {audit as coronaLedger} from './corona/public.js'
import {comparison as lyraScreen} from './lyra/comparison.js'
import {ledger as argosLedger} from './argos/comparison.js'
import {ledger as seleneLedger} from './selene/comparison.js'
// Compact public summaries. Raw evaluations and provisional weights stay under runs.
import {existsSync} from 'node:fs'
import {read,save,file} from '../season6/common.js'
import {types} from './builds.js'
import {loadShard as loadWild} from './wild/checkpoint.js'
import {ledger as reefLedger} from './harbor/reef/ledger.js'
import {ledger as rudderLedger} from './rudder/archive.js'
import {ledger as undertowLedger} from './undertow2/comparison.js'
export const get=name=>existsSync(file('runs/s7/'+name+'.json'))?read('runs/s7/'+name+'.json'):null
export function report(){
  const screen=get('screen'),round=get('round')
  const rows=round.rows.map(({a,b,w,l,d,condition,ticks,games})=>({a,b,w,l,d,condition,ticks,games}))
  const trials=screen.rows.map(({policy,name,w,l,d,ticks})=>({name,build:policy.build,w,l,d,ticks}))
  save('dashboard/s7-field.json',{round:rows,screen:trials,usage:[screen.usage,round.usage]})
}
export function status(){
  const jobs=['screen','round','valley','ridge','gale','rain','stone','light','surge','dusk',
    'first','trial-r','second','arm','visit1','baseline1','glass',
    'pioneer2','bolt2','breeze2','comet2','wing2','forge2','halo2','flare2',
    'north','west','south','east','wind','earth','ice','fire','ppoeval','away2','home2','curve','fit',
    'talon','frost','ember','grove','sun','ocean','snow','moon',
    'kite','curl','echo','wave','boltair','cliff','bloom','spire','third','away3','armor','shell',
    'escape','esc-away','cut','kite-away','team-test','ring-test','heavy','mix','voyage','duofit','elite','elite-away',
    'nebula','reef','crane','dawn','rainbow','mist','spruce','beech','drake','heron','striker-scale','striker-wide',
    'flock-mirror','flock-wall','flock-mixed','oracle-a','oracle-b-partial','oracle-c','atlas00','atlas01','atlas02',
    'oracle-q','oracle-qt','oracle-qc','climb','climb-away','oracle-local','oracle-local-test','oracle-local-recheck',
    'oracle-mini','oracle-mini-test','flock-panel','student-local','student-followup','citadel-confirm','citadel-adaptive',
    ...Array.from({length:7},(_,i)=>'zenith'+i),
    ...['control','mlp','attention','gru','both','depth'].flatMap(a=>['echo-'+a,'ablate-'+a]),'ablate-pilot',
    'vtrace-confirm','vtrace-pilot','sight-confirm','sight-final','crush-confirm','role','synthesis',
    'sight-lanes','sight-main','student-scale','student-duel','crush-main','crush-lag','crush-stock',
    'citadel-shooters','citadel-mixed','citadel-swarm','citadel-escort','vtrace-plate','vtrace-crossfit',
    'vtrace-bolt','vtrace-runner','vtrace-crossbolt',
    'nettle1','nettle2','nettle3','allies','thorns','kestrel-away','field','fieldref','crest','crest-away',
    ...['pilot','eval','smoke','main','large','aim','move','main-eval','large-eval','aim-eval','move-eval'].map(k=>'regret-'+k),
    ...['control','both','gru','mlp'].map(k=>'pulse-'+k),'torch-probe',
    ...['hold','trap','probe','class','pilot','confirm','smoke','frontier-check','snare-pilot','main','spread','traps','frontier','snare','snare2'].map(k=>'exploiter7-'+k),
    ...['timing','verify','stable','press','path','late','curve','cover','local','final','rush','burst','fresh','screen','screening','swerve','fleet'].map(k=>'phase7-'+k),
    ...['target','confirm','control','extended','home','latency','recover','round','select','stress','swarm','sync-check','wide','pulse-cloud','resync','resync-test','tempest'].map(k=>'transfer7-'+k),
    ...['a','b','c','q','qt','qc'].map(k=>'oracle-'+k+'-check'),
    ...Array.from({length:45},(_,i)=>'atlas'+String(i+3).padStart(2,'0')),'atlas-first',
    'fairness-smoke','fairness-crest','fairness-settled',
    'wild7-guard','wild7-guard-final','wild7-guard-select','wild7-guard-jitter',
    'summit','transfer7-summit','summit-hard',
    ...['q-smoke','double','both','control','gru','mlp'].map(k=>'flux-'+k),
    ...['balanced','safe','attack','big','controls','pilot','pressure','confirm','transfer','smoke'].map(k=>'ripple-'+k),
    ...['confirm','controls','pilot','native-confirm','native-screen','jitter','steady'].map(k=>'swell-'+k),
    ...['helm','duelist','shadow','summit','kestrel','candidates','apex','tidal','ribbon','tempest'].map(k=>'clash-'+k),
    ...['smoke','pilot','mixed','standard','sampled','jitter'].map(k=>'veto-'+k),
    ...Array.from({length:8},(_,i)=>'parallax-00'+(i+1)),'parallax-confirm',
    ...['pilot','control','both','double','pulse','ported'].flatMap(k=>['flux-test-'+k,'flux-away-'+k]),
    'contrast-independent','contrast-confirm','clash-squall',
    ...['screen','repeat','confirm','standard','control','stream','breakwater'].map(k=>'adapt-'+k),
    ...['booster','camera','script','switch','settled'].map(k=>'rematch-'+k),
    ...['pilot','confirm','linear','replica','challenge'].map(k=>'intercept-'+k),
    ...Array.from({length:16},(_,i)=>'intercept-s'+String(i).padStart(2,'0')),
    ...['signal','compass','meridian'].flatMap(k=>['beacon-'+k,'clash-'+k,'meridian-'+k]),
    'meridian-beacon','clash-followup','clash-beacon-mac','clash-tidal-linux',
    ...['intercept','northstar','aurora'].flatMap(k=>['clash-'+k,'beacon-'+k]),
    ...['tidal','beacon','intercept','signal','northstar','aurora'].map(k=>'north-'+k),
    ...['baseline','classes','confirm','controls','lag','nav','paired','pilot','queue','repeat','screen','smoke',
      'fan','stream','mixed'].map(k=>'drift-'+k),
    'response-check','intercept-full-check','wild7-summary','wild7-regression','squint-full-challenge','orbitals-check',
    ...[1,2].flatMap(w=>Array.from({length:12},(_,i)=>'orbitals-s'+w+'-'+String(i).padStart(2,'0'))),
    ...Array.from({length:8},(_,i)=>'squint-full-'+String(512*i)),'squint-full-confirm',
    ...Array.from({length:8},(_,i)=>'lens-full-'+String(512*i)),'lens-full-confirm','lens-full-known',
    'atlas-trial-pilot','atlas-trial-confirm','clash-facets','clash-solstice','polar-lens',
    'focus-medium','cascade-pilot-check','sonar-data','posterior-0',
    ...Array.from({length:6},(_,i)=>'posterior-'+(i+1)),
    ...Array.from({length:6},(_,i)=>'lodestar-'+(i+1)),
    ...Array.from({length:4},(_,i)=>'sonar-scale-'+i),
    ...Array.from({length:4},(_,i)=>'cascade-r0'+i).flatMap(s=>[s+'-s000',s+'-s001',s+'-check']),
    'polar-gap','polar-smoke','clash-polar',...Array.from({length:4},(_,i)=>'polar-wave-'+i),
    'contact-pilot','contact-confirm','contact-replica','contact-full-check',
    ...Array.from({length:24},(_,i)=>'contact-s'+String(i).padStart(2,'0')),
    'lookout-pilot','lookout-native','lookout-control','transfer7-lookout','throughput-linux',
    ...['beacon','forecast','zenith','tactics','learn'].map(k=>'clash-'+k),
    ...['beacon','forecast','squall','tidal'].map(k=>'beacon-'+k),
    ...['balanced','drive','aim','quiet','short','reach'].map(k=>'current-'+k+'-check'),
    ...Array.from({length:8},(_,i)=>'contrast-00'+(i+1)),
    ...['mixed','safe','move','speed'].map(k=>'undertow-'+k),
    ...['fixed','combined','clean','view','input','short','sampled','jitter','loss','uneven'].map(k=>'transfer7-squall-'+k),
    ...['balanced','drive','aim','quiet','short','reach'].map(k=>'current-'+k),
    ...['safe','short','clear','mixed','aim','sweep'].map(k=>'breakwater-'+k),
    ...Array.from({length:16},(_,i)=>'cohort-4-'+String(i).padStart(2,'0')),
    'quay-balanced-fit','quay-balanced-large',
    'quay-fit','quay-large','harbor-fit','chorus-sample',...Array.from({length:8},(_,i)=>'chorus-part'+i),
    ...['pilot','control','both','gru','mlp'].map(k=>'pulse-test-'+k),
    ...['smoke','pilot','pilot-eval','main','main-eval','large','large-eval','shadow'].map(k=>'duelist-'+k),
    ...['base','check','confirm','trail'].map(k=>'recovery7-'+k),
    ...['fit','choice','preview','turn','test','scale','scale-choice','scale-test','native'].map(k=>'formation-'+k),
    ...['box','choose','factory','final','local','pilot','rim','route','rush','speed','spiral',
      'sweep','citadel','mixed','stable'].map(k=>'typhoon-'+k),
    ...Array.from({length:14},(_,i)=>'wild7-fleet-'+i)]
  if(new Set(jobs).size!==jobs.length)throw Error('Duplicate run in ledger')
  const runs=[]
  for(const id of jobs){
    // One ledger entry per experiment. A completed replacement supersedes
    // an earlier saved prefix, even if both are present on disk.
    const wild=id.startsWith('wild7-fleet-')
    if(wild&&!['.json','-partial.json'].some(ext=>existsSync(file('runs/s7/'+id+ext))))continue
    const r=wild?loadWild(id,Number(id.split('-').at(-1))).data:get(id)
    if(!r)continue
    if(id.startsWith('posterior-')&&!r.complete)continue
    if((id.startsWith('lodestar-')||id.startsWith('cascade-'))&&!r.done)continue
    if(id.startsWith('sonar-scale-')&&r.usage.jobs!==6144)continue
    if(!Number.isSafeInteger(r.usage?.jobs)||!Number.isFinite(r.usage?.ticks))throw Error('Unknown run counters: '+id)
    runs.push({id,g:r.g??r.iter,classes:r.tanks?.map(t=>types[t].name),...r.usage})
  }
  // These small runners save the original per-stage counters alongside
  // the published artifacts. Do not count their local raw caches again.
  for(const [folder,stages] of Object.entries({
    pincer:['survey','strip','choice','train','launch','aligned','arm','confirm'],
    fanselect:['start','fixed','train','paired','second','target','blend','confirm'],
    squint:['screen','controls','confirmation','challenge'],
    bastion:['base','probe','check','range','select','confirm','ablate'],
    lens:['screen','controls','confirmation','known','fallback','guarded','turrets','replay','verify','tight'],
    corral:['base','clock','confirm','contact','follow','late','maple','probe','search','wide'],
    facets:['screen','retest'],
    closeout:['confirm','finish','screen','second'],
    helixmove:['pilot','probe','dev-pilot','off-pilot','repeat-pilot','rescue-pilot','smoke','cloud','test-cloud'],
    glint:['screen','ranger','source','development','confirmation','known','near','repeat',
      'scaled-confirm','scaled-known','scaled-near'],
    sonar:['pilot','sonar-scale-training'],
    lodestar:['pilot'],
    response:['pilot']
  })){
    for(const name of stages){
      const record=read('season7/'+folder+'/'+name+'.json')
      const usage=folder==='response'?record.confirmation.usage:record.usage
      if(!Number.isSafeInteger(usage.jobs)||!Number.isSafeInteger(usage.ticks))throw Error('Missing archived counters')
      runs.push({id:folder+'-'+name,...usage})
    }
  }
  for(const stage of ['training','scaled']){
    const {games,ticks}=read('season7/glint/'+stage+'.json').usage
    runs.push({id:'glint-'+stage,jobs:games,ticks})
  }
  for(const stage of ['training','confirmation']){
    const {jobs,ticks}=read('season7/cascade/pilot.json')[stage].usage
    runs.push({id:'cascade-pilot-'+stage,jobs,ticks})
  }
  // These packets passed full schedule reconstruction. One primary study
  // file had a lost completion response. Count the verified export once.
  for(const [i,wave] of read('season7/solstice/primary.json').entries())
    runs.push({id:'solstice-test-'+i,...wave.usage})
  for(const [tag,panel] of Object.entries(read('season7/solstice/paired.json')))
    runs.push({id:tag.toLowerCase()+'-away',...panel.usage})
  for(const stage of ['transfer','replica']){
    const path='season7/solstice/'+stage+'.json'
    if(existsSync(file(path)))runs.push({id:'solstice-'+stage,...read(path).usage})
  }
  // Reuse of the Cascade training games by PrismShift and the CompassAim
  // outcome tables by its selector costs no additional simulations.
  const archived=(id,record)=>runs.push({id,jobs:record.jobs??record.games,ticks:record.ticks})
  for(const name of ['race','results'])archived('prismshift-'+name,read('season7/prismshift/'+name+'.json').usage)
  const compass=read('season7/compassaim/pilot.json')
  for(const stage of ['train','dev','test'])archived('compassaim-'+stage,compass[stage])
  const replicated=read('season7/compassaim/replication.json')
  for(const stage of ['train','dev','test'])archived('compassaim-large-'+stage,replicated[stage])
  archived('compassaim-sibling',read('season7/compassaim/sibling.json').usage)
  for(const name of ['cadence','confirm','fit','off','screen','selection','variation']){
    const r=read('season7/haloaim/'+name+'.json')
    archived('haloaim-'+name,(r.data??r).usage)
  }
  for(const [i,r] of read('season7/haloaim/search.json').entries())archived('haloaim-search-'+i,r.data.usage)
  for(const name of ['auto0','gunner0','gunner1','gunner2'])
    archived('surge-'+name,read('season7/surge/'+name+'.json').total)
  archived('surge-gate',read('season7/surge/gate.json'))
  archived('thicket-diagnostic',read('season7/thicket/diagnostic.json'))
  archived('thicket-candidate',read('season7/thicket/candidate.json').usage)
  archived('thicket-guard',read('season7/thicket/guard.json'))
  for(const [id,r] of Object.entries(read('season7/thicket/controls.json')))
    archived('thicket-'+id,r.simulated)
  const surge=read('season7/surge/pilot.json')
  archived('surge-fit',{jobs:256,ticks:surge.trainTicks})
  for(const arm of ['control','candidate'])archived('surge-'+arm,surge[arm])
  for(const [k,p] of Object.entries(read('season7/equinox/first.json')))archived('equinox-'+k,p.usage)
  for(const tag of ['away','sidereal','general','field','repeat','harder'])archived('equinox-'+tag,read('season7/equinox/'+tag+'.json').usage)
  for(const tag of ['screen','training','verification'])archived('outlier-'+tag,read('season7/outlier/'+tag+'.json').usage)
  for(const [id,r] of Object.entries(read('season7/orrery/work.json')))archived(id,r)
  for(const tag of ['guard','returns','counter','fresh','full','away','away-gru'])
    archived('sextant-'+tag,read('season7/sextant/'+tag+'.json').usage)
  // The earlier baseline rows in the regression and the old screen used
  // to design Switchback are already counted in their original archives.
  for(const phase of ['train','dev'])archived('sextant-scale-'+phase,read('season7/sextant/scale-'+phase+'.json').usage)
  for(const key of ['first','survey','warm','select','escort','report','gated']){
    const q=read('season7/osprey/'+key+'.json')
    archived('osprey-'+key,(q.data??q).usage)
  }
  for(const [i,q] of read('season7/osprey/evolve.json').rounds.entries())
    archived('osprey-round-'+i,q.data.usage)
  archived('updraft-pilot',read('season7/updraft/pilot.json').usage)
  archived('updraft-audit',read('season7/updraft/audit.json'))
  archived('leeward-audit',read('season7/leeward/audit.json'))
  // Count both independent searches once, including component controls
  // only when they required another simulation.
  for(const [id,r] of Object.entries(read('season7/windrose/work.json')))archived(id,r)
  archived('sextile',read('season7/sextile/audit.json').totals)
  for(const [id,q] of Object.entries(rudderLedger().stages))archived('rudder-'+id,q)
  archived('tiller-screen',read('season7/tiller/screen.json').usage)
  for(const stage of ['pilot','scale','repeat'])archived('tiller-'+stage,read('season7/tiller/'+stage+'.json').total)
  // All Gust estimators and architecture controls reuse the same collection.
  // The three short Knot perception probes have no match outcome and
  // stay outside this total. Count actual training and evaluation games.
  archived('skiff-collection',read('season7/skiff/skiff-both.json').manifest.counts)
  archived('knot-collection',read('season7/knot/knot-both.json').manifest.counts)
  // Every Relay architecture and loss reuses the very same stopping paths.
  archived('relay-pilot',read('season7/relay/pilot-both.json').manifest.counts)
  archived('luff-train',read('season7/luff/train.json').manifest.counts)
  archived('luff-pilot',read('season7/luff/pilot.json').manifest.counts)
  // These fits read the same saved trajectories. Count all 24 together once.
  archived('tandem-train',read('season7/tandem/train-both.json').manifest.counts)
  const rock=read('season7/spindle/rock/report.json')
  archived('tack',read('season7/tack/report.json'))
  archived('whorl',read('season7/whorl/report.json'))
  archived('arc-home',{jobs:rock.duels,ticks:rock.ticks})
  const spindle=read('season7/spindle/report.json')
  archived('spindle',{jobs:spindle.duels,ticks:spindle.ticks})
  const probe=read('season7/spindle/probe.json').rows
  archived('spindle-probe',{jobs:probe.length,ticks:probe.reduce((s,[,g])=>s+g[1],0)})
  archived('tandem-pilot',read('season7/tandem/pilot-both.json').manifest.counts)
  archived('trim-collection',read('season7/trim/trim-both.json').manifest.counts)
  // Four encoder designs and all alternate learning rules share one collection.
  archived('trimlarge-collection',read('season7/trim/trimlarge-both.json').manifest.counts)
  archived('lantern',read('season7/lantern/report.json'))
  // The last Petrel entry is a timing benchmark.
  for(const [id,q] of Object.entries(read('season7/petrel/report.json').ledger))
    if(id!=='speed')archived('petrel-'+id,q)
  archived('keelson',read('season7/keelson/ledger.json'))
  archived('spindrift',read('season7/spindrift/audit.json'))
  for(const [k,q] of Object.entries(undertowLedger()))archived('undertow2-'+k,q)
  for(const [k,q] of Object.entries(seleneLedger()))archived('selene-'+k,q)
  for(const k of ['learn','regular','tune'])
    archived('kepler-traces-'+k,read('season7/kepler/'+k+'-traces.json'))
  for(const k of ['gaps','full'])archived('lyra-'+k,lyraScreen(k).usage)
  for(const k of ['warm','wide'])archived('lyra-'+k,read('season7/lyra/'+k+'-rollouts.json').usage)
  // All six tactics fits share this collection. Exclude the smoke test.
  archived('quasar-collection-small',read('season7/quasar/quasarsmall-fit.json').manifest.counts)
  archived('briar-collection-small',read('season7/briar/briarpilot-fit.json').manifest.counts)
  archived('briar-collection-main',read('season7/briar/briar-fit.json').manifest.counts)
  archived('vesper-collection-pilot',read('season7/vesper/vesperpilot-fit.json').manifest.counts)
  archived('vesper-collection-core',read('season7/vesper/vespercore-fit.json').manifest.counts)
  archived('rollout-collection-pilot',read('season7/rollout/rollpilot-fit.json').manifest.counts)
  archived('eclipse-collection-pilot',read('season7/eclipse/eclipsepilot-fit.json').manifest.counts)
  const azi=read('season7/meridian/azimuth/ledger.json')
  archived('azimuth-selection',{jobs:azi.games,ticks:azi.ticks})
  archived('eddyline',eddylineLedger())
  // Fjord's four encoders train on the same trees. Each of the 33
  // evaluation rules selects one of the same physical continuations.
  archived('fjord-collection-train',read('season7/fjord/train-both.json').manifest.counts)
  for(const k of ['check','hold','adapt'])archived('fjord-sheet-'+k,read('season7/fjord/'+k+'-sheet.json').usage)
  // Corona's ledger includes the paired panels and the additional Estrel arm.
  archived('corona',coronaLedger())
  archived('ray',rayLedger())
  for(const [k,q] of Object.entries(closingLedger()))archived('argos-closing-'+k,q)
  archived('ternion-local',ternionLedger())
  for(const [k,q] of Object.entries(argosLedger()))archived('argos-'+k,q)
  archived('cove',read('season7/cove/ledger.json'))
  for(const k of ['train','screen','routes',...Array.from({length:14},(_,i)=>'round'+i),'qualify','leaders','transfer','ablate'])
    archived('estrel-'+k,read('season7/estrel/'+k+'.json').usage)
  archived('lagoon',read('season7/lagoon/ledger.json'))
  for(const [id,q] of Object.entries(read('season7/monsoon/manifest.json')))archived('monsoon-camera-'+id,q)
  // Sounder recorded two single-arm collections and an additional centroid
  // comparison. Initial visibility checks and timing replays are excluded.
  for(const name of ['survey','train','selection','hidden','fresh','ordinary','repeat','negative','centroid']){
    const q=read('season7/sounder/'+name+'.json')
    const matches=Array.isArray(q)?q:(q.results??q.rows.flatMap(row=>Object.values(row.results)))
    archived('sounder-'+name,{jobs:matches.length,ticks:matches.reduce((s,r)=>s+(r.ticks??r[1]),0)})
  }
  for(const [experiment,panels] of Object.entries({outrigger:['regular','timing','transfer'],
    solent:['train','main','guard','negative','diagnostic']}))for(const name of panels){
    const q=read('season7/'+experiment+'/'+name+'.json')
    const rows=q.rows??q
    const matches=rows.flatMap(row=>Object.values(row.games))
    archived(experiment+'-'+name,{jobs:matches.length,ticks:matches.reduce((sum,r)=>sum+r[1],0)})
  }
  archived('estuary-low',read('season7/estuary/low/audit.json'))
  for(const stage of ['pilot','train'])archived('gust-collection-'+stage,read('season7/gust/'+stage+'-both.json').manifest.counts)
  for(const stage of ['smoke','pilot','train'])for(let i=0;i<(stage==='train'?18:6);i++)
    archived('gyre-'+stage+'-'+i,read('season7/gyre/'+stage+'-'+i+'.json').usage)
  for(let i=0;i<2;i++)archived('neapcheck-'+i,read('season7/gyre/neapcheck-'+i+'.json').usage)
  for(const stage of ['smoke','pilot','train'])for(let i=0;i<(stage==='train'?16:4);i++)
    archived('veer-'+stage+'-'+i,read('season7/veer/'+stage+'-'+i+'.json').usage)
  for(const [id,q] of Object.entries(read('season7/marlin/report.json')))
    if(id!=='windrose')archived('marlin-'+id,{jobs:q.trials,ticks:q.ticks})
  // Completed training epochs have a portable archive. Keep the original
  // shard identifiers while replacing private counters, once per island.
  for(const epoch of [2,3]){
    const p=read('season7/cohort/epoch-'+epoch+'.json')
    for(const [i,{jobs,ticks,workers,ms}] of p.parts.entries())
      archived('cohort-'+epoch+'-'+String(i).padStart(2,'0'),{jobs,ticks,workers,ms})
  }
  // Weir includes timing traces in its separate research ledger.
  for(const [key,usage] of Object.entries(read('season7/weir/ledger.json').ledger))
    if(!/streams$/i.test(key))archived('weir-'+key,usage)
  archived('reef-local',reefLedger().total)
  for(const [id,{games,ticks}] of Object.entries(read('season7/tidepool/report.json').ledger))
    archived('tidepool-'+id,{jobs:games,ticks})
  for(const [id,{duels,ticks}] of Object.entries(read('season7/spoke/report.json').records))
    archived('spoke-'+id,{jobs:duels,ticks})
  archived('council-local',read('season7/council/audit.json'))
  archived('eddy-local',read('season7/eddy/audit.json'))
  archived('yawl-local',read('season7/yawl/audit.json'))
  archived('auk-local',read('season7/auk/audit.json').total)
  archived('auk-islands',read('season7/auk/islands.json').usage)
  archived('auk-island-smoke',read('season7/auk/island.json').usage)
  // Exclude the marked latency teacher and cost-only camera streams.
  for(const [key,usage] of Object.entries(read('season7/kittiwake/report.json').ledger))
    if(key!=='fit'&&!key.endsWith('cost'))archived('kittiwake-'+key,usage)
  const school=read('season7/school/report.json').total
  archived('school-local',{jobs:school.trials,ticks:school.ticks})
  archived('kitehawk-search',read('season7/kitehawk/work.json'))
  archived('arcade-opponents',read('season7/arcade/opponents.json'))
  for(const [name,stages] of Object.entries({
    orrery:['ablation','observe','offset','regression','stress','transfer','alternate','field','changed','mirror','away'],
    trellis:['screen','verify','controls','confirm'],
    sirocco:['smoke','quick','shelter','hold','away','sample','alternate','steady','breadth','rhythm','exhaust','offclass','selective','cadence','sibling','field','factorial','general','shift'],
    windrose:['smoke','short','full','variants','novel','mixed','mirror','away'],
    arcade:['training','verification','rematch','challenge'],
    kitehawk:['transfer','general'],
    zephyr:['smoke','field','variants','mirror','timing'],
    compass:['smoke','preflight','transfer','field','interaction','breadth','shift'],
    gust:['eval-pilot-pilot','eval-train-dev','eval-train-verify','eval-train-shift','eval-train-other','eval-train-anatomy','probe','fresh','alt','controls','mirrors'],
    tiller:['transfer'],
    school:['rematch','trained','players','held','breadth','wide'],
    relay:['smoke','dev-0','risk-0'],
    tandem:['dev','transfer'],
    refraction:['first','second','rapid','stout','gated'],
    tern:['guard','control','ordinary','field','lines','timing','opener','turning','transfer','wide','downlink'],
    monsoon:['shifted','shortlag','longlag','compound','first','transfer','outside','control','replay','matched','repeat'],
    ternion:['room'],
    orion:['first','fixed','lead','dropped','test'],
    pulsar:['early','cover','other','harder','old','confirm'],
    quasar:['tactics','pilot','close','repeat','direct','unseen'],
    briar:['actions','first','varied','compare','widecheck','safety','mainscan'],
    vesper:['first','fixed','other','corecheck'],
    caldera:['first','other','traps','gate','counter','confirm'],
    overtime:['control','first','regen','reverse'],
    metagame:['fit','repeat'],
    mosaic:['screen'],
    parhelion:['first','aim','move',...['aim','both','linear','move','press'].flatMap(k=>['test-'+k,'extended-'+k])],
    rollout:['pilot','single','shift','repeat','switch','broader'],
    azimuth:['first','evolved','direct','challenge',
      ...['heliospress','linear','azimuth'].flatMap(k=>['trial-'+k,'mirror-'+k])],
    eclipse:['fixed','first','actions','regular','other','shift','safe'],
    juno:['components','heavy','sight','evolved','late','duel','traps','steady','gunner','classic','league','open','altered','control',
      ...['heliospress','juno','junolate'].map(k=>'replay-'+k),
      ...['heliospress','juno','junolate','junolinear','junohidden'].map(k=>'trial-'+k)],
    cassini:['first','paired','control','uneven','repeat','confirm','league','replication','queue','both'],
    cinder:['pilot','regular','change','shift','typical'],
    zenith:['probe','newlines','branches','leading','automatic','reactions','timing'],
    helios:['aim','cadence','five','pair','other','watch','preview',
      ...['strand','heliospress','heliosmonte','helios','heliosfive'].map(k=>'trial-'+k),
      ...['strand','heliospress','heliosmonte','heliosfive'].flatMap(k=>['field-'+k,'league-'+k,'duel-'+k])],
    aster:['first','both','edge','pair','map','neutral','wall'],
    selene:['largerivals','largefield','largewings','largeduel','largeguard'],
    vega:['first','choice','speed','peers','joint','broad','timing','evolve','late','change','ordinary','gaps'],
    lyra:['trial','matched','other','repeat','check','unseen'],
    undertow2:['pursuit','spacing','pressure'],
    strand:['factory','transfer','mirrors','other','first','standard','varied','half','general',...['vortex','strand','lagoon','halo','haven2'].map(k=>'challenge-'+k),...['vortex','haven2','one','two','lagoon','strand','halo','plover'].map(k=>'roster-'+k)],
    kepler:['screen','blend','optical','routine','recheck','broader','unsampled','foreign','matches','others','delay','clean',
      'field','lines','older','olderleague','regular','rivals','timing','standard','anchor','hold'],
    lumen:['compare','field','first','adjust','peers','preview','broader','rivals','controls','transfer','mirrors'],
    auriga:['start','target','counter','regular','gaps','half','offsets','changes','league','gunner','slow',...['vortex','auriga','simple','strand','haven2','halo'].flatMap(k=>['field-'+k,'rivals-'+k])],
    swash:['initial','check','change','durable','mobile','deployed'],
    towline:['small-0','small-1','newstarts-0','newactors-0','trial','two','cross','smoke-0','pilot-0','one','half'],
    plover:['shiftjoin','scout','confirm','fixed','simple','guard','refine','safety','join','watch',
      ...['vortex','halo','cirrus','narrow'].map(k=>'course-'+k),
      ...['vortex','halo','momentum','route','aim','step'].map(k=>'nativeprobe-'+k),
      'repeat-vortex','repeat-halo','refine-vortex','refine-halo','refine-plover'],
    stride:['first','control'],
    fjord:['smoke','pilot','dev'],
    auk:['volley-screen','volley-hard','volley-fixed','volley-other',
      'merge-short','merge-qualify','merge-screen','merge-hard','merge-fixed','merge-other'],
    estuary:['first','screen','league','peers','variants','factory'],
    sundial:['regular','uneven','two','changed','intense','short','classic','other','fragile','powered','speed','mirror','lines','peers','isolation','sensors','demo-haven2','demo-rapid5','demo-rapid7',
      'sibling-haven2','sibling-rapid5','sibling-rapid7','rematch',
      'crossed-haven2','crossed-rapid5','crossed-rapid7','exchange','factories','fans','sixbuilds','shuffled','head'],
    yawl:['repeat','field'],
    // Expectile fits reuse Gust, Knot and Trim collection games.
    expectile:['trim-first','train-first','knot-first','trim-repeat','train-repeat','knot-repeat'],
    kelp:['first','compare'],
    shoal:['alone','compare','second','half'],
    skiff:['smoke','first','second','fixture','skiff-dev','skiff-transfer'],
    knot:['fixture','knot-dev','knot-transfer'],
    arc:['sibling','other','repeat'],
    overlook:['screen','outside','inside','other'],
    luff:['fixture','dev','transfer','shield','fresh','familiar','changed','quicker','extended','broad'],
    trim:['trim-dev','trim-transfer'],
    ballast:['smoke','screen','scout','durable','overall','crossover','transfer','scoutelite','rematchelite','crossoverelite','fender','fade','fendercheck','fenderfield'],
    downbeat:['first','second','control','late'],
    veer:['pilot','pilothold'],
    gyre:['rivalhalf','trainedhalf','nexthalf','pairedcontrol','pilot','gaptest','trainregular','trainhalf','traingaps','trainconfirm','halves','regulargear','offclass','interval','gearpool'],
    // Foil cross-validation selects already counted gearpool games.
    foil:['balance','first','unchanged','separate','adapted'],
    gannet:['long','steady','changed','leaguepeers','mirrors','hard','league','insiders','outsiders','first','peer','combined','direct','regular','protected','larger','components','likelihood','quill','quill-vortex','quill-ratio','scout-rapid5','scout-dual5','scout-rapid7','scout-dual7','showdown','challenge',
      'evolved-rapid5','evolved-dual5',
      ...['rapid5','dual5','rapid7','dual7'].map(k=>'mirrors-'+k),
      ...['rapid5','haven2','vortex'].map(k=>'expanded-'+k),
      'fixedfive','latefive','timing','fixed','halffive','delayed','sampled','generalize',
      ...['rapid5','pair','gannet','neural','vortex'].map(k=>'sibling-'+k),
      ...['rapid5','pair','gannet','neural','wait','haven2'].map(k=>'flight-'+k)],
    halyard:['smoke','main','shift','repeat'],
    capstan:['isolate','timing','scale','stress','cross','field'],
    leeward:['screen','pilot'],
    switchback:['training','verification'],
    mainsail:['screen','stats','online','confirm','retest']
  }))for(const stage of stages)
    archived(name+'-'+stage,read('season7/'+name+'/'+stage+'.json').usage)
  const orbitals=read('season7/orbitals/pilot.json')
  const venture=read('season7/venture/pilot.json')
  const {games:lensGames,ticks:lensTicks}=read('season7/lens/training.json').usage
  runs.push({id:'lens-training',jobs:lensGames,ticks:lensTicks})
  for(const name of ['fresh','confirm']){
    const records=read('season7/garrison/'+name+'.json')
    runs.push({id:'garrison-'+name,jobs:records.length,ticks:records.reduce((s,q)=>s+q[1],0)})
  }
  for(const phase of ['training','confirmation'])runs.push({id:'venture-'+phase,...venture[phase].usage})
  const negative=Object.values(read('season7/bastion/negative.json').summary)
  runs.push({id:'bastion-negative',jobs:negative.reduce((s,q)=>s+q.games,0),ticks:negative.reduce((s,q)=>s+q.ticks,0)})
  for(const wave of ['one','two']){
    const {n,ticks}=orbitals[wave].usage
    runs.push({id:'orbitals-'+wave,jobs:n*2,ticks})
  }
  for(const key of ['confirmation','audit'])runs.push({id:'orbitals-'+key,...orbitals[key].usage})
  const {games:collected,ticks:recorded}=read('season7/squint/training.json').usage
  runs.push({id:'squint-collected',jobs:collected,ticks:recorded})
  if(new Set(runs.map(r=>r.id)).size!==runs.length)throw Error('Duplicate archive')
  for(const r of runs)if(!Number.isSafeInteger(r.jobs)||r.jobs<=0||!Number.isSafeInteger(r.ticks)||r.ticks<r.jobs)
    throw Error('Invalid usage for '+r.id)
  const games=runs.reduce((s,r)=>s+r.jobs,0),ticks=runs.reduce((s,r)=>s+r.ticks,0)
  save('dashboard/s7-progress.json',{runs,games,ticks})
}
if(import.meta.main){report();status()}
