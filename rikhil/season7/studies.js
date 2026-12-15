import {comparison as closingStudy} from './argos/closing/comparison.js'
import {comparison as ternionStudy} from './ternion/comparison.js'
import {panels as ternionRooms} from './ternion/repeat.js'
import {panels as quasar} from './quasar/recipe.js'
import {study as coronaStudy} from './corona/comparison.js'
import {panels as briar} from './briar/recipe.js'
import {panels as zenith} from './zenith/recipe.js'
import {panels as cinder} from './cinder/recipe.js'
import {panels as rollout} from './rollout/recipe.js'
import {panels as eclipse} from './eclipse/recipe.js'
import {panels as azimuth} from './azimuth/recipe.js'
import {combine as azimuthAway} from './azimuth/away.js'
import {panels as parhelion} from './parhelion/recipe.js'
import {combine as parhelionAway} from './parhelion/away.js'
import {comparison as eddylineStudy} from './eddyline/comparison.js'
import {panels as caldera} from './caldera/recipe.js'
import {panels as overtime} from './overtime/recipe.js'
import {panels as metagame} from './metagame/recipe.js'
import {panels as mosaic} from './mosaic/recipe.js'
import {panels as vesper} from './vesper/recipe.js'
import {panels as cassini} from './cassini/recipe.js'
import {panels as juno} from './juno/recipe.js'
import {combine as junoAway} from './juno/away.js'
import {restore as fjordSheet} from './fjord/portable.js'
import {panels as helios} from './helios/recipe.js'
import {combine as heliosAway} from './helios/away.js'
import {panels as aster} from './aster/recipe.js'
import {expanded as seleneWide} from './selene/scale.js'
import {panels as orion} from './orion/recipe.js'
import {panels as vega} from './vega/recipe.js'
import {replicas as vegaReplicas} from './vega/platform.js'
import {panels as pulsar} from './pulsar/recipe.js'
import {panels as lyra} from './lyra/recipe.js'
import {comparison as lyraScreen} from './lyra/comparison.js'
import {panels as echoLarge} from './undertow2/scale.js'
import {comparison as argosStudy} from './argos/comparison.js'
import {comparison as estrelStudy} from './estrel/comparison.js'
import {panels as kepler} from './kepler/recipe.js'
import {panels as phaseStudy} from './kepler/phase.js'
import {comparison as coveStudy} from './cove/comparison.js'
import {comparison as seleneStudy} from './selene/comparison.js'
import {panels as lumen} from './lumen/recipe.js'
import {panels as auriga} from './auriga/recipe.js'
import {combine as aurigaAway} from './auriga/away.js'
import {comparison as undertowStudy} from './undertow2/comparison.js'
import {comparison as spindriftStudy} from './spindrift/comparison.js'
import {comparison as towlineFit} from './towline/score.js'
import {combination as swashStudy,panels as swash} from './swash/study.js'
// Public comparisons expose only paired outcomes and schedule metadata.
// No server, optimizer checkpoints or raw training records are needed.
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {publishStudies} from './catalog.js'
import {digest} from './matched.js'
import {panels as plover} from './plover/recipe.js'
import {combine as ploverAway} from './plover/away.js'
import {panels as cirrus} from './plover/combined.js'
import {combine as cirrusAway} from './plover/wide.js'
import {panels as kelp} from './kelp/recipe.js'
import {panels as shoal} from './shoal/probe.js'
import {panels as monsoon} from './monsoon/experiment.js'
import {panels as matchedAim} from './monsoon/factorial.js'
import {panels as strand} from './strand/study.js'
import {combine as strandAway} from './strand/away.js'
import {comparison as lagoon} from './lagoon/comparison.js'
import {panels as towline} from './towline/panel.js'
import {check} from './polar/bench.js'
import {combined as haven} from './sirocco/release.js'
import {panels as sirocco} from './sirocco/recipe.js'
import {panels as cadence} from './sirocco/cadence.js'
import {panels as extension} from './sirocco/extension.js'
import {unpack as transport} from './sundial/transport.js'
import {combine as rapidField} from './sundial/field.js'
import {panels as rapid} from './sundial/rapid.js'
import {compare as estuary} from './estuary/compare.js'
import {comparison as lowerSpeed} from './estuary/low/study.js'
import {panels as pressure} from './sundial/pressure.js'
import {panel as tidepool} from './tidepool/compare.js'
import {compare as fjord} from './fjord/evaluate.js'
import {panels as overlook} from './overlook/recipe.js'
import {compare as tack} from './tack/compare.js'
import {compare as arc,rotation} from './arc/compare.js'
import * as whorl from './whorl/run.js'
import {unpack as arcAway} from './arc/away.js'
import {compare as largeLuff,panels as luffPanels} from './luff/large.js'
import {compare as spindle} from './spindle/compare.js'
import {compare as largeTandem} from './tandem/compare.js'
import {panels as optics} from './refraction/recipe.js'
import {compare as spoke} from './spoke/compare.js'
import {compare as eddy} from './eddy/compare.js'
import {panels as sundial} from './sundial/recipe.js'
import {compare as relay} from './relay/contrast.js'
import {panels as fanTrial} from './sundial/fan.js'
import {panels as delayGate} from './luff/filter.js'
import {panels as sunBuild} from './sundial/speed.js'
import {panels as yawlMore} from './yawl/replicate.js'
import {measured as yawl} from './yawl/compare.js'
import {setup as skiff,path as skiffPath} from './skiff/study.js'
import {setup as expectile,path as expectilePath} from './expectile/study.js'
import {setup as knot,path as knotPath} from './knot/study.js'
import {dataset as luff} from './luff/evaluate.js'
import {dataset as tandem,score as replayTandem} from './tandem/evaluate.js'
import {panels as wind} from './windrose/recipe.js'
import {panels as depth} from './halyard/recipe.js'
import {merge as rematch} from './school/rematch.js'
import {panel as council} from './council/compare.js'
import {compare as school} from './school/compare.js'
import {panels as kite} from './kitehawk/transfer.js'
import {panels as forecast} from './zephyr/recipe.js'
import {load,competitors} from './tiller/archive.js'
import {design,verify} from './tiller/panel.js'
import {panels as tillerTransfer} from './tiller/transfer.js'
import {panels as compass} from './compassaim/bench.js'
import {archive,audit,path as gustPath} from './gust/archive.js'
import {panel as gustPanel} from './gust/panel.js'
import {spec as gustStudy} from './gust/study.js'
import {verify as checkGust} from './gust/evaluate.js'
import {fields} from './gust/field.js'
import {panels as gyreCross} from './gyre/cross.js'
import {panels as pairedGyre} from './gyre/paired.js'
import {panels as foil,compare as crossfit} from './foil/recipe.js'
import {panels as gannet} from './gannet/recipe.js'
import {panels as vortex} from './gannet/fusion.js'
import {study as kittiwake} from './kittiwake/study.js'
import {panels as stride} from './stride/recipe.js'
import {study as lantern} from './lantern/study.js'
import {study as petrel} from './petrel/study.js'
import {panels as tern} from './tern/panel.js'
import {study as keelson} from './keelson/study.js'
import {spec as largerTrim} from './gannet/trim.js'
import {panels as fullrate} from './gannet/fullrate.js'
import {combine as gannetAway} from './gannet/away.js'
import {spec as gyre} from './gyre/selection.js'
import {spec as veer} from './veer/panel.js'
import {panels as downbeat} from './downbeat/recipe.js'
import {panels as ballast} from './ballast/recipe.js'
import {panels as crossover} from './ballast/cross.js'
import {panels as gear} from './ballast/elite.js'
import {panels as fender} from './ballast/fender.js'
import {config as trimConfig} from './trim/data.js'
import {trained as trimFit,spec as trimPanel} from './trim/study.js'
import {spec as rudder,verify as rudderRows} from './rudder/archive.js'
import {schedule as sextileJobs,baseline,targets} from './sextile/games.js'
import {held as sextileHeld} from './sextile/verify.js'

const path=(family,k)=>'season7/'+family+'/'+k+'.json'
export function compact(spec,games,step=1){
  assert.ok(Number.isSafeInteger(step)&&step>0)
  const players=Object.keys(spec.players)
  assert.deepEqual(Object.keys(games),players)
  const cells=[],seen=new Set(),keys=new Set()
  const ref=games[players[0]]
  const n=spec.n*2
  assert.equal(ref.length,n*Object.keys(spec.bench).length*spec.conditions.length)
  assert.ok(n>=4)
  for(let start=0;start<ref.length;start+=n){
    const {enemy,condition,seed}=ref[start],key=enemy+'/'+condition
    assert.ok(!keys.has(key)&&spec.conditions.includes(condition)&&Object.hasOwn(spec.bench,enemy))
    keys.add(key)
    const values=[]
    for(const actor of players){
      const rows=games[actor]
      assert.equal(rows.length,ref.length)
      let outcomes=''
      for(let i=0;i<n;i++){
        const q=rows[start+i]
        assert.ok(q.seed===seed+(i>>1)*step&&q.seat===(i&1)&&q.condition===condition&&q.enemy===enemy)
        assert.ok([-1,0,1].includes(q.result))
        outcomes+='LDW'[q.result+1]
      }
      values.push(outcomes)
    }
    for(let i=0;i<spec.n;i++){
      assert.ok(!seen.has(seed+i*step))
      seen.add(seed+i*step)
    }
    cells.push({enemy,condition,seed,values,...(step===1?{}:{step})})
  }
  return {hash:digest(spec),seed:spec.seed,n:spec.n,players,cells}
}
export function buildStudies(){
  const studies={}
  function add(id,title,family,k,after,base,note,packet){
    assert.ok(!(id in studies)&&after!==base,'Duplicate study or identical players in '+id)
    assert.ok([after,base].every(p=>packet.players.includes(p)))
    studies[id]={title,family,k,after,base,note,...packet}
  }
  function polar(id,title,family,k,panels,after,base,note){
    const spec=panels[k],games=check(spec,read(path(family,k)))
    add(id,title,family,k,after,base,note,compact(spec,games))
  }
  for(const [k,title,after,base,note] of [
    ['regen','durability against the faster build','Four','Press','Compare five reallocations of body, health and regeneration across 32 long games each against Azimuth Linear. Inspect draw and loss counts as well as score.'],
    ['reverse','durability on the faster build','Zero','Linear','Press is the fixed opponent. Zero removes regeneration from Azimuth Linear. The speed and controller stay fixed.'],
    ['first','extending the mirror tactic','Full','Press','Both policies play Azimuth Linear for up to 3,000 ticks. Full keeps the original correction on for the full game.'],
    ['control','the first 1,500 ticks','Full','Control','A short replay checks that extending the duration preserves behavior before the original cutoff.']
  ])polar('overtime'+k,'Overtime · '+title,'overtime',k,overtime,after,base,note)
  polar('mosaicscreen','Mosaic · build selection against three opponents','mosaic','screen',mosaic,'Solid','Parhelion',
    'This training screen gives each rival equal weight. The separate Mosaic training report weights the same records by the fitted opponent probabilities.')
  for(const [k,title] of [['fit','training matrix'],['repeat','fixed pilots on fresh starts']])
    polar('metagame'+k,'Eight pilots · '+title,'metagame',k,metagame,'Parhelion','Press',
      'The eight fixed pilots play every opponent in both seats. The separate mixed-strategy report combines their scores using probabilities frozen on the training matrix.')
  polar('calderaconfirm','Caldera · Auto Trapper rematch','caldera','confirm',caldera,'CalderaRank','Juno',
    'Five evolving opponents. All variants play both seats across seven arena and timing settings, including two candidate-only delays.')
  for(const [k,title,after,base,note] of [
    ['first','Factory opening over Juno','EddylineJuno','Juno','Two reference Factory pilots. The same opening over Juno Linear gives the same outcomes here.'],
    ['other','evolving Factory opponents','Caldera','Juno','Five evolving Factory pilots with four combinations of arena and camera timing.'],
    ['counter','seven Factory opponents','CalderaRank','Juno','Six starts per condition and opponent. Both seats play the five schedules, including delay applied to the candidate alone.'],
    ['traps','learned responses to Auto Trappers','CalderaRank','Juno','Five evolving opponents. Compare Rank with Memory and Vesper under three timing settings.'],
    ['gate','48 stock classes','CalderaRank','Linear','Two starts in each seat on each of two schedules. Linear here is Juno Linear.']
  ])polar('caldera'+k,'Caldera · '+title,'caldera',k,caldera,after,base,note)
  for(const [k,title,note] of [
    ['primary','Factory interception','Corona and School on ten settings after freezing the learned opening.'],
    ['transfer','seven other Factory pilots','Independent layouts and seven other Factory controllers. Some share ancestry with School.'],
    ['helios','same opening over Helios Press','The reference pilot changes to Press. Eddyline still uses the frozen interception parameters.'],
    ['ablate','what matters in the opening','Compare removal of center pull, lead or the original pilot direction on matched starts.']
  ]){
    const {spec,games,step,base}=eddylineStudy(k)
    add('eddyline'+k,'Eddyline · '+title,'eddyline',k,'Eddyline',base,note,compact(spec,games,step))
  }
  polar('parhelionaim','Parhelion · release timing','parhelion','aim',parhelion,'Minus','Both',
    'Minus shifts the two release slots one tick earlier. Plus shifts them one tick later. Each uses 64 games with alternate frames.')
  polar('parhelionmove','Parhelion · steering variants','parhelion','move',parhelion,'Fast','Both',
    'This exploratory screen uses eight mirror opponents. Fast starts earlier and moves closer. Inspect both wins and losses.')
  polar('parhelionfirst','Parhelion · restoring mirror corrections on alternate frames','parhelion','first',parhelion,'Both','Linear',
    'Both applies movement and aim corrections. Compare Aim and Move separately against the original speed-seven pilot. Press uses a speed-two build.')
  for(const mode of ['native','settled']){
    const extended=parhelionAway('extended',mode,['Linear','Both','Press','Move','Aim'])
    add('parhelionextended'+mode,'Parhelion · longer sibling mirrors · '+mode,'parhelion','extended','Both','Linear',
      'Ten new starts in both seats per rival. The two cameras replay the same layouts with a 2,250-tick cap.',compact(extended.spec,extended.games))
    const p=parhelionAway('test',mode,['Linear','Both','Press','Move','Aim'])
    add('parheliontest'+mode,'Parhelion · sibling mirror screen · '+mode,'parhelion','test','Both','Linear',
      'Two starts for each of eight opponents, with each seat played. The two camera initializations share starts.',compact(p.spec,p.games))
    for(const [k,title] of [['trial','eight mirror peers'],['mirror','14 evolving mirrors']]){
      const a=azimuthAway(k,mode,['HeliosPress','Linear','Azimuth'])
      add('azimuth'+k+mode,'Azimuth · '+title+' in the sibling simulator · '+mode,'azimuth',k,'Linear','HeliosPress',
        'With alternate frames both speed-seven variants disable motion correction. Each start is replayed on the other camera.',compact(a.spec,a.games))
    }
  }
  polar('azimuthchallenge','Azimuth · shorter direct games against Press','azimuth','challenge',azimuth,'Azimuth','Linear',
    'Each pilot plays both seats of 160 starts across five full-rate settings. This panel ends at 1,500 ticks. It uses different starts and layouts from the longer direct panel.')
  for(const [k,title,after,note] of [
    ['corecheck','larger forest on two withheld Auto Trappers','Vesper','The 5,308-game training run yielded 454 decisions. All strategies get the same 96 games each. Vesper here is Vesper Core.'],
    ['first','two additional Auto Trappers','Vesper','A late decision forest learned from 44 eligible groups. Compare Camera for a simple timing rule.'],
    ['fixed','timing, health and spacing rules','Risk','Eight fixed choices on the same two rivals with fresh starts. All strategies use the same Juno Linear pilot.'],
    ['other','twelve new Auto Trapper variants','Vesper','Each rival descends from one of two lines excluded from training. The schedule mixes regular, burst and candidate-only loss.']
  ])polar('vesper'+k,'Vesper · '+title,'vesper',k,vesper,after,'Linear',note)
  polar('briarmainscan','Briar · ranking after 19,200 training games','briar','mainscan',briar,'Rank','Strand',
    'Three initializations per architecture. Each model sees eight Trapper variants and three conditions. Compare Rank with MemoryRank, PlainRank, Range and Track for simpler controls.')
  for(const [k,title,after,note] of [
    ['open','48 stock classes across nine settings','Juno','Six paired starts per class and setting, including two schedules that delay the candidate alone.'],
    ['league','48 evolving opponents at full rate','Juno','Eight paired starts per rival on each of five layouts and physics settings. Each opponent gets the same weight.'],
    ['altered','48 generated variants','Juno','Four new variants of each of twelve classes, including five Trapper classes. Six paired starts per condition and opponent.'],
    ['control','movement and aim ablations','Juno','The generated opponents return on separate starts. Compare JunoTraps and JunoAim with the combined response and Press.'],
    ['classic','48 stock classes at full rate','Juno','Eight starts per class and setting. Five layouts and physics profiles, with both seats played.'],
    ['duel','five evolving Auto Trappers','Juno','Each strategy plays 2,640 games across 22 settings. Compare Late and Juno for the trade between wins and losses.'],
    ['traps','24 Trapper variants','Juno','Four classes, six variants per class and nine camera and arena combinations.'],
    ['steady','full-rate Gunner Trappers','JunoLinear','Sixteen variants on five ordinary camera settings. JunoFull applies its forecast on full-rate frames.'],
    ['gunner','delayed Gunner Trappers','JunoLinear','Sixteen variants and seventeen timing conditions, including delay applied only to the candidate.']
  ])polar('juno'+k,'Juno · '+title,'juno',k,juno,after,'HeliosPress',note)
  polar('quasarunseen','Quasar · twelve mirror opponents and four timing shifts','quasar','unseen',quasar,'Double','Press',
    'The opponents were excluded from training. Compare the recurrent value estimate to fixed pressure, Monte Carlo and Strand across identical starts.')
  polar('vegachange','Vega · changing the forecast gate','vega','change',vega,'VegaWide','VegaStrand',
    'Forty variants on 15 timing settings. Compare the use of the forecast on a wider range of opponents and release times.')
  for(const [k,title] of [['ordinary','full rate'],['gaps','irregular timing']])
    polar('vega'+k,'Vega · 48 evolving rivals at '+title,'vega',k,vega,'VegaStrand','Vega',
      'Five builds face eight paired starts per opponent and condition. Compare scores, draws and losses together.')
  for(const k of ['first','evolved','direct']){
    const [title,desc]={
      first:['eight strong mirror pilots','Both seats of three layouts per rival on arena and clean. The five players include speed-two, speed-five and speed-seven builds.'],
      evolved:['14 evolving Spread Shots','Both seats of two layouts per rival on arena and clean. Compare the draw and loss counts as well as the score.'],
      direct:['long head-to-head games','Each player faces both itself and the other player for up to 3,000 ticks. Filter by opponent for the direct matchup.']
    }[k]
    polar('azimuth'+k,'Azimuth · '+title,'azimuth',k,azimuth,'Linear','HeliosPress',desc)
  }
  for(const [k,title,after,note] of [
    ['shift','only the candidate misses frames','Joint','Seven evolving rivals on three one-sided timing settings. This is a transfer test for the model fitted on symmetric games.'],
    ['first','seven opponents excluded from fitting','Mean','Each method uses the same 726 training games, with an independent pair of initializations. The scalar Mean model has fewer parameters.'],
    ['regular','24 new variants at full rate','Joint','Eight variants each of Hybrid, Skimmer and Annihilator on two settings. Both seats are played.'],
    ['other','21 mutations of seven reserved training lines','Joint','Three mutations of each rival on ordinary arena and shared burst loss. Both seats share a layout.'],
    ['fixed','ten fixed responses on training opponents','Dodge','Fresh arena and burst openings on the six training opponents. The chosen option is fixed at every opportunity.'],
    ['actions','risk tolerance and intervention frequency','Cautious','Once takes the first nonzero correction. First acts only at the first opportunity. Risk doubles the cost of losing.'],
    ['safe','48 classes on two camera settings','Dodge','Two fixed options use the same detector. Compare outcome changes and surviving draws in both seats.']
  ])polar('eclipse'+k,'Eclipse · '+title,'eclipse',k,eclipse,after,'Press',note)
  for(const mode of ['native','settled']){
    const j=junoAway('replay',mode,['HeliosPress','Juno','JunoLate'])
    add('junoreplay'+mode,'Juno · extended Trapper replay · '+mode,'juno','replay','Juno','HeliosPress',
      'The sibling simulator runs 24 starts in both seats against ten opponents. The two camera conventions share layouts and do not provide independent evidence.',compact(j.spec,j.games))
    const h=heliosAway('duel',mode,['Strand','HeliosPress','HeliosMonte','HeliosFive'])
    add('heliosduel'+mode,'Helios · long mirrors on the sibling simulator · '+mode,'helios','duel','HeliosPress','Strand',
      'Six Spread Shot rivals, 24 layouts each, both seats and 3,000 ticks. The two cameras use identical starts.',compact(h.spec,h.games))
  }
  polar('junolate','Juno · closing after tick 600','juno','late',juno,'JunoLate','HeliosPress',
    'Eight starts and both seats against five evolving Auto Trappers in five settings. Late turns draws into both wins and losses. Two settings restrict only the candidate.')
  for(const [k,title] of [['evolve','eight odd offsets'],['late','seven even offsets']])
    polar('vega'+k,'Vega · 48 evolving opponents on '+title,'vega',k,vega,'Vega','Shield',
      'Five starts in both seats per rival per setting. Vega and Shield use the same pilot. Compare Strand against VegaStrand for the other pilot.')
  for(const [k,title] of [['repeat','36 new variants of familiar classes'],['check','36 more variants on separate starts'],['unseen','32 pilots from eight other classes']])
    polar('lyra'+k,'Lyra · '+title,'lyra',k,lyra,'Cautious','Lumen',
      'Five irregular timing conditions with four starts per rival, in both seats. Cautious and Lyra share a network. Their decision thresholds differ.')
  for(const mode of ['native','settled']){
    const {spec,games}=junoAway('trial',mode,['HeliosPress','Juno','JunoLate','JunoLinear','JunoHidden'])
    add('junotrial'+mode,'Juno · ten Trapper pilots in the sibling simulator · '+mode,'juno','trial','JunoLate','HeliosPress',
      'Five evolving Auto Trappers and five fixed classes. The two camera conventions use identical layouts, with four starts per pilot and both seats.',compact(spec,games))
  }
  for(const [k,title,after,note] of [
    ['evolved','48 evolving lines','Juno','One setting gives both pilots ordinary feedback. The other delays and drops frames for the candidate alone.'],
    ['sight','16 new Gunner Trapper pilots','JunoLinear','Four camera settings. Hidden changes aim only when the target is invisible. Linear uses the same base pilot with a constant-velocity forecast.'],
    ['heavy','five evolving Auto Trappers','JunoLate','Five camera settings, three layouts and both seats per cell. Late can close the distance after tick 600.'],
    ['components','five stock Trapper classes','Juno','Compare Traps and Aim separately with the combination. Gunner Trapper is the only class here that can trigger the adaptive aim override.']
  ])polar('juno'+k,'Juno · '+title,'juno',k,juno,after,'HeliosPress',note)
  for(const [k,title] of [['check','eight training rivals on new starts'],['hold','eight different rivals'],['adapt','14 evolving rivals']]){
    const {spec,games,step}=fjordSheet(k)
    add('fjord'+k,'Fjord · '+title,'fjord',k,'Fitted','Rapid5',
      'All 33 rules select measured continuations from the same game trees. Unprefixed learned policies use attention and GRU memory. Careful requires a larger predicted gain before changing movement. Count each simulated branch once.',compact(spec,games,step))
  }
  for(const [k,title,after,base,note] of [
    ['league','six one-sided delays','Cassini','HeliosPress','Fourteen evolving mirror pilots use ordinary controls. Control disables the Press response. Eight paired starts per cell.'],
    ['replication','six shared delays','Cassini','HeliosPress','The same fourteen mirror opponents play with symmetric timing. Compare the base and the movement alternatives on six paired starts per cell.'],
    ['queue','input replay under one-sided delay','Cassini','HeliosPress','Ten paired starts at each of six candidate-only delays. Raw removes the learned movement correction.'],
    ['both','input replay under shared delay','Cassini','HeliosPress','Ten paired starts per cell on six schedules. Both players face the same timing conditions.'],
    ['confirm','irregular feedback on nine other mirrors','GapsOuter','HeliosPress','Three delays affect the candidate alone. Burst affects both sides. Compare with Strand to check whether the gain over Press holds against an earlier pilot.'],
    ['uneven','interrupted camera pilot','GapsOuter','HeliosPress','Five evolving mirrors, three settings. GapsOuter plans a wider separation than Gaps.'],
    ['repeat','eight ticks of one-sided delay','Cassini','HeliosPress','Nine evolving mirrors outside the initial screen. The opponent gets full-rate feedback. Control removes the Press response.'],
    ['first','two one-sided delays','Cassini','HeliosPress','Movement search with different target distances on five evolving mirror pilots.'],
    ['paired','delays for both sides','Cassini','HeliosPress','Five mirrors. Raw disables learned input corrections. Simple restricts the search to constant movement.'],
    ['control','regular delivery control','Cassini','Plain','All four arms share the same base pilot. No movement change is expected on these short delays.']
  ])polar('cassini'+k,'Cassini · '+title,'cassini',k,cassini,after,base,note)
  polar('kepleranchor','Kepler · 17 offsets across 48 classes','kepler','anchor',phaseStudy,'Extended','Solis',
    'Each arm plays 6,528 games. Extended changes timing on more feeds than Solis. Both use a recurrent motion forecast.')
  polar('keplerhold','Kepler · even offsets on 48 evolving pilots','kepler','hold',phaseStudy,'Shield','Solis',
    'Seven settings and four starts in both seats per opponent. Shield weights the correction by forecast uncertainty.')
  polar('vegatiming','Vega · seven even offsets on 48 classes','vega','timing',vega,'Vega','Shield',
    'Both seats of five layouts per setting. Compare the two Strand arms separately to examine how the base pilot changes the effect.')
  for(const [k,title,after,base,note] of [
    ['shift','ten mutations of evolving Auto Trappers','Greedy','Range','The two source pilots were excluded from fitting. Range is a fixed action.'],
    ['repeat','six settings on fresh starts','Flat','Range','The same two opponents from the pilot return. Two settings restrict only the candidate.'],
    ['single','one intervention or many','Once','Joint','Once reverts to Strand after one change. First can change only the opening. Both use the same learned policy as Joint.'],
    ['pilot','single-decision policy improvement','Joint','Strand','Seven fits share 702 training games. Only two opponents are in this first comparison.'],
    ['switch','five evolving Auto Trappers','Late','Base','These eight fixed responses use the Zenith family. Late waits until tick 600 before closing on a recognized Auto Trapper.'],
    ['broader','20 generated Trapper pilots','Late','Base','Five variants of each of four classes on three camera settings. This uses the same eight responses as the five-opponent screen.']
  ])polar('rollout'+k,'Rollout · '+title,'rollout',k,rollout,after,base,note)
  for(const [k,title,after,base,note] of [
    ['typical','one Gunner Trapper on 21 settings','CinderLearn','CinderLinear','Every game uses the same stock opponent. Intervals measure variation over starts only.'],
    ['shift','twelve additional Gunner Trappers','CinderLearn','Zenith','Each policy faces identical seats and starts on four kinds of delayed or interrupted streams.'],
    ['change','when to correct aim','CinderHidden','CinderLearn','Four pilots on four settings. Hidden intervenes only when the target body is out of sight.'],
    ['regular','full-rate control','CinderFull','Zenith','Each pilot plays both seats of 80 layouts with full-rate feedback.'],
    ['pilot','online correction on four opponents','CinderLearn','Cinder','CinderLearn fits residual errors within each match. Cinder freezes the learned motion forecast.']
  ])polar('cinder'+k,'Cinder · '+title,'cinder',k,cinder,after,base,note)
  for(const [k,title] of [['leading','one-sided delay and jitter'],['newlines','regular cameras'],['probe','twelve familiar pilots'],['branches','forecast controls']])
    polar('zenith'+k,'Zenith · '+title,'zenith',k,zenith,'Zenith','HeliosPress',
      ['leading','newlines'].includes(k)?'The same 48 training lines with both seats on every start. Select individual camera settings to isolate timing effects.':
      'Twelve development pilots including recent specialists. Both selected policies use the same speed-two Spread Shot build.')
  for(const [k,title] of [['automatic','regular streams'],['reactions','shared delay and gaps'],['timing','candidate-only delay']])
    polar('zenith'+k,'Zenith · Auto Trappers on '+title,'zenith',k,zenith,'Range','ZenithPlain',
      'Five evolving Auto Trapper opponents on three layouts per setting in both seats. The fixed tactics change the response to recognized traps.')
  for(const mode of ['native','settled']){
    const {spec,games}=heliosAway('league',mode,['Strand','HeliosPress','HeliosMonte','HeliosFive'])
    add('heliosleague'+mode,'Helios · 48 evolving opponents in the sibling simulator · '+mode,'helios','league','HeliosPress','Strand',
      'Six starts per training line in both seats, up to 2,250 ticks. The companion camera test replays these layouts. Five also changes the build.',compact(spec,games))
  }
  for(const [k,title] of [['field','48 fixed classes'],['lines','40 evolving opponents']])
    polar('kepler'+k,'Kepler · '+title+' on ten offsets','kepler',k,kepler,'Kepler','Lumen',
      'Five layouts per cell with both seats. Compare Flat and Memory with Kepler to check the incremental effect of entity attention and recurrence.')
  for(const [k,title,after,base] of [
    ['regular','ordinary two-tick league control','Mixed','Lumen'],
    ['rivals','seven even delays on 48 evolving opponents','Mixed','Linear'],
    ['timing','seven even delays on 36 generated pilots','Extended','Bright'],
    ['older','ten odd delays on 36 generated pilots','Mixed','Linear'],
    ['olderleague','ten odd delays on 48 evolving opponents','Mixed','Linear'],
    ['standard','nine common settings on the evolving league','Shield','Lumen']
  ])polar('kepler'+k,'Kepler · '+title,'kepler',k,phaseStudy,after,base,
    'Four layouts per cell in both seats. Mixed trains on two camera schedules. Extended changes its activation rule. Shield limits corrections to selected delays.')
  polar('vegabroad','Vega · 48 classes on eight odd offsets','vega','broad',vega,'Vega','Shield',
    'Each arm plays 3,840 games. VegaStrand and Strand provide a second pair with a different pilot.')
  polar('aurigaslow','Auriga · twelve mirrors with interruptions','auriga','slow',auriga,'Auriga','Strand',
    'Eight altered Spread Shot builds and four reference policies on five irregular camera settings, 24 starts in both seats per cell.')
  polar('heliospreview','Helios · 18 opponents on ten settings','helios','preview',helios,'Helios','Strand',
    'Twelve classes and six strong mirrors on the primary simulator. Three settings restrict the candidate alone. Separate the two groups using the opponent filter.')
  for(const mode of ['native','settled']){
    const {spec,games}=heliosAway('field',mode,['Strand','HeliosPress','HeliosMonte','HeliosFive'])
    add('heliosfield'+mode,'Helios · 48 fixed classes in the sibling simulator · '+mode,'helios','field','HeliosPress','Strand',
      'The same 288 layouts appear in both camera tests. Each policy plays both seats, with up to 2,250 ticks. Press and Monte use the speed-two build.',compact(spec,games))
  }
  polar('keplerothers','Kepler · 24 pilots from eight other classes','kepler','others',kepler,'Kepler','Lumen',
    'Four starts in both seats per opponent and condition. Compare Flat, Pool, Attention, Memory and Kepler to isolate changes to the motion forecast.')
  polar('keplerdelay','Kepler · seven even-delay settings','kepler','delay',phaseStudy,'Mixed','Linear',
    'All 48 classes face the same five pilots. Linear enables even-delay correction with a basic forecast. Mixed uses recurrent attention and mixed training data.')
  polar('keplerclean','Kepler · ordinary two-tick settings','kepler','clean',phaseStudy,'Mixed','Lumen',
    'Test whether even-delay corrections carry a cost on ordinary two-tick streams. Each policy plays both seats of 960 layouts.')
  polar('briarcompare','Briar · four responses against 20 Trapper pilots','briar','compare',briar,'Track','Rank',
    'Track adjusts aim. Rank uses recurrent attention and paired opening preferences. Eight of these pilots appeared in an earlier development screen. Each policy plays both seats of 180 starts.')
  for(const [key,title] of [['transfer','seven additional Spread Shot pilots'],['leaders','five familiar opponents'],['ablate','movement and selector controls']]){
    const {spec,games}=coronaStudy(key)
    add('corona'+key,'Corona · '+title,'corona',key,'Corona','School',
      key==='ablate'?'Each policy uses the same Factory build. Compare Corona with noCover, noSpeed and constant to isolate escort tracking, speed information and the selector.':
      'Same Factory build on 14 camera and arena settings. Fixed uses one learned movement rule. Estrel was replayed later on the same starts. Restored combines Estrel movement and School aim.',compact(spec,games))
  }
  polar('heliospair','Helios · six mirror opponents','helios','pair',helios,'HeliosPress','Aster',
    'Aster uses the corrected aim boundary. Press adopts a fixed approach while Monte uses the learned ensemble. Compare within a setting to separate full-rate and delayed reactions.')
  polar('heliosaim','Helios · irregular camera aim','helios','aim',helios,'HeliosTree','Aster',
    'Twelve opponents play both seats. Only arenaLoss slows the candidate alone. Tree uses the learned timing distribution. Flat uses the original nominal wall.')
  polar('helioscadence','Helios · full-rate control','helios','cadence',helios,'HeliosAlways','Strand',
    'The gated candidates should match their respective base policies on this schedule. Always allows the irregular aim rule at full rate.')
  polar('heliosfive','Helios · fourteen evolving mirrors','helios','five',helios,'HeliosFive','AsterFive',
    'The build uses five projectile speed points. Silent disables irregular aim, while Passive disables the mirror responses.')
  polar('heliosother','Helios · early warning on twelve other classes','helios','other',helios,'HeliosWatchTree','HeliosTree',
    'The early warning suspends new aim corrections on partial evidence of a Spread Shot fan. Compare the same forecast with and without this warning.')
  polar('helioswatch','Helios · early warning on fourteen mirrors','helios','watch',helios,'HeliosWatchFive','HeliosFive',
    'Three starts in both seats per opponent for jitter, burst and arenaLoss. Five uses a faster build. Silent disables the irregular correction entirely.')
  for(const mode of ['native','settled']){
    const {spec,games}=heliosAway('trial',mode,['Strand','HeliosPress','HeliosMonte','Helios','HeliosFive'])
    add('heliostrial'+mode,'Helios · sibling simulator trial · '+mode,'helios','trial','HeliosPress','Strand',
      'This small check includes Corona and three strong mirrors. Native and settled share all starts. Both players receive alternate camera frames.',compact(spec,games))
  }
  for(const [k,title,after,base] of [
    ['first','four familiar Trappers','Rank','Strand'],['varied','eight additional pilots','Rank','Strand'],
    ['actions','ten fixed choices','Track','Strand'],['widecheck','eleven settings','Track','Rank'],
    ['safety','44 other classes','Rank','Strand']])
    polar('briar'+k,'Briar · '+title,'briar',k,briar,after,base,
      'The same speed-two base pilot runs in every game. Fixed actions still require a qualifying visible trap and a visible rival. Learned choices use the 448-game pilot collection.')
  polar('quasardirect','Quasar · five strong mirror opponents','quasar','direct',quasar,'Monte','Strand',
    'Five starts per opponent and setting, in both seats. Press is a fixed alternative. Draws are common, especially on full-rate streams.')
  polar('selenelargeduel','Selene · duel against six related pilots','selene','largeduel',seleneWide,'Layer','Lumen',
    'All pilots use speed five. Each meets Vortex, Lumen, Selene, Layer, Press and LayerPress in ten settings with odd timing offsets.')
  polar('seleneguard','Selene · regular and even-delay controls','selene','largeguard',seleneWide,'Layer','Lumen',
    'An unchanged result is expected. The mirror response should not activate on any of these 14 settings.')
  polar('aurigaleague','Auriga · 48 training lines across 14 settings','auriga','league',auriga,'Strand','Auriga',
    'Strand uses speed two. The other four pilots use speed five. Four starts per setting and opponent, with seat reversals.')
  polar('aurigagunner','Auriga · twelve Gunner Trapper variants','auriga','gunner',auriga,'Auriga','Simple',
    'Twelve starts per setting and opponent with seat reversal. Compare the learned response to Simple and Vortex. Results apply only to these Gunner Trappers.')
  polar('keplermatches','Kepler · 36 new pilots on odd delays','kepler','matches',kepler,'Kepler','Lumen',
    'Three alternate pilots per class, three layouts in both seats per condition. Flat, Pool, Memory, Attention and Kepler use the same training distribution.')
  for(const [k,title] of [['longlag','four long-delay settings'],['compound','ten timing settings']])
    polar('monsoon'+k,'Monsoon · '+title,'monsoon',k,matchedAim,'Locked','Adjust',
      'The comparison isolates the learned motion forecast from position correction. All policies meet the same rivals on both seats.')
  polar('asterwall','Aster · wall corrections across 48 classes','aster','wall',aster,'AsterMap','VegaWide',
    'Two starts per class and delay, both seats. The first two settings delay only the candidate. The last delays both players. Compare speed five with Vega and speed two with VegaWide.')
  polar('astermap','Aster · 48 evolving rivals','aster','map',aster,'AsterMap','VegaWide',
    'The opponent always gets every frame. Compare Rim and Map at the same speed to isolate the target boundary on top of the movement estimate.')
  polar('asterneutral','Aster · delivery controls','aster','neutral',aster,'AsterMap','VegaWide',
    'On full-rate, irregular and short-delay streams the corrections should stay off. The Five variants have the same build as Vega.')
  polar('quasarrepeat','Quasar · twelve other rivals','quasar','repeat',quasar,'Monte','Press',
    'Both seats of three starts per opponent and setting. Monte, Double and Advantage use the small collection. Press and Constant always choose one tactic. Guard retains the earlier timing.')
  polar('selenewings','Selene · seven rivals and five alternatives','selene','largewings',seleneWide,'Selene','Fixed',
    'Twenty starts in both seats per setting and opponent. Fixed keeps the scheduled wing. Straight centers the aim adjustment. The pilots share the same Vortex base.')
  polar('aurigachanges','Auriga · 48 additional opponents','auriga','changes',auriga,'Strand','Auriga',
    'Four variants of each of twelve classes. Every controller plays both seats of four new starts in each of fourteen conditions.')
  polar('asteredge','Aster · aiming near the map edge','aster','edge',aster,'AsterAim','VegaWide',
    'Three arena settings delay only the candidate. Both sides get the lag5 feed. Aim changes the target boundary alone, Rim changes the self forecast alone and Map changes both.')
  polar('asterpair','Aster · both builds with shared delays','aster','pair',aster,'AsterMap','VegaWide',
    'Compare the Five variants with Vega and the other variants with VegaWide. Both pilots receive the same delayed feeds against eight opponents.')
  polar('asterfirst','Aster · predicting movement during delay','aster','first',aster,'Aster','VegaWide',
    'The rival gets every frame. All corrections use the nominal wall. History removes command history and Damped replaces online learning with a fixed slowdown.')
  polar('asterboth','Aster · shared camera delay','aster','both',aster,'Aster','VegaWide',
    'Both players experience the same timing. Compare AsterFive with Vega at speed five and Aster with VegaWide at speed two.')
  polar('selenerivals','Selene · 14 evolving mirrors','selene','largerivals',seleneWide,'Selene','Lumen',
    'Twelve paired starts per opponent and setting. Selene uses Vortex as its pilot. Layer uses Lumen instead. The pressure variants also change movement.')
  polar('selenebroad','Selene · 48 evolving opponents','selene','largefield',seleneWide,'Layer','Lumen',
    'Four paired starts per opponent and timing. Layer preserves the Lumen response against non-mirrors. Compare the separate mirror-only study before interpreting the overall score.')
  polar('quasarclose','Quasar · ten tactics against twelve other pilots','quasar','close',quasar,'Press','Strand',
    'Compare single actions at the same decision points. Six games per seat and rival cover regular, half-rate and irregular feeds. These opponents are outside the Quasar training roster.')
  polar('aurigaoffsets','Auriga · ten delays on 48 classes','auriga','offsets',auriga,'Auriga','Vortex',
    'Four matched starts in both seats per class and delay. Simple uses the linear forecast. Locked uses the calibrated launch timing.')
  polar('pulsarconfirm','Guard · four fast opponents','pulsar','confirm',pulsar,'Guard','Strand',
    'Fourteen fresh paired starts for each rival and camera setting. In the first three settings both players get every frame. The largest gains come from sampled and half.')
  polar('quasarpilot','Quasar · six learned policies','quasar','pilot',quasar,'Monte','Guard',
    'Small development screen. All learned policies used the same 240 training games. Monte and Double use a recurrent model with object attention. Guard uses the earlier fixed movement rule.')
  polar('quasartactics','Quasar · ten fixed actions','quasar','tactics',quasar,'Press','Strand',
    'Each policy always chooses the indicated action when eligible. Guard and Nudge use Quasar timing here. Compare with the original Guard on the separate follow-up.')
  polar('lumenmirrors','Lumen · 14 evolving mirrors','lumen','mirrors',lumen,'Lumen','Straight',
    'Both players get the same delayed camera. Straight removes the learned forecast. Pinned leaves the original response in place on recognized mirrors.')
  polar('swashdeployed','Swash · twelve new mirrors','swash','deployed',swash,'Swash','Vortex',
    'All selectors run on Vortex with the same build. Each rival faces both seats of sixteen starts in each of four two-tick settings.')
  for(const [k,title] of [['transfer','eight new slow mirrors'],['counter','eight familiar slow mirrors'],['timing','two other camera settings']]){
    const {spec,games,step}=ternionStudy(k)
    add('ternion'+k,'Ternion · '+title,'ternion',k,'Bearing','Lumen',
      'Both pilots experience irregular camera timing. Bearing uses a fixed correction. Learned chooses from four actions using a fitted value model. All three candidates use speed five.',compact(spec,games,step))
  }
  polar('ternionroom','Ternion · only the bot misses frames','ternion','room',ternionRooms,'Bearing','Lumen',
    'Eight new slow mirrors receive every frame. Only the candidate has the arenaLoss or soloBurst handicap. Each setting has three starts per rival, played in both seats.')
  {
    const {spec,games}=vegaReplicas()
    // Preserve the original player IDs in the published study and its URLs.
    const players={},rows={}
    for(const id of Object.keys(games)){
      const key=id.replace(/Mac$/,'')
      players[key]=spec.players[id]
      rows[key]=games[id]
    }
    add('vegajoint','Vega · timing corrections on Mac and Linux','vega','joint','Vega','Shield',
      'Four settings against 48 evolving rivals. Unmarked arms ran on the Mac. Linux repeats use the identical policy and schedule on Dedalus. Compare each pair on the same platform. These repeats add no independent starts.',
      compact({...spec,players},rows))
  }
  polar('oriontest','Arena timing · short delays','orion','test',orion,'Strand','Vortex',
    'Only the candidate receives the two-tick camera and zero, one or two ticks of input delay. Eight opponents with two paired starts per cell.')
  for(const [k,title] of [['regular','full-rate camera'],['gaps','irregular camera'],['half','two-tick camera']])
    polar('auriga'+k,'Auriga · '+title,'auriga',k,auriga,'Strand','Auriga',
      'Six candidates face 48 fixed opponents. Strand changes the build. Simple and Auriga keep the speed-five pilot and differ in their forecasts.')
  polar('lumentransfer','Lumen · 48 new opponents','lumen','transfer',lumen,'Lumen','Straight',
    'Five paired starts for each rival and delay. Straight shares the timing rule with Lumen and removes the learned forecast. Both players have the same delay.')
  polar('lumencontrols','Lumen · control settings','lumen','controls',lumen,'Lumen','Auriga',
    'Twelve rivals and fifteen camera settings. These settings test whether the timing correction changes behavior outside its intended range.')
  polar('ploverwatch','Cirrus · 48 fixed opponents','plover','watch',cirrus,'Cirrus','Early',
    'Ten camera settings. Compare Cirrus and Early for the tracking change with the same timing rule or Early and Vortex for the timing change alone.')
  for(const [k,title] of [['durable','slower mirrors'],['mobile','faster mirrors']])
    polar('swash'+k,'Swash · '+title,'swash',k,swash,'Swash','Dual5',
      'Six new opponents and four two-tick feeds. Each cell has 22 paired starts. The four learned selectors share the same frozen Dual5 pilot.')
  polar('swashchange','Swash · evolving mirrors','swash','change',swash,'Swash','Vortex',
    'The learned selector now operates over Vortex. Sixteen paired starts per cell on mirror opponents used in development.')
  polar('pulsarold','Pulsar · two familiar mirrors','pulsar','old',pulsar,'Guard','Strand',
    'Movement screen with three starts per rival and setting. Both sides get the same camera timing. The options share a durable build.')
  for(const [k,what] of [['lead','48 evolving rivals'],['fixed','48 fixed classes']])
    polar('orion'+k,'Bot-only delay · '+what,'orion',k,orion,'VegaWide','Shield',
      'The rival always gets full-rate play. The candidate sees every frame without delay or every other frame with five or eight ticks of extra input delay. Two paired starts per cell. VegaWide changes the build and the aim logic. Compare Vega with Shield for the speed-five build.')
  polar('oriondropped','Dropped bot frames · eight opponents','orion','dropped',orion,'Lyra','Lumen',
    'Only the candidate experiences missing frames. Each arm plays both sides of six starts in each of three conditions. The arenaLoss setting matches the added delay and loss in the Lyra rooms.')
  {
    const {spec,games,step}=closingStudy()
    add('argosclosing','Argos · late pressure','argos','closing','Closing','Lumen',
      'The rule can first change movement at tick 1,320. Slow, Heavy and Auriga were absent from this fit. A and B are two separate standard starts in each cycle.',compact(spec,games,step))
  }
  polar('lumencompare','Lumen · 33 new variants','lumen','compare',lumen,'Motion','Wide',
    'Ten delayed feeds. Wide uses the expanded timing rule. Motion adds the learned forecast. Fast lengthens the lead.')
  for(const [k,title] of [['shifted','four classes outside the fit'],['shortlag','three short delays']])
    polar('monsoon'+k,'Monsoon · '+title,'monsoon',k,matchedAim,'Locked','Adjust',
      'Compare Locked and Adjust to measure the forecast with position correction held fixed. Compare Learned and Exact for the same test without correction.')
  for(const [k,title] of [['spacing','four two-tick feeds'],['pressure','nine uneven and two-tick feeds']])
    polar('undertowtwo'+k,'Echo · '+title,'undertow2',k,echoLarge,'Echo','Linear',
      'Twelve new Gunner Trapper variants. Echo and Linear use the same movement. Joint changes movement too.')
  polar('orionfirst','Arena timing · only the bot is delayed','orion','first',orion,'VegaWide','Lumen',
    'Eight rivals act every tick with no extra delay. The candidate gets full-rate frames or every second frame with five or eight ticks of input delay. Filter by condition to see the effect of the handicap. All opponents are simulated.')
  for(const [k,title] of [['matched','larger fit on eight familiar classes'],['other','eight other classes'],['trial','smaller fit on eight familiar classes']])
    polar('lyra'+k,'Lyra · '+title,'lyra',k,lyra,'Lyra','Lumen',
      'All six objectives and architectures use a common set of simulated decisions at each data scale. Net, Blend and Tree use a fixed response. The opponents are new variants. Trial and matched have separate starts, so compare the architectures within each panel.')
  for(const k of ['gaps','full']){
    const {spec,games}=lyraScreen(k)
    add('lyra'+k,'Lyra · '+(k==='gaps'?'uneven':'full-rate')+' aim screen','lyra',k,'Blend','Keep',
      'Development screen against twelve fixed classes. Keep preserves the pilot. The alternatives use fixed corrections, including on full-rate feeds. The later decision policies require gaps before changing a command.',compact(spec,games))
  }
  for(const [k,title,a,b] of [['first','combining two forecasts','Vega','Shield'],['choice','correction range','VegaWide','VegaStrand'],
    ['speed','twelve fixed classes','VegaStrand','Vega'],['peers','fourteen evolving mirrors','VegaStrand','Vega']])
    polar('vega'+k,'Vega · '+title,'vega',k,vega,a,b,
      'Vega uses speed five. VegaStrand, VegaWide and VegaFull use speed two and different timing gates. Comparing across builds also changes the underlying controller. Check individual settings before pooling.')
  for(const [k,title,a] of [['early','approach screen','Nudge'],['cover','projected cover','Uncovered'],
    ['other','ten additional mirrors','Nudge'],['harder','three leading rivals','Guard']])
    polar('pulsar'+k,'Pulsar · '+title,'pulsar',k,pulsar,a,'Strand',
      'The pilot changes movement only with a visible, sufficiently fast Spread Shot signature. Guard and Nudge account for cover. Uncovered and Bare remove that part of Guard and Nudge respectively. These are small development comparisons.')
  polar('lumenfield','Lumen · ten delays on 48 classes','lumen','field',lumen,'Lumen','Auriga',
    'Five paired starts per cell. Straight removes the learned forecast and retains the timing rule. Both players get the same delay.')
  polar('strandfactory','Strand · evolved Factory pilots','strand','factory',strand,'Strand','Vortex',
    'All fourteen historical settings against the Factory specialists in the training roster. One and Two have different speed and durability.')
  polar('strandtransfer','Strand · 30 more two-tick opponents','strand','transfer',strand,'Strand','Lagoon',
    'Five variants of each of six classes on four regular two-tick settings. The comparison with Lagoon isolates the tracking change.')
  polar('kelpcompare','Kelp · ten learning rules','kelp','compare',kelp,'MeanSafe','Vortex',
    'Eight classes with three fresh variants each on six settings. The reference is Vortex. Compare the mean and sum variants or select Large to inspect the alternative training rule.')
  polar('cirrusshiftjoin','Cirrus · 24 more opponents','plover','shiftjoin',cirrus,'Cirrus','Vortex',
    'Four variants of each of six classes, ten odd delays and five paired starts per cell. High enables a later movement correction.')
  polar('undertowtwopursuit','Echo · pursuing Gunner Trappers','undertow2','pursuit',echoLarge,'Echo','Linear',
    'Five irregular settings against a reference and nine mutations with forty paired starts per cell. Compare Echo and Linear to isolate the learned displacement model. Joint and Weave change movement as well.')
  polar('strandmirrors','Strand · five Spread Shot rivals','strand','mirrors',strand,'Strand','Vortex',
    'Twelve paired starts on each of fourteen settings. Two has the same stats as Strand without the movement and tracking changes. Compare them to separate build and control effects.')
  polar('strandother','Strand · 48 evolving opponents','strand','other',strand,'Strand','Vortex',
    'Five paired starts for each opponent and setting. The roster comes from the training league. Strand and Lagoon had identical win, loss and draw counts.')
  {
    const {spec,games,step}=argosStudy()
    add('argos','Argos · closing against Spread Shot','argos','test','Argos','Lumen',
      'Two of the six opponents appeared in training. A and B mark the two standard positions in the four-setting schedule. Each paired start appears once. Timing replays and redundant controls are excluded.',compact(spec,games,step))
  }
  polar('foilbalance','Foil · familiar opponents on new starts','foil','balance',foil,'Forest','Gyre5',
    'Twenty-two paired starts per opponent and setting. Speed uses the estimated opposing speed. Forest selects an opening from camera features.')
  polar('vortexsteady','Vortex · full-rate follow-up','gannet','steady',fullrate,'Forest','Vortex',
    'Five full-rate settings and four opponents. Each player faces the same twenty-four paired starts per cell.')
  polar('vortexlong','Vortex · two-minute matches','gannet','long',vortex,'Vortex','Rapid5',
    'The time limit doubles to 3,000 ticks. All five opponents and fourteen settings have ten paired starts each. Dual5 matches the Vortex aggregate here.')
  polar('keplerunsampled','Shield · 48 evolving opponents','kepler','unsampled',phaseStudy,'Shield','Lumen',
    'Three other delayed settings against evolving league pilots. Shield applies an uncertainty-weighted forecast only at longer even offsets. Solis uses the same gate without weighting.')
  polar('keplerforeign','Kepler · 40 evolving opponents','kepler','foreign',kepler,'Kepler','Lumen',
    'Three starts per cell and both seats on five odd offsets. The roster excludes all opponent checkpoints used for the matched fit, its diagnostics or extra training.')
  polar('lumenrivals','Lumen · ten odd delays','lumen','rivals',lumen,'Lumen','Auriga',
    'Five paired starts per condition on 48 evolving league pilots. Straight extends the same rule with linear tracking. Compare it with Lumen to isolate learned forecasting.')
  polar('strandgeneral','Strand · 48 altered pilots','strand','general',strand,'Strand','Vortex',
    'Four variants per class across twelve classes and all fourteen ordinary settings. Two uses the same speed-two build without Lagoon movement or Halo tracking.')
  for(const [k,title] of [['leaders','three leaders'],['transfer','eight additional opponents'],['ablate','reverting changes']]){
    const {spec,games}=estrelStudy(k)
    add('estrel'+k,'Estrel · '+title,'estrel',k,k==='ablate'?'BaseAim':'Estrel','School',
      'A Factory challenger against Spread Shot. Both players have the same build across all settings within a comparison. BaseAim restores the earlier aim while retaining the new movement. The ablation is exploratory.',compact(spec,games))
  }
  polar('ternguard','Tern · specialist controls','tern','guard',tern,'Tern','Vortex',
    'Four reference opponents and ten odd delays. Petrel and Tern preserved all win, draw and loss results on these paired starts.')
  polar('keplerrecheck','Kepler · 36 altered opponents','kepler','recheck',kepler,'Kepler','Lumen',
    'Three new variants per class, five delayed feeds and two starts per cell. Neither the forecast fit nor the diagnostic collection used these opponent checkpoints. Conservative downweights uncertain predictions.')
  polar('keplerbroader','Solis · 48 fixed classes','kepler','broader',phaseStudy,'Solis','Lumen',
    'Three longer even delays. Solis retains Lumen and adds Mixed at inferred even offsets of 6 through 12. Shield reduces the correction when the forecast predicts higher lateral error.')
  polar('kepleroptical','Kepler · longer even delays','kepler','optical',phaseStudy,'Extended','Lumen',
    'Ten development opponents on three long even delays. Mixed adds regular training to the attention and memory forecast. Extended also overrides the earlier narrow correction. Compare with ordinary delivery separately.')
  polar('keplerroutine','Kepler · ordinary two-tick delivery','kepler','routine',phaseStudy,'Lunar','Lumen',
    'A negative control on the same ten opponents with fresh starts. Extending the original timing rule to short offsets can harm performance. This panel motivated the restricted Solis candidate.')
  polar('keplerscreen','Kepler · attention and memory','kepler','screen',kepler,'Kepler','Lumen',
    'Five forecast models trained on the same 2,880 games. All use camera history. Only Memory and Kepler use a GRU. Flat sees no object tokens. Pool uses a uniform average. Compare against Lumen or the linear control Straight.')
  polar('keplerblend','Kepler · estimating forecast error','kepler','blend',kepler,'Conservative','Lumen',
    'A development screen on eight other classes. Conservative reduces the weight on the learned forecast when it predicts greater error. Partial uses a constant blend. Whole widens the correction to narrow silhouettes.')
  for(const [k,title] of [['preview','48 evolving pilots'],['broader','48 fixed classes']])
    polar('lumen'+k,'Lumen · '+title,'lumen',k,lumen,'Lumen','Auriga',
      'Four delayed two-tick settings. Each opponent gets two starts per setting and both seats. The interval here resamples starts within each cell. See the Lumen notes for the wider interval from resampling entire opponents.')
  {
    const {spec,games,step}=seleneStudy()
    add('seleneduel','Selene · direct games against Lumen','selene','duel','Layer','Selene',
      'A small direct contest with two starts per setting and both seats. Selene changes aim over Vortex. Layer makes the same change over Lumen. Press adds pressure movement to Selene. Each plays against Lumen.',compact(spec,games,step))
  }
  for(const [key,title] of [['repeat','new starts'],['transfer','four other Factories'],['lighter','speed one']]){
    const {base,spec,games,step}=coveStudy(key)
    add('cove'+key,'Cove · '+title,'cove',key,'Cove',base,
      'Cove learns from recent progress while chasing Factory. Forecast changes aim instead. All players use the same fixed build within each comparison. The three tests use separate starts.',compact(spec,games,step))
  }
  for(const [key,title] of [['standard','ordinary feed'],['varied','irregular delivery'],['half','two-tick feed']])
    polar('strand'+key,'Strand · 48 classes · '+title,'strand',key,strand,'Strand','Vortex',
      'Eight paired layouts for each fixed opponent and setting. Strand combines the speed-two build and Lagoon movement with Halo tracking. Compare against Lagoon to isolate tracking or against Two to isolate the combined changes.')
  for(const [key,title] of [['changed','48 altered pilots'],['leaguepeers','14 evolving mirrors'],['mirrors','eight fixed mirrors']])
    polar('gannet'+key,'Gannet · '+title,'gannet',key,gannet,'Neural','Rapid5',
      'The changed pilots cover twelve classes. The evolving mirrors play on fourteen feeds. The fixed mirrors play on five regular feeds. Neural includes a late movement decision while Pair leaves it out.')
  for(const [key,title] of [['control','even delay control'],['ordinary','ordinary control']])
    polar('tern'+key,'Tern · '+title,'tern',key,tern,'Tern','Vortex',
      'Outside its odd-delay gate Tern should leave Vortex alone. The even-delay panel includes Frozen, which can also change actions under even delays.')
  for(const [key,title] of [['separate','eight new builds'],['adapted','14 evolving mirrors'],['unchanged','other feeds']])
    polar('foil'+key,'Foil · '+title,'foil',key,foil,key==='unchanged'?'Linear':'Forest',key==='unchanged'?'Base5':'Gyre5',
      'Fixed speed-five build. Foil chooses between Base5 and Gyre5 using an early camera sequence. The irregular and two-tick comparison checks whether Linear leaves Base5 unchanged.')
  polar('lumenpeers','Lumen · four evolving mirrors','lumen','peers',lumen,'Lumen','Auriga',
    'Three delayed settings against four training pilots. Straight uses the same extended correction with a linear forecast. This early screen helped choose the controller.')
  for(const [k,title] of [['first','opening screen'],['adjust','timing and displacement']])
    polar('lumen'+k,'Lumen · '+title,'lumen',k,lumen,'Wide','Adjust',
      'Twelve selected classes and three odd delays. Wide extends the timing correction with a linear forecast. Motion adds learned displacement. Both keep the speed-five build.')
  for(const [k,title] of [['start','seven opponents'],['target','Gunner Trapper'],['counter','slow mirror defense']])
    polar('auriga'+k,'Auriga · '+title,'auriga',k,auriga,'Auriga','Vortex',
      'One speed-five build. Each controller uses only its own camera. The slow mirror panel uses irregular delivery. Dodge isolates the defensive response and Simple substitutes linear forecasts.')
  for(const mode of ['native','settled']){
    const {spec,games}=aurigaAway('field',mode,['Vortex','Auriga','Simple','Strand','Haven2','Halo'])
    add('aurigafield'+mode,'Auriga · 48 fixed classes · '+mode,'auriga','field','Auriga','Vortex',
      'Second simulator with eight starts per opponent in both seats. Native and settled cameras replay the same layouts. The result in one view cannot count as an independent replication in the other.',compact(spec,games))
  }
  for(const mode of ['native','settled']){
    const {spec,games}=aurigaAway('rivals',mode,['Vortex','Auriga','Simple','Strand','Haven2','Halo'])
    add('aurigarivals'+mode,'Auriga · 48 evolving opponents · '+mode,'auriga','rivals','Auriga','Vortex',
      'Second simulator with eight new starts per opponent and both seats. Native and settled cameras share layouts. Compare Haven 2 and Strand for the trade between wins and losses.',compact(spec,games))
  }
  for(const [k,title] of [['newactors','different opponents and settings'],['newstarts','new starts']]){
    const {spec,games,step}=towlineFit(k)
    add('towline'+k,'Towline · '+title,'towline',k,'Towline','Keep',
      'Six choices at two turns. Each result comes from the complete simulation of the selected path. Labels combine our build and the Factory rival. Flat is a network without individual escort inputs. Early and Late apply the recurrent policy at one turn only.',
      compact(spec,games,step))
  }
  for(const k of ['field','lines'])
    polar('tern'+k,'Tern · '+(k==='field'?'48 classes':'48 evolving opponents'),'tern',k,tern,'Tern','Vortex',
      'Both players see one camera frame every two ticks. The ten settings have different delays between observation and execution. Vortex, Frozen, Petrel and Tern all use the same build.')
  for(const mode of ['native','settled']){
    const {spec,games}=strandAway('challenge',mode,['Vortex','Strand','Lagoon','Halo','Haven2'])
    add('strandchallenge'+mode,'Strand · evolving opponents · '+mode,'strand','challenge','Strand','Vortex',
      'The second engine uses 48 pilots across nine classes from the development league. Eight layouts per pilot, both seats. Compare with the 48-class test separately. The two camera modes reuse the same starts.',
      compact(spec,games))
  }
  for(const [k,title] of [['outsiders','34 other league pilots'],['insiders','14 league mirrors']])
    polar('vortex'+k,'Vortex · '+title,'gannet',k,vortex,'Vortex','Haven2',
      'Fourteen delivery settings per opponent. The opponents come from the original 48 development lines following the second epoch. Each pilot gets equal weight.')
  for(const [k,title] of [['hard','36 changed pilots'],['league','34 evolving opponents']])
    polar('gannet'+k,'Neural · '+title,'gannet',k,gannet,'Neural','Pair',
      'Compare the learned late adjustment with the same fixed build. Each row uses both seats of a matched layout. The league panel excludes Spread Shot mirrors.')
  polar('swashinitial','Swash · five changed opponents','swash','initial',swash,'Swash','Dual5',
    'Three starts per opponent and two-tick setting in both seats. This small screen runs each complete frozen policy in the simulator.')
  polar('swashcheck','Swash · full-rate and irregular controls','swash','check',swash,'Swash','Vortex',
    'Direct deployment inside Vortex. These delivery settings test for unintended changes outside the two-tick gate.')
  for(const [k,title] of [['unseen','two new feeds'],['confirm','nine held-out Gunner Trappers']]){
    const {spec,games,step}=undertowStudy(k)
    add('undertowtwo'+k,'Echo · '+title,'undertow2',k,'Echo','Vortex',
      'Echo forecasts movement from visible history, including when the opponent slips off camera. Linear uses constant velocity. This page resamples starts within each opponent and feed.',
      compact(spec,games,step))
  }
  for(const [k,title] of [['nexthalf','fresh starts'],['rivalhalf','twelve mirror builds'],['trainedhalf','evolving opponents']]){
    const {spec,games}=swashStudy(k)
    add('swash'+k,'Swash · '+title,'swash',k,k==='nexthalf'?'Swash':'FoldSwash','Dual5',
      'A single decision selects an already simulated Rapid 5 or Dual 5 continuation from an identical prefix. Fold policies were fit without that opponent. Fresh starts reuse familiar opponents. Each row is a matched comparison, with no extra game charged for replaying a decision.',
      compact(spec,games))
  }
  polar('gyrepairedcontrol','Dual 5 · timing controls','gyre','pairedcontrol',pairedGyre,'Dual5','Gyre5',
    'Full-rate and irregular feeds check that the two-tick change stays inactive when it should.')
  for(const [k,title,after,base] of [['fresh','six new slow builds'],['fixed','repeat starts'],['controls','other opponents'],
    ['cadence','regular delivery'],['scout','opening screen','Crawler','Self'],['confirm','confirmed counters','Tortoise','Self'],
    ['defense','response screen','Dodge'],['refine','response selection','Dodge']]){
    const {spec,games}=spindriftStudy(k)
    add('spindrift'+k,'Spindrift · '+title,'spindrift',k,after??'Spindrift',base??'Vortex',
      'Self is Vortex. Slow Spread Shot mirrors exploit irregular delivery. Spindrift changes movement only after observing slow projectiles and inconsistent timing. AssumeFast ablates the speed estimate in the response.',
      compact(spec,games))
  }
  for(const mode of ['native','settled']){
    const keys=['Vortex','Haven2','One','Two','Lagoon','Strand','Halo','Plover']
    const {spec,games}=strandAway('roster',mode,keys)
    add('strandroster'+mode,'Strand · 48 classes · '+mode,'strand','roster','Strand','Halo',
      'Second simulator. Halo and Strand use the same tracking change on two different builds. To isolate that change, compare Halo with Vortex or Strand with Lagoon. Both camera modes use the same layouts.',
      compact(spec,games))
  }
  polar('vortexgeneralize','Vortex · 48 changed opponents','gannet','generalize',vortex,'Vortex','Rapid5',
    'Three new variants of each of 16 classes on all 14 standard settings. No variant plays Spread Shot. Vortex and Neural have identical terminal records on this panel.')
  for(const [k,title] of [['delayed','irregular delivery'],['sampled','two-tick delivery']])
    polar('gannet'+k,'Neural · 48 classes, '+title,'gannet',k,gannet,'Neural','Pair',
      'Eight paired starts per opponent and setting. Comparing Neural with Pair isolates the learned late adjustment on the same build.')
  for(const [k,title] of [['wide','eight other classes'],['downlink','16 new variants']])
    polar('tern'+k,'Tern · '+title,'tern',k,tern,'Tern','Vortex',
      'The two-tick camera and control arrive with different delays. Compare Tern with Petrel to isolate the late intervention on a stable inferred offset.')
  polar('monsoonrepeat','Monsoon · 16 new opponents on odd delays','monsoon','repeat',monsoon,'Locked','Exact',
    'Five odd delays, five matched layouts per opponent and both seats. Locked is Monsoon. Both policies use the same timing rule. Locked adds a displacement correction and a learned motion forecast.')
  polar('monsoonmatched','Monsoon · motion and displacement','monsoon','matched',matchedAim,'Locked','Adjust',
    'All policies except Cirrus use the exact timing rule. Compare Exact against Adjust for self-motion correction alone. Brief and Learned use the two-frame and full-history models. AdjustBrief and Locked add displacement correction.')
  for(const [k,title] of [['transfer','16 changed opponents'],['outside','four other classes'],
    ['first','initial timing screen'],['control','even and irregular feeds'],['replay','three fixed opponents']])
    polar('monsoon'+k,'Monsoon · '+title,'monsoon',k,monsoon,k==='replay'?'Monsoon':'Locked','Cirrus',
      'Locked is the playable Monsoon controller. Exact restricts likely delivery times using observed releases. Locked adds a learned motion forecast and compensates for camera displacement. Compare against Exact to test their combined contribution.')
  for(const [k,title,actor,base] of [['repeat','ten familiar opponents','Lagoon','Vortex'],
    ['league','21 evolving opponents','Lagoon','Vortex'],['screen','speed and durability','Two','Vortex'],
    ['adapt','choosing the online correction','Press','Two']]){
    const {spec,games,step}=lagoon(k)
    add('lagoon'+k,'Lagoon · '+title,'lagoon',k,actor,base,
      'One and Two allocate one or two points to projectile speed. Lagoon adds learned tracking to Two. The screen and adaptation trials selected the policy. The evolving opponents are public training lines from the second epoch.',
      compact(spec,games,step))
  }
  polar('strandfirst','Strand · ten fixed pilots','strand','first',strand,'Lagoon','Vortex',
    'Three starts per opponent and setting in both seats. Two isolates the durable build, Lagoon adds the online correction and Strand also enables Halo. These opponents are a development subset.')
  for(const [k,name] of [['trial','Vortex'],['two','Two'],['cross','six other rivals'],['one','One'],['half','two-tick delivery']])
    polar('towline'+k,'Towline · Factory responses on '+name,'towline',k,towline,'Screen','Keep',
      'Twelve policies at the same speed. Each active policy makes the same two consecutive choices. Screen prioritizes escorts in close range. Keep is the unmodified pilot. Only the initial Vortex trial informed the menu of choices.')
  polar('terntransfer','Tern · 16 changed pilots','tern','transfer',tern,'Tern','Vortex',
    'Both seats of six layouts per opponent on each of the five odd delays. All four contenders use the same build. Frozen removes the later protections and Petrel retains them.')
  polar('vortexhalffive','Vortex · 48 classes, two-tick delivery','gannet','halffive',vortex,'Vortex','Haven2',
    'The fixed 48-class comparison with a regular two-tick camera on four layouts and timing settings. Five starts in both seats for each case. School and Haven 2 represent Factory and Spread Shot.')
  polar('gyreconfirm','Gyre · five held-out mirror opponents','gyre','trainconfirm',{trainconfirm:gyre('trainconfirm')},'Gyre','Windrose',
    'Twenty-four starts, both seats and fourteen camera settings per opponent. Stripped removes the learned movement adjustments while retaining the other settings selected in the same searches.')
  polar('gannetfixed','Neural · 48 full-rate opponents','gannet','fixed',gannet,'Neural','Rapid5',
    'The same eight layouts per cell and both seats for all six policies. Compare Neural against Pair to isolate the recurrent decision. Gannet uses the selective forest. Wait changes the warmup.')
  {
    const {spec,games}=rapidField()
    add('rapidfield','Rapid 5 · 48 classes, 14 settings','sundial','regular+uneven+two','Rapid5','Haven2',
      'Each of 48 classes has one fixed opponent. All three players face both seats of eight starts per setting. Rapid 5 trades two speed points for durability. Rapid 7 keeps the original speed. The interval resamples starts, keeping the roster fixed.',
      compact(spec,games))
  }
  for(const mode of ['native','settled']){
    const {spec,games}=cirrusAway('course',mode,['Vortex','Halo','Cirrus','Narrow'])
    add('plovercourse'+mode,'Cirrus · 50 opponents · '+mode,'plover','course','Cirrus','Vortex',
      'The second simulator plays each pairing in both seats. The two camera protocols share starts. Cirrus and Halo produced identical results and durations. Narrow uses a stricter visual check.',
      compact(spec,games))
  }
  polar('kelpfirst','Kelp · learning from better trajectories','kelp','first',kelp,'MeanSafe','Vortex',
    'Ten policies face eight opponents in six settings. The preference fits learn from alternative trajectories with identical starting conditions. This small screen informed which variants to test further.')
  for(const [k,title] of [['alone','School alone'],['compare','three Factory pilots'],['second','six other Factory pilots'],['half','two-tick control']])
    polar('shoal'+k,'Shoal · '+title,'shoal',k,shoal,'Lead','Vortex',
      'Six variants allow the Factory controller on full-rate feeds. Open changes only the activation rule. Lead also adjusts its timing. All seven players use the same build.')
  polar('vortextiming','Vortex · other mirror timings','gannet','timing',vortex,'Vortex','Pair',
    'All four controllers share a build and full-rate response. This control excludes the four steady two-tick feeds. Every policy produced identical terminal records in all 800 matched games.')
  polar('cirrusjoin','Cirrus · two independent corrections','plover','join',cirrus,'Cirrus','Vortex',
    'Compare the two changes separately with Early and Halo, then together with Cirrus. Narrow uses the extra size check. Twelve opponents across six classes, three starts per condition, both seats. This is a development screen.')
  for(const [k,title] of [['fixedfive','full-rate delivery'],['latefive','irregular delivery']])
    polar('vortex'+k,'Vortex · 48 classes, '+title,'gannet',k,vortex,'Vortex','Haven2',
      'Five starts in both seats against one opponent in each class at five settings. School represents Factory and Haven 2 represents Spread Shot. Draws count for half a point.')
  polar('vortex','Vortex · combining the specialists','gannet','combined',vortex,'Vortex','Rapid5',
    'Ten opponents, four conditions, two starts and both seats. Pair uses Arc and full-rate Gyre. Neural adds Luff. Core adds the two-tick response to Pair. Vortex adds both. These are initial development results.')
  polar('vortexdirect','Vortex · four strong pilots','gannet','direct',vortex,'Vortex','Rapid5',
    'Haven 2, Rapid 5, Armor and School face each policy on six starts per setting in both seats. Rapid 5 also plays itself. The score gain is concentrated on the four two-tick settings.')
  for(const [k,title] of [['showdown','eight related pilots'],['challenge','fourteen evolved pilots']])
    polar('vortex'+k,'Vortex · '+title,'gannet',k,vortex,'Vortex','Rapid5',
      'All opponents play Spread Shot with a two-tick camera. Core and Vortex use the same two-tick specialist. Compare Neural and Core to see whether the late movement rule explains the gain.')
  for(const [k,title] of [['scout','six alternatives'],['confirm','16 new variants'],['fixed','two fixed opponents'],
    ['simple','other camera feeds'],['guard','46 other classes'],['refine','three observed sizes'],['safety','46 other classes with the third-size rule']]){
    const actor=['refine','safety'].includes(k)?'Plover':'Halo'
    polar('plover'+k,actor+' · '+title,'plover',k,plover,actor,'Vortex',
      'Halo reopens a previously trained correction on a regular two-tick feed. Plover also requires a third size in the camera. No class or timing label is supplied. Both seats of each layout stay together.')
  }
  for(const [key,title,ids] of [
    ['nativeprobe','six alternatives',['Vortex','Halo','Momentum','Route','Aim','Step']],
    ['repeat','16 new variants',['Vortex','Halo']],
    ['refine','24 more variants',['Vortex','Halo','Plover']]
  ])for(const mode of ['native','settled']){
    const {spec,games}=ploverAway(key,mode,ids)
    add('plover'+key+mode,'Halo · '+title+' · '+mode,'plover',key,'Halo','Vortex',
      'Hunter and Predator in the second simulator. The native and settled cameras replay the same starts. Each arm has matching public starting coordinates.',
      compact(spec,games))
  }
  polar('ternturning','Early · three short delays','tern','turning',tern,'Early','Vortex',
    'Twelve opponents from four classes, two seats, twelve layouts per setting. Early permits a correction during late movement at an inferred offset of three or more.')
  for(const [k,title] of [['odd','odd offsets'],['unfamiliar','other delayed cameras'],['even','even offsets'],
    ['burst','bursts'],['irregular','irregular delivery'],['outside','other opponents']]){
    const {spec,games}=petrel(k)
    add('petrel'+k,'Petrel · '+title,'petrel',k,'Petrel','Vortex',
      'Petrel estimates the delay from the camera. It keeps the original decisions for mirror matches, Rocketeer and late movement. Frozen applies the Kittiwake correction without these protections. Both seats of each layout stay together.',
      compact(spec,games))
  }
  for(const [k,title] of [['timing','initial screen'],['opener','four fixed opponents']])
    polar('tern'+k,'Tern · '+title,'tern',k,tern,'Tern','Vortex',
      'All players have the same build. Petrel protects the late decision. Tern allows a correction at an inferred offset of seven or more and Early starts at three. These panels informed the choice of threshold.')
  polar('sunpowered','Rapid 5 · 28 variants of seven classes','sundial','powered',sunBuild,'Rapid5','Haven2',
    'Each player faced seven paired layouts per opponent in fourteen settings. Five and Seven have no learned Trim response. Compare their scores with Rapid5 and Rapid7 to isolate its effect at the same speed.')
  polar('vortexregular','Vortex · full-rate responses','gannet','regular',fullrate,'Forest','Vortex',
    'A small screen against four strong pilots. Forest and Linear use the early camera history to choose between the existing response and Orbit. Rival calibrates the forecast of incoming objects. Each arm keeps the same build.')
  for(const [k,title] of [['familiar','familiar classes'],['changed','other classes']])
    polar('luff'+k,'Luff · '+title,'luff',k,luffPanels,'Raw','Variable',
      'Three trained decisions share the same underlying pilot. Raw uses the neural model, Margin requires more confidence and Careful uses a selective forest. Each panel covers 24 variants of eight classes, six paired layouts and fourteen settings.')
  for(const [k,title] of [['classic','the original 48 classes'],['other','an alternate 48-class roster']])
    polar('sun'+k,'Sundial · '+title,'sundial',k,sundial,'Sundial','Haven2',
      'Three equal-speed builds face every class on eight paired starts per setting. Sundial combines the mirror response with a narrow timing correction. Variable isolates the change to the underlying pilot.')
  for(const [k,title] of [['quicker','familiar classes'],['extended','other classes']])
    polar('luff'+k,'Luff with Rapid 5 · '+title,'luff',k,luffPanels,'Neural','Rapid5',
      'Each panel has 24 opponents and 4,032 games per arm. Quick adds a learned forest. Protected restricts the same forest to narrower streams. Neural adds the recurrent policy with a margin.')
  polar('luffbroad','Luff · 48 classes at two speeds','luff','broad',luffPanels,'Quick','Rapid5',
    'Quick and Rapid5 use the slower build. Careful and Variable repeat the comparison at the original speed. Both versions of the forest decide once, after a sustained encounter.')
  polar('sunmirror','Sundial · mirror matches','sundial','mirror',sundial,'Sundial','Haven2',
    'Six Spread Shot pilots, sixteen layouts per opponent and setting. This panel includes the slower builds and all fourteen settings.')
  for(const [k,title] of [['lines','34 other opponents'],['peers','14 Spread Shot opponents']])
    polar('sun'+k,'Training league · '+title,'sundial',k,pressure,'Sundial','Haven2',
      'The training league after epoch two. Each opponent plays five new layouts per setting in both seats. These are development results. The two panels together cover 48 pilots across nine classes.')
  polar('sunfragile','Stout · 24 variants of six classes','sundial','fragile',sunBuild,'Stout','Haven2',
    'Four variants each of Annihilator, Hybrid, Rocketeer, Predator, Hunter and Sprayer. Stout and Six use the same underlying pilot as Swift and move points from projectile speed into body damage and health. This is a selected subset of the league.')
  for(const [k,title] of [['repeat','fresh starts'],['layout','two other layouts'],['newpilot','changed rivals']]){
    const {spec,games,step}=keelson(k)
    add('keelson'+k,'Keelson · '+title,'keelson',k,'Keelson','Vortex',
      'In a full-rate mirror, the learned forest may change course once. If it stays with Vortex, the two continuations are identical and share one simulation. The three panels combined added thirteen wins and thirteen losses.',
      compact(spec,games,step))
  }
  polar('vortexprotected','Vortex · timing controls','gannet','protected',fullrate,'Forest','Vortex',
    'The full-rate switch should leave other feeds unchanged. Both controls matched Vortex on all outcomes, durations and final health values across nine settings.')
  polar('gyregaps','Gyre · irregular camera qualification','gyre','traingaps',{traingaps:gyre('traingaps')},'Fixed1','Windrose',
    'Each entrant plays 600 pairs against five training rivals in five irregular camera settings. This panel selected Fixed1. The intervals do not account for selecting the best of multiple entries.')
  for(const [k,title] of [['main','two-tick cameras'],['shift','four other settings']]){
    const {config,games}=lowerSpeed(k)
    add('dualstats'+k,'Dual 4 · '+title,'estuary/low',k,'Dual4','Dual5',
      'Dual 4 moves one point from projectile speed to body damage. Every opponent gets equal weight here. The study also reports a separate average giving Factory, Spread Shot and the rest equal weight. See individual opponents for the tradeoff.',
      compact(config,games))
  }
  polar('trimcomponents','Trim · comparing four encoders','gannet','components',{components:largerTrim('components')},'Large','Vortex',
    'Every new network used the same 104,061 games. Large combines entity attention with GRU memory. MLP removes both. Monte trains on complete returns. The other versions use Double Q. This is an architecture screen.')
  polar('trimlikelihood','Trim · offline policy extraction','gannet','likelihood',{likelihood:largerTrim('likelihood')},'Ratio','Vortex',
    'Ratio subtracts the logits of the imitation model from the advantage-weighted actor. Limited uses the same networks with a margin. Both were selected for follow-up on the basis of this screen.')
  polar('trimquill','Ratio · 32 new variants','gannet','quill',{quill:largerTrim('quill')},'Ratio','Vortex',
    'Two new versions of each of sixteen classes play four new layouts in both seats under ten settings. Same learned pilot and decision times as Vortex, with only the Trim action selector replaced.')
  for(const mode of ['native','settled']){
    const {spec,games}=gannetAway('quill',mode,['Vortex','Ratio'])
    add('gannetquill'+mode,'Ratio · 50 opponents · '+mode,'gannet','quill','Ratio','Vortex',
      'Twelve layouts per opponent in the second simulator. Each opponent has equal weight. Native is the primary outcome and the settled camera repeats the starts for diagnosis.',compact(spec,games))
  }
  polar('trimlarger','Vortex · larger Trim training','gannet','larger',{larger:largerTrim('larger')},'Large','Vortex',
    'Large and Monte use 104,061 training games. Defer disables the movement correction. Margin raises the confidence required for Large to act. This is a small transfer screen with two starts per opponent and setting.')
  for(const [k,title] of [['repeat','eight changed opponents'],['fixed','original Penta Shot'],['ablate','three controls']]){
    const {spec,games,step}=lantern(k)
    add('lantern'+k,'Lantern · '+title,'lantern',k,'Lantern','Vortex',
      'Lantern waits 420 ticks before allowing the learned corrections against an apparent Penta Shot on a regular feed. The late release helped against the original pilot. The gain disappeared on the eight new variants.',compact(spec,games,step))
  }
  for(const [id,label,note] of [
    ['main','twenty new variants','Five classes, four new opponents per class, five new starts per setting. The sampled branch uses Drift. The burst branch can also use the learned timing model.'],
    ['shift','five delivery changes','Two starts per rival and setting. The slower connection exposed a drop. Inspect the settings separately.'],
    ['off','sixteen other classes','Two layouts per opponent and condition check for unintended changes outside the target classes.']
  ]){
    const {spec,games}=kittiwake(id)
    add('kittiwake'+id,'Kittiwake · '+label,'kittiwake','strict-'+id+'-rows','Kittiwake','Rapid5',
      note+' Both arms use the same Rapid 5 movement. These intervals resample layouts within each opponent and setting.',compact(spec,games))
  }
  polar('gyrehalves','Dual 5 · five Spread Shot opponents','gyre','halves',pairedGyre,'Dual5','Rapid5',
    'Both pilots spend five points on projectile speed. The camera delivers one frame every two ticks. Dual5 uses the winning fixed two-tick response after detecting a mirror. Dual7 and Rapid7 repeat the comparison with the faster build.')
  polar('stridefirst','Stride · holding actions for two ticks','stride','first',stride,'Even','Dual5',
    'Even and Odd give the two-tick specialist alternating camera frames. Motion and Aim take only part of its output. Continuous runs the movement law at full frequency. Two layouts per opponent and setting.')
  polar('stridecontrol','Stride · camera controls','stride','control',stride,'Even','Dual5',
    'On two-tick and irregular feeds the original pilot should retain control. All three arms returned identical results, health and durations.')
  polar('gyrehalf','Gyre · two-tick qualification','gyre','trainhalf',{trainhalf:gyre('trainhalf')},'Fixed0','Windrose',
    'Selection on five training pilots. Each of the ten contenders faces 24 starts per opponent and setting in both seats. Fixed0 won this round. Use the separate Dual 5 panels for transfer.')
  for(const [key,title,ids,after,note] of [
    ['expanded','Vortex · 50 opponents',['Rapid5','Haven2','Vortex'],'Vortex',
      'Three variants of each of sixteen classes plus School and Haven 2. Twelve new layouts per rival, both seats. Change the baseline to compare with Haven 2.'],
    ['mirrors','Dual 5 · larger mirror trial',['Rapid5','Dual5','Rapid7','Dual7'],'Dual5',
      'Eight opponents from the scout, now with twenty new layouts each. Compare Dual7 with Rapid7 to isolate the same change at speed seven.'],
    ['scout','Dual 5 · eight mirrors',['Rapid5','Dual5','Rapid7','Dual7'],'Dual5',
      'Three fresh layouts per Spread Shot opponent.'],
    ['evolved','Dual 5 · fourteen evolved mirrors',['Rapid5','Dual5'],'Dual5',
      'Fourteen Spread Shots from league training each play sixteen layouts.'],
    ['sibling','Vortex · 26 opponents',['Rapid5','Pair','Gannet','Neural','Vortex'],'Vortex',
      'Pair adds Arc and full-rate Gyre. Gannet and Neural add two versions of Luff. Vortex adds Dual’s two-tick response to Neural.'],
    ['flight','Gannet · 14 opponents',['Rapid5','Pair','Gannet','Neural','Wait','Haven2'],'Neural',
      'Pair adds Arc and full-rate Gyre. Gannet and Neural add two versions of Luff.']
  ])for(const mode of ['native','settled']){
    const {spec,games}=gannetAway(key,mode,ids)
    add('gannet'+key+mode,title+' · '+mode,'gannet',key,after,'Rapid5',
      note+' The second simulator delivers one frame every two ticks. Each opponent gets the same weight. Settled is a diagnostic on the native layouts.',
      compact(spec,games))
  }
  polar('gannetfirst','Gannet · twelve altered rivals','gannet','first',gannet,'Neural','Rapid5',
    'Pair combines Arc with full-rate Gyre. Neural, Cautious and Gannet add different late decisions from Luff. Wait also delays the Trim correction. Each uses the same speed-five build.')
  polar('gannetpeer','Gannet · four mirror rivals','gannet','peer',gannet,'Gannet','Pair',
    'Both Gannet and Free use the same forest for the late decision. Only Gannet suppresses it upon observing a Spread Shot fan. Each player faced 72 games.')
  polar('foilfirst','Foil · four new builds','foil','first',foil,'Forest','Gyre5',
    'Linear and Forest select between Gyre5 and Base5 when the camera first confirms a mirror. Four pilots outside the training panel. Three starts per condition and both seats.')
  polar('rapidchanged','Rapid 5 · alternate pilots in 48 classes','sundial','changed',rapid,'Rapid5','Haven2',
    'A second 48-class roster uses opening 1 in 46 classes, Haven 2 as Spread Shot and School as Factory. Each player sees both seats of seven starts per rival and setting. These are development opponents.')
  polar('rapidintense','Rapid 5 · 48 changed opponents','sundial','intense',rapid,'Rapid5','Five',
    'Three mutations per class across 16 selected classes. Compare Rapid5 to Five and Rapid7 to Variable to isolate steering at each speed. Both seats of five new starts in every setting.')
  polar('rapidhead','Rapid · six familiar opponents','sundial','head',rapid,'Rapid5','Haven2',
    'Eighteen starts per setting against five Spread Shot pilots and School. This includes self-play. All three players face the same layouts and the same six opponents.')
  polar('rapidfans','Rapid · twelve Penta Shot variants','sundial','fans',fanTrial,'Rapid5','Five',
    'Eight new layouts per opponent and setting. Compare Rapid5 to Five and Rapid7 to Variable to see how often the steering change converts draws into wins or losses.')
  polar('sixbuilds','Sundial · six combinations across 48 classes','sundial','sixbuilds',sunBuild,'Stout','Haven2',
    'Four layouts per class and setting. Swift, Six and Stout use the same steering correction with seven, six and five speed points. Inspect Sundial and Swift to isolate the effect of the correction at speed seven.')
  polar('shuffled','Sundial · six builds on an alternate roster','sundial','shuffled',sunBuild,'Stout','Haven2',
    'An alternate 48-class roster uses Volley as Spread Shot, School as Factory and opening zero in each other class. Four layouts per class and setting, both seats.')
  for(const [k,title,note] of [
    ['peers','four references','The same four reference opponents seen during league fitting, now on fresh starts and eight different settings. This includes self-play for the references.'],
    ['variants','thirteen new opponents','Twelve other cohort pilots and Osprey. The two Estuary evaluation panels are reported individually here. The separate combined estimate weights each panel equally.'],
    ['factory','six Factory opponents','Plain, Lead and Armor have the same speed-three build. All three produced identical terminal records. These games test whether the new build explains the gain.'],
    ['league','training matrix','The nine actors used for mixture selection. This is the training panel. Every line on this chart is a complete player, and the mixtures are evaluated separately.']
  ]){
    const {spec,games}=estuary(k)
    add('estuary'+k,'Estuary · '+title,'estuary',k,'Armor','Rapid5',note,compact(spec,games))
  }
  {
    const {spec,games}=haven()
    add('haven2','Haven 2 · alternate roster','sirocco','alternate+steady','Haven2','Windrose',
      'One alternate pilot per class across all 14 settings. Five starts per cell, both seats. The four settings with a regular two-tick camera are controls.',
      compact(spec,games))
  }
  for(const [k,title] of [['novel','five Rocketeer variants'],['repeat','original rival'],['stock','three stock openings'],['ablate','which changes helped?']]){
    const {spec,games,step}=arc(k)
    add('arc'+k,'Arc · '+title,'spindle/rock',k,'Arc','Rapid5',
      k==='ablate'?'Defense only avoids incoming tracks. Search only changes the direction of travel. Arc combines the two. All four actors keep the same aim.':
        'A camera-only change to Rapid 5 against Rocketeer. Arc estimates a direction to search from visible tracks when the opposing body is out of view. Both seats play each layout in 14 settings.',
      compact(spec,games,step))
  }
  for(const [k,title] of [['sibling','nine Rocketeers'],['other','eight other classes'],['repeat','twelve fresh Rocketeers']]){
    for(const mode of ['native','settled']){
      const {spec,games}=arcAway(k,mode)
      add('arc'+k+mode,'Arc · '+title+' · '+mode,'arc',k,'Arc','Rapid5',
        'Second simulator. Both camera modes reuse each layout. Count the native comparison once and use the settled camera as a diagnostic.',
        compact(spec,games))
    }
  }
  for(const [k,title] of [['repeat','Triplet across 14 settings'],['novel','five new Triplet variants'],['stock','three stock openings'],['control','ten other classes'],['ablate','tracking versus timed reversals']]){
    const ids=k==='ablate'?['Rapid5','Whorl','Timed']:['Rapid5','Whorl']
    const {spec,games,step}=rotation(k,ids,whorl)
    add('whorl'+k,'Whorl · '+title,'whorl',k,'Whorl',k==='ablate'?'Timed':'Rapid5',
      'Whorl can reverse direction when the incoming stream leads its current movement. Timed disables that feedback and retains the wall and time triggers. Both keep Rapid 5’s aim.',
      compact(spec,games,step))
  }
  for(const [key,label] of [['strict-confirm','six new Penta Shot variants'],['confirm','initial Penta Shot check']]){
    const {spec,games}=tack(key)
    add(key==='confirm'?'tackinitial':'tackdirected','Tack · '+label,'tack',key,'Tack','Rapid5',
      'Five removes the steering correction from Rapid 5. Tack changes that correction after detecting two pairs of objects near the opposing body. Intervals here resample within each opponent and setting. The separate study report resamples within each setting.',
      compact(spec,games))
  }
  polar('gearcross','Ballast · three speeds with or without Trim','ballast','crossoverelite',gear,'Trim4','Speed4',
    'The same 12 opponents play all seven builds in both seats and 14 settings. Four opponents use Spread Shot. Each opponent has the same weight. Trim here uses the earlier movement rule without the Rapid filter.')
  polar('fenderfield','Rapid 5 · early or late steering','ballast','fenderfield',fender,'Wait5','Rapid5',
    'Eight policies on 48 classes with School and Haven 2 replacing two of the original pilots. Wait5 and Wait6 wait 240 ticks before the steering correction becomes available. Rapid5 and Rapid6 need 72 ticks. Base5 and Base6 never add the correction.')
  for(const [k,title] of [['outside','twelve new variants'],['inside','ten additional settings'],['other','eight more classes']])
    polar('overlook'+k,'Overlook · '+title,'overlook',k,overlook,'Guard','Rapid5',
      'Three rules from the first screen. Guard changes only movement to avoid incoming tracks. Cover also searches and aims. Early limits that change to the period before the first sighting.')
  polar('overlookscreen','Overlook · searching outside the camera','overlook','screen',overlook,'Guard','Rapid5',
    'A development screen across six classes and four settings. Guard changes movement to avoid incoming objects. Direct follows the estimated direction. Cover combines both changes. All arms use the same 48 layouts and both seats.')
  polar('rapidfactories','Rapid 5 · six Factory opponents','sundial','factories',pressure,'Rapid5','Haven2',
    'Five opponents come from the training league after epoch two. The sixth is School. Five changes only the stat allocation of Haven2. Every setting uses both seats on 16 fresh layouts.')
  {
    const {spec,games,step}=fjord('dev')
    add('fjorddev','Fjord · two decisions per mirror','fjord','dev','Fitted','Rapid5',
      'A small pilot on new starts facing four training rivals. Fitted learns the later choice first. Joint optimizes both decisions together. Commit chooses once. Unprefixed fits combine entity attention with a GRU. Each score comes from a measured continuation.',
      compact(spec,games,step))
  }
  for(const [k,title] of [['opening','three stock openings'],['repeat','original rival'],['novel','five mutations'],['control','eight other classes']]){
    const {spec,games,step}=spindle(k)
    add('spindle'+k,'Spindle · '+title,'spindle',k,'Spindle','Rapid5',
      'An Auto Gunner specialist changes movement when the camera shows a distinctive pattern. Separate starts for each panel. Matches include both seats in 14 settings.',
      compact(spec,games,step))
  }
  for(const [k,base] of [['first','Rapid 5'],['second','Stout']])
    polar('refraction'+k,'Refraction · '+base+' pilot','refraction',k,optics,'Both','Pilot',
      'Small development screen. Own and Rival update separate travel estimates. Both updates the two estimates together. NoCarry switches off the first-step correction. The pilot keeps its original estimates.')
  for(const [k,base] of [['rapid','Rapid 5'],['stout','Stout']])
    polar('refraction'+k,'Refraction · '+base+' across eight rivals','refraction',k,optics,'Both','Pilot',
      'Twelve layouts in each full-rate setting. Own uses the equipped speed. Rival estimates the other speed from observed motion. Both combines the changes. NoCarry removes the first-step velocity correction.')
  polar('refractiongated','Refraction · timing control','refraction','gated',optics,'Both','Pilot',
    'Two-tick and irregular delivery should leave the calibration inactive. All 288 terminal records matched the original pilot.')
  polar('sunsensors','Sundial · 24 changed rivals','sundial','sensors',sundial,'Volley','Variable',
    'Six variants each of Hunter, Predator, Rocketeer and Sprayer on all fourteen settings. Compare Volley with Variable to isolate the additional camera response.')
  for(const k of ['radial','rapid']){
    const {spec,games,step,base}=spoke(k)
    add('spoke'+k,'Spoke · '+base+' vs Octo Tank','spoke',k,'Spoke',base,
      'The same frozen pilot and build, with a movement adjustment after tick 700 if the radial pattern is visible. Three fixed opponents and four mutations in all 14 settings. The two pilots have separate schedules.',
      compact(spec,games,step))
  }
  for(const [k,label] of [['burst','burst delivery'],['shift','eight other timings'],['off','other classes']])
    for(const id of ['rapid','variable']){
      const {spec,games}=tidepool(id,k)
      add('tidepool'+id+k,'Tidepool · '+spec.base+' · '+label,'tidepool',id+'-'+k,'Tidepool',spec.base,
        'Reef uses every timing correction it proposes. Tidepool checks observed release times before accepting a change. Each comparison uses the same pilot and build for all three policies. The viewer resamples starts within each timing and opponent.',
        compact(spec,games))
    }
  for(const [k,title,detail] of [
    ['dev','when to change course','Eight changed pilots on four settings.'],
    ['risk','Penta Shot rematch','Two Penta Shot policies crossed with two builds, eight new starts per setting and both seats.']
  ]){
    const {spec,games,step}=relay(k)
    add('relay'+k,'Relay · '+title,'relay',k,'Direct','Rapid',
      detail+' All rules share one speed-five build. Rapid accepts the first offer. Delay waits until tick 300. Unprefixed neural policies combine attention and a GRU. Scalar removes both. Objects keeps attention alone and Memory keeps the GRU alone. Each rule uses only the available prefix.',
      compact(spec,games,step))
  }
  for(const [k,arm,title,details] of [
    ['rematch','trained','independent replication','The same four familiar Spread Shot rivals on 40 new layouts per setting.'],
    ['players','held','14 other Spread Shot pilots','Fourteen pilots outside the four-opponent fit. Each played both seats of 28 new layouts per setting.'],
    ['breadth','wide','48-class roster','One opponent per class, 12 fresh starts per setting, in both seats. The 14 settings count equally.']
  ]){
    const {spec,games}=rematch(k)
    add('school'+k,'School · '+title,'school',k+'+'+arm,'School','Kitehawk',
      details+' All three Factory players face the same opponents and starts. Pursuit has the hand-selected response and School has its fitted parameters.',compact(spec,games))
  }
  for(const k of ['fresh','fixed']){
    const {spec,games}=council(k)
    add('council'+k,'Council · '+(k==='fresh'?'ten changed pilots':'eight new settings'),'council',k,'Council','Haven2',
      'All three pilots use the same Spread Shot build and begin with Haven2 commands for 32 ticks. Council can switch once. Relaxed lowers the margin. Equinox and Kestrel always take control after the shared prefix.',compact(spec,games))
  }
  for(const mode of ['native','settled']){
    const {spec,games}=transport('crossed',mode)
    const label=mode==='native'?'sibling replication':'settled replication'
    add('crossed'+mode,'Rapid 5 · '+label,'sundial','crossed-'+mode,'Rapid5','Haven2',
      'A second panel with 26 opponents and 18 fresh starts per opponent. This table counts each pilot equally. The report also gives each class equal weight. The two camera modes share starts.',
      compact(spec,games))
  }
  polar('rapidexchange','Rapid · Penta Shot builds and steering','sundial','exchange',fanTrial,'Rapid7','Variable',
    'Cross the two Penta Shot policies from the sibling replication with both of their builds on fresh primary-simulator starts. Compare Rapid7 to Variable or Rapid5 to Five for the effect of steering at fixed speed.')
  polar('luffshield','Luff · waiting for a stream','luff','shield',delayGate,'Guarded','Variable',
    'Eight opponents and six timing settings. Careful uses the tree. Gated adds the stream check. Guarded uses the recurrent model with that check. Inside always chooses the same tactic after the check.')
  polar('sunrematch','Sundial · five Spread Shot opponents','sundial','rematch',sundial,'Sundial','Haven2',
    'All five rivals share the same equipped build and many components. Sixteen fresh starts in each of 14 settings, in both seats. Includes each player against itself.')
  for(const [mode,label,note] of [
    ['native','sibling simulator','Native two-tick delivery is the primary transfer check.'],
    ['settled','settled camera','This diagnostic changes camera settlement on the same starting positions.']
  ]){
    const {spec,games}=transport('sibling',mode)
    add('rapid'+mode,'Rapid 5 · '+label,'sundial','sibling-'+mode,'Rapid5','Haven2',
      note+' Fourteen opponents. Rapid 5 trades two speed points for durability. Rapid 7 uses the same recurrent correction at the original speed.',
      compact(spec,games))
  }
  for(const [id,label,description] of [
    ['fixed','School and two peers','Three familiar Factory opponents under 14 camera settings.'],
    ['transfer','eight new opponents','Eight Factory pilots in eight settings absent from development.']
  ]){
    const {spec,games}=eddy(id)
    add('eddy'+id,'Eddy · '+label,'eddy',id,'Eddy','Variable',
      description+' The correction predicts future movement of the Factory and its escorts. The original controls are preserved when the cue is absent.',
      compact(spec,games))
  }
  polar('sunisolation','Sundial · 44 other classes','sundial','isolation',sundial,'Sundial','Haven2',
    'All 3,696 outcomes per controller were unchanged. The duration changed in two wins against Triplet and Sprayer.')
  polar('downbeatfirst','Downbeat · seven timing offsets','downbeat','first',downbeat,'Wait8','Rapid5',
    'Four Spread Shot opponents, three settings and two starts in both seats. Each Wait arm pauses for that many ticks exactly once after observing the rival fan and our own repeating cycle. The displayed arm led among the seven changes.')
  polar('downbeatsecond','Downbeat · timing with Gyre','downbeat','second',downbeat,'Wait4','Gyre',
    'The same four opponents and three settings with new starts and Gyre at the controls. Each Wait arm pauses for the indicated number of ticks and resynchronizes the pilot.')
  polar('downbeatcontrol','Downbeat · separating the timing changes','downbeat','control',downbeat,'Both8','Rapid5',
    'Three offsets on 96 games each. Pause interrupts the stream while retaining the original controller. Reset restarts the controller on a shifted prefix while holding the command down. Both applies the two changes together.')
  polar('downbeatlate','Downbeat · timing after tick 576','downbeat','late',downbeat,'Late4','Rapid5',
    'The pilot waits until tick 576 or later and requires 395 pixels of separation before pausing. Four opponents, three layouts and five fresh starts per cell in both seats.')
  polar('veerpilot','Veer · four movement corrections','veer','pilot',{pilot:veer('pilot')},'Memory0','Gyre',
    'Eight familiar pilots with five full-rate settings. Fixed learns offsets. Blind removes the rival speed estimate. Instant removes the recurrent state. Memory includes both. Each fit uses the same training schedule.')
  polar('veerhold','Veer · eight different opponents','veer','pilothold',{pilothold:veer('pilothold')},'Memory','Gyre',
    'Four new starts in both seats per rival and setting. Blind and Instant learned with an input or memory removed. NoSpeed and NoState remove the same information from the existing Memory model without retraining.')
  polar('gyreoffclass','Gyre · 48-class isolation test','gyre','offclass',gyreCross,'Gyre','Variable',
    'Four starts in both seats against each of 48 rivals in 14 settings. Gyre changes the response to an observed Spread Shot fan. The Spread Shot rival is Haven 2 and the Factory rival is School.')
  polar('gyregear','Gyre · six different mirror builds','gyre','regulargear',gyreCross,'Gyre','Variable',
    'Six unfamiliar Spread Shot opponents and five full-rate settings. Static was optimized independently. Stripped removes the learned correction from Gyre while retaining all its other parameters.')
  polar('gyreinterval','Gyre · timing isolation','gyre','interval',gyreCross,'Gyre','Variable',
    'On six different builds with irregular updates or two-tick delivery, the full-rate mirror controller should leave the original policy intact. Twelve starts in each of nine settings and both seats.')
  {
    const {spec,games}=crossfit()
    add('gyrepool','Gyre and Foil · twelve mirror builds','gyre','gearpool','Gyre5','Base5',
      'Four measured controllers without Trim. Each Fold entry selects one of the two speed-five continuations using a camera prefix and a model trained on the other eleven pilots. This reuses the same games. Intervals condition on the fitted choices and exclude refitting uncertainty.',
      compact(spec,games))
  }
  polar('sundialshort','Sundial · combining the specialists','sundial','short',sundial,'Sundial','Haven2',
    'Eight opponents and six settings, three starts each. The five controllers use identical builds. Gyre changes the mirror response, Volley tests a two-volley cue, and Sundial uses both.')
  polar('sundialspeed','Sundial · speed and durability','sundial','speed',sunBuild,'Rapid5','Haven2',
    'Seven and Five differ only in equipped stats. Rapid5 and Rapid7 add a gated movement rule learned from paired games. This early screen compares twelve opponents.')
  polar('yawlfield','Yawl · false activation check','yawl','field',yawlMore,'Forecast','Variable',
    'Forty-seven classes outside Auto 5. One win against Spread Shot changed to a loss. The control is Variable.')
  polar('yawlrepeat','Yawl · ten new Auto 5 pilots','yawl','repeat',yawlMore,'Forecast','Variable',
    'Forecast uses the fitted Auto 5 correction alone. The larger replication includes seven starts per setting, both seats and 14 camera conditions.')
  for(const [id,label] of [['fixed','two original pilots'],['fresh','ten changed opponents']]){
    const {spec,rows}=yawl(id)
    add('yawl'+id,'Yawl · '+label,'yawl',id,'Yawl','Variable',
      'The controller uses a fitted lead against Auto 5 and a movement correction against Streamliner. The two classes react differently. Variable is the frozen pilot.',
      compact(spec,rows))
  }
  for(const [stage,title] of [['train','delayed frames'],['trim','breaking a stalemate'],['knot','Spread Shot mirrors']]){
    const spec=expectile(stage,'repeat'),rows=checkGust(spec,read(expectilePath(stage,'repeat')))
    add('iqlrepeat'+stage,'IQL replication · '+title,'expectile',stage+'-repeat','IQL','DoubleQ',
      (stage==='knot'?'Both seats of five':'Both seats of six')+' starts per opponent and setting. Each actor uses the original training data. Ratio subtracts the behavior clone logits. Limited adds a margin for keeping the original command.',
      compact(spec,rows))
  }
  for(const [stage,title,note] of [
    ['train','delayed cameras','Gust under eight irregular camera settings. Align is a fixed timing correction.'],
    ['trim','breaking a stalemate','Trim at speed five on four changed pilots.'],
    ['knot','Spread Shot mirrors','Knot against six opponent builds. Both Clone and IQL left all commands unchanged.']
  ]){
    const spec=expectile(stage,'first'),rows=checkGust(spec,read(expectilePath(stage,'first')))
    add('iql'+stage,'IQL · '+title,'expectile',stage+'-first','IQL','DoubleQ',
      note+' All learners share the same data. Clone uses uniform weights, IQL weights by advantage, Ratio subtracts clone logits and Limited adds a fallback margin.',
      compact(spec,rows))
  }
  for(const [id,title,note] of [
    ['dev','four Factory pilots','The first four Factory pilots with fresh starts. Press, Chase and Dash are fixed steering rules.'],
    ['transfer','ten unfamiliar Factory pilots','Speed five against ten different Factory pilots in five new settings.']
  ]){
    const spec=skiff('skiff',id),rows=checkGust(spec,read(skiffPath('skiff',id)))
    add('skiff'+id,'Skiff · '+title,'skiff','skiff-'+id,'DoubleQ','Pilot',
      note+' DoubleQ selects a movement rule every 32 ticks. Greedy removes its fallback margin. Guarded increases the margin.',
      compact(spec,rows))
  }
  {
    const spec=knot('knot','dev'),rows=checkGust(spec,read(knotPath('knot','dev')))
    add('knotdev','Knot · measuring the other build','knot','dev','DoubleQ','Blind',
      'Two copies of the same model at speed 5. DoubleQ estimates the opposing speed from visible motion. Blind assumes level 5 for both the network and the movement forecast. Pilot keeps the original commands.',
      compact(spec,rows))
  }
  {
    const spec=knot('knot','transfer'),rows=checkGust(spec,read(knotPath('knot','transfer')))
    add('knottransfer','Knot · six unfamiliar pilots','knot','transfer','DoubleQ','Pilot',
      'The frozen speed estimate and learned movement face six different Spread Shot pilots, six new settings and a longer game. Blind fixes the incoming level to 5. Greedy removes the fallback margin.',
      compact(spec,rows))
  }
  for(const [stage,label,description] of [
    ['fresh','fresh starts','Four familiar Spread Shot pilots and three Factory controllers across twelve settings.'],
    ['altered','six new builds','Six different Spread Shot builds and controllers, all absent from the fit.'],
    ['ablate','pursuit ablation','Coast removes the pursuit term while retaining the other fitted parameters.']
  ]){
    const {spec,games,step}=school(stage)
    add('school'+stage,'School · '+label,'school',stage,'School',stage==='ablate'?'Coast':'Kitehawk',
      description,compact(spec,games,step))
  }
  {
    const spec=luff('dev','pilot'),p=read(path('luff','dev'))
    const {rows}=replayTandem(spec,p)
    const step=Object.keys(spec.bench).length*spec.conditions.length
    add('luffdev','Luff · breaking a stalemate','luff','dev','Paired','Pilot',
      'The late-game policy can intervene once after 384 ticks. Every option was played to the end. Pilot uses the unchanged Variable controller. These starts use eight familiar rivals.',
      compact(spec,rows,step))
  }
  {
    const {spec,games,step}=largeLuff()
    add('lufftransfer','Luff · twenty unfamiliar opponents','luff','transfer','LargeCareful','Pilot',
      'Each policy picks among the same measured continuations. Large labels the fits trained on 93,588 games. Careful is a selective regression forest. This panel helped select the new candidates. All arms share 640 layouts in both seats.',
      compact(spec,games,step))
  }
  polar('lufffresh','Luff · eight new opponents','luff','fresh',luffPanels,'Quick','Rapid5',
    'Small check on fresh layouts. Careful uses a selective forest and Margin and Raw use recurrent networks. All three change Variable late in a fight. Quick applies Careful to Rapid 5. Compare each to its own pilot.')
  {
    const {spec,games,step}=largeTandem('transfer')
    add('tandemtransfer','Tandem · five other mirror opponents','tandem','transfer','BothPaired','Pilot',
      'Each rule chooses from eleven measured continuations. Unprefixed rules use the small pilot fit. Both combines attention with a GRU after 157,576 games. Scalar, Objects and Memory remove both components, the GRU or attention, respectively. Pilot keeps Windrose in control.',
      compact(spec,games,step))
  }
  {
    const k='dev'
    const spec=tandem(k),p=read(path('tandem',k))
    const {rows}=replayTandem(spec,p)
    const step=Object.keys(spec.bench).length*spec.conditions.length
    add('tandemdev','Tandem · eleven continuations','tandem',k,'Paired','Pilot',
      'Each of 256 decisions has eleven measured outcomes. Learned policies receive only the delivered history up to that decision. These are new starts against four training rivals.',
      compact(spec,rows,step))
  }
  polar('havengeneral','Haven 2 · 48 classes','sirocco','general',sirocco,'Haven2','Windrose',
    'The playable model on all fourteen settings. Twelve new starts in every cell, with both seats. The roster is fixed and includes Equinox in the Spread Shot mirror.')
  polar('havenshift','Haven 2 · 32 changed pilots','sirocco','shift',sirocco,'Haven2','Windrose',
    'Four new variants from each of eight classes across all fourteen settings. Nine layouts in both seats for each pilot and setting.')
  polar('havenfactorial','Sirocco · twelve Twin and Triplet pilots','sirocco','factorial',sirocco,'Sirocco','Windrose',
    'A larger comparison of all eight combinations of Compass, Align and Rudder. Each class has its original opponent and five mutations.')
  polar('havenfield','Sirocco · fixed roster','sirocco','field',sirocco,'Sirocco','Windrose',
    'Compare five combinations before the final camera timing and mirror safeguards. All 48 classes and all fourteen settings.')
  polar('cadence','Haven 2 · steady camera','sirocco','cadence',cadence,'HavenTiming','Haven2',
    'A second look at Rudder on even two-tick feeds. Both policies retain the previous aim forecast. Each of the three classes has six pilots.')
  polar('selective','Haven 2 · selective response','sirocco','selective',extension,'Variable','Haven2',
    'Seven new Rocketeer pilots. Variable requires a disrupted delivery history to intervene. Haven3 is the experimental version without this restriction.')
  polar('exhaust','Haven 2 · Rocketeer','sirocco','exhaust',extension,'Haven3','Haven2',
    'The first Sextile transfer uses a fixed Rocketeer and six mutations. Haven3 is the experimental controller with the correction available in all settings.')
  polar('offclass','Haven 2 · 47 other classes','sirocco','offclass',extension,'Haven3','Haven2',
    'Specificity check for the Rocketeer response. No difference in duration, health or outcome was recorded in any game.')
  polar('haven','Haven · 48 classes','sirocco','breadth',sirocco,'Haven','Windrose',
    'Haven keeps Align out of identified Spread Shot mirrors. Navigation omits Align entirely. Both still allow Compass and Rudder on regular two-tick histories.')
  polar('rhythm','Haven · regular two-tick feeds','sirocco','rhythm',sirocco,'Haven','Haven2',
    'HavenTiming keeps the earlier aim on a two-tick feed. Haven2 also keeps the earlier movement. Four classes have five pilots each, including the original opponent.')
  polar('siroccoquick','Sirocco · three components','sirocco','quick',sirocco,'Sirocco','Windrose',
    'Eight combinations of Compass, Align and Rudder. Forecast pairs the first two, Navigation pairs Compass and Rudder, and Tailwind pairs Align and Rudder.')
  polar('siroccohold','Haven · seven Spread Shot pilots','sirocco','hold',sirocco,'Haven','Sirocco',
    'The first combination regressed in mirrors. Haven keeps the previous aim after it recognizes a fan. These seven opponents were separate from the four used to develop this check.')
  polar('windrose','Windrose · 48 classes','windrose','full',wind,'Windrose','Orrery',
    'One rival per legal class. This measures performance against the fixed simulator roster.')
  polar('mirrors','Windrose · 9 mirrors','windrose','mirror',wind,'Windrose','Orrery',
    'Nine Spread Shot pilots, all using the same class. Several share controller components.')
  polar('variants','Windrose · changed rivals','windrose','variants',wind,'Windrose','Orrery',
    'Three altered rivals per targeted class. Each has the same weight in this comparison.')
  polar('selector','Windrose · tactical network','windrose','mixed',wind,'Renewal','Windrose',
    'Renewal changes the tactical selector while keeping the five Windrose responses.')
  for(const k of ['repeat','scale','pilot']){
    const q=load(k),spec=design(k,competitors(q)),games=verify(spec,q.evaluation)
    const count=q.ppo.usage.jobs.toLocaleString('en-US')
    add('tiller'+k,'Tiller · '+count+(k==='repeat'?' games, second fit':' training games'),'tiller',k,'Group','PPO',
      'Group uses a leave-one-out baseline. PPO learns a value function. Both trained for '+count+
      ' games against six Factory rivals. Pilot is frozen Sextant GRU.',compact(spec,games))
  }
  add('rudder','Rudder · twelve Triplet pilots','rudder','confirmation','Safe','Windrose',
    'Safe keeps Windrose on consistent two-tick deliveries. Safe reuses the matching trajectory from Windrose or Rudder. A subset was also replayed directly.',
    compact(rudder,rudderRows()))
  for(const k of ['fixed','general']){
    const p=read(path('sextile',k)),jobs=sextileJobs(p.config)
    const players={Windrose:baseline,Sextile:{...baseline,sextile:p.players.Sextile}}
    const bench=k==='fixed'?{Rocketeer:targets.Rocketeer}:sextileHeld
    const rows=Object.fromEntries(Object.entries(p.rows).map(([key,list])=>
      [key,list.map(([result],i)=>({...jobs[i],result}))]))
    add('sextile'+k,'Sextile · '+(k==='fixed'?'Rocketeer':'six Rocketeer pilots'),'sextile',k,'Sextile','Windrose',
      k==='fixed'?'One fixed opponent in all 14 settings. The controller changes movement when it recognizes the exhaust pattern.':
      'One familiar opponent and five previously unseen Rocketeer pilots. All six have equal weight.',
      compact({...p.config,bench,players},rows))
  }
  polar('tillertransfer','Tiller · Windrose transfer','tiller','transfer',tillerTransfer,'PPO','Windrose',
    'All four trained controllers were moved onto Windrose. PPO and Group are the second fits. The six opposing Factory pilots differ from the training and earlier test sets.')
  {
    const {arms}=audit('trim',trimFit('trim'),'both',trimConfig)
    for(const [k,level] of [['dev',3],['transfer',5]]){
      const spec=trimPanel(k,arms)
      const rows=checkGust(spec,read(path('trim','trim-'+k)))
      add('trim'+k,'Trim · speed '+level+(k==='transfer'?' transfer':''),'trim',k,'DoubleQ','Pilot',
        'All arms use the same build with speed '+level+'. Pilot uses the original Windrose behavior. MC and DoubleQ trained on the same 3,063 games.'+
        (k==='transfer'?' Speed 5 was absent from training.':' This is the development setting.'),compact(spec,rows))
    }
  }
  polar('gearrematch','Ballast · sixteen rival pilots','ballast','rematchelite',gear,'Speed5','Variable',
    'A second test of three stat allocations. The 16 opponents include School and four Spread Shot policies. All four players use Variable. Each opponent has equal weight.')
  polar('gearscout','Ballast · ten builds','ballast','scoutelite',gear,'Move1','Variable',
    'Screening ten builds on twelve opponents at five settings. The controller is fixed. Each opponent gets equal weight. Move1 was selected on these starts.')
  polar('trimfield','Trim · broader transfer','ballast','transfer',crossover,'Hybrid5','Haven5',
    'On a 48-class roster, unrestricted Trim at speed 5 gives up points to the same build without intervention. Haven2 uses its original speed 7.')
  polar('fendercheck','Trim · 36 new pilots','ballast','fendercheck',fender,'Rapid','Haven5',
    'The same speed-5 controller on eight settings. Rapid waits for a recurring stream and suppresses the correction against large circles. Wait delays until tick 240. Hybrid5 has no extra gate.')
  polar('fade','Trim · fading circles','ballast','fade',fender,'Rapid','Haven5',
    'When circles disappear they can briefly grow. Rapid ignores those transitional sizes and requires sustained evidence of a stream. All players use speed 5.')
  polar('fender','Trim · inactive filter','ballast','fender',fender,'Stream','Haven5',
    'The original size rule prevented intervention. Stream and Light repeat Haven5 on the entire panel. Hybrid5 shows the effect of unrestricted control.')
  polar('crossover','Trim · original builds','ballast','crossover',crossover,'Hybrid5','Haven2',
    'A separate comparison with the original speed-seven bots. Hybrid5 adds the learned movement to a speed-five Haven 2 pilot. The number in each experimental label is its speed stat.')
  polar('ballastdurable','Ballast · eight demanding opponents','ballast','durable',ballast,'Plain0','Windrose',
    'Four Spread Shot pilots and four other rivals, with twelve starts per setting in both seats. Opponents have equal weight. All builds keep the same Windrose controls.')
  polar('ballastoverall','Ballast · all eight speeds','ballast','overall',ballast,'Plain5','Windrose',
    'The same eight allocations against the full roster of 48 classes. Every class faced five starts per setting in both seats. Windrose is the speed-7 reference.')
  polar('ballastscreen','Ballast · build screen','ballast','screen',ballast,'Plain0','Windrose',
    'Six rivals weighted equally. Plain0 moves all seven speed points into durability. Several alternatives were screened here.')
  polar('ballastscout','Ballast · 48 classes','ballast','scout',ballast,'Plain6','Windrose',
    'Each Plain arm changes the actual build and keeps the original pilot. The number is its projectile speed stat.')
  polar('alignmirrors','Align · nine mirror pilots','gust','mirrors',fields,'Align','Windrose',
    'Align on irregular feeds against nine Spread Shot pilots. The decay in this matchup motivated retaining the previous specialist after fan detection.')
  polar('compassshift','Compass · 75 changed rivals','compass','shift',compass,'Compass','Windrose',
    'Five separate mutations of each of 15 classes. All fourteen settings are included, with seven starts and both seats in each cell.')
  polar('compassbreadth','Compass · fourteen settings','compass','breadth',compass,'Compass','Windrose',
    'The fixed 48-class roster. Earlier uses the first forecast fit. Guarded retains the original aim on uninterrupted and regular two-tick feeds.')
  polar('gustcontrols','Align · alternative timing rules','gust','controls',fields,'Align','Windrose',
    'The rivals are two changed policies from each of 18 classes. Lead aims farther ahead and Cushion averages across possible delays.')
  polar('alignalternate','Align · alternate roster','gust','alt',fields,'Align','Windrose',
    'One different rival from each of 48 classes and five irregular delivery patterns.')
  polar('gyreregular','Gyre · full-rate qualification','gyre','trainregular',{trainregular:gyre('trainregular')},'Dynamic2','Windrose',
    'Three independent restarts each for fixed parameters and learned corrections. Stripped removes the corresponding correction. These fresh starts use the five training opponents for selection.')
  for(const k of ['pilot','gaptest']){
    const first=k==='pilot'
    polar('gyre'+k,'Gyre · '+(first?'Spread Shot self-play':'irregular frames'),'gyre',k,{[k]:gyre(k)},
      first?'Dynamic0':'Fixed','Windrose',first?
        'Compare fixed settings, an evolved movement network and the same controller with the network removed.':
        'Recheck of the most promising subgroup, using fresh starts against five training opponents.')
  }
  polar('align','Align · 48 classes','gust','fresh',fields,'Align','Windrose',
    'A timing correction is available on irregular feeds. The other nine settings are negative controls.')
  for(const [k,label] of [['field','48 classes'],['transfer','45 changed rivals'],['interaction','with Align']]){
    const layered=k==='interaction'
    polar('compass'+k,'Compass · '+label,'compass',k,compass,
      layered?'Combined':'Compass',layered?'Align':'Windrose',layered?
        'Does Compass still help when Align is already running? Five settings vary delay and missing frames.':
        'The forecast selector makes one choice when the aim commands first disagree. Frame chooses again on every frame.')
  }
  {
    const spec=gustPanel('pilot',audit('pilot',archive('pilot')).arms)
    const rows=checkGust(spec,read(gustPath('pilot','pilot')))
    add('gustpilot','Gust · recurrent Double Q','gust','pilot','DoubleQ','Align',
      'Pilot is frozen Windrose. Align applies a timing rule. MC and DoubleQ use the same 2,280 training duels on irregular feeds.',
      compact(spec,rows))
  }
  {
    const spec=gustStudy('train','dev')
    const rows=checkGust(spec,read(gustPath('train','dev')))
    add('gustdev','Gust · scaled Double Q','gust','dev','Greedy','Align',
      'All learned arms use the same 72,618 games. Greedy uses no margin. Residual falls back to Align. Pilot is Windrose. These are development starts.',
      compact(spec,rows))
  }
  for(const [id,label,after,base,note] of [
    ['verify','36 new pilots','Residual','Align','All eight timing settings. Residual uses Double Q with an Align fallback. Pilot is Windrose.'],
    ['shift','new camera timing','DoubleQ','Align','Four timing patterns absent from collection. Two new controllers for each of 18 familiar classes.'],
    ['other','eight unfamiliar classes','Residual','Align','Three controllers from each of eight classes outside the training roster. Six timing settings.'],
    ['anatomy','four network designs','BothQ','BothMC','Each design uses the same 72,618 training games and two fits per target. All learned policies fall back to Align. Compare Double Q (Q) with Monte Carlo (MC). Both combines object attention with a GRU.']
  ]){
    const spec=gustStudy('train',id)
    const rows=checkGust(spec,read(gustPath('train',id)))
    add('gust'+id,'Gust · '+label,'gust',id,after,base,note,compact(spec,rows))
  }
  polar('kitehawk','Kitehawk · 4 Spread Shot rivals','kitehawk','transfer',kite,'Kitehawk','Gate',
    'Factory specialists on a common build. Gate is the playable Osprey checkpoint.')
  polar('factory','Kitehawk · 48 classes','kitehawk','general',kite,'Kitehawk','Gate',
    'Two Factory pilots against the same 48 classes in eight settings. Gate is Osprey.')
  polar('zephyr','Zephyr · forecast controls','zephyr','mirror',forecast,'Zephyr','Windrose',
    'Full-rate mirrors. Single removes the handoff. Swap changes the specialist that takes over.')
  for(const [k,label] of [['main','fresh starts'],['shift','changed settings'],['repeat','new opponents']])
    polar('depth'+k,'Halyard · '+label,'halyard',k,depth,'Depth','GRU',
      'Depth learns to combine earlier layer outputs. GRU uses ordinary residual connections and recurrent memory.')
  return studies
}
if(import.meta.main){
  const data=buildStudies()
  publishStudies(data)
  console.log(Object.keys(data).length,'matched studies')
}
