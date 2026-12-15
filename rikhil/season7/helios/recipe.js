import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {rivals} from '../gust/recipe.js'
import {Strand,actors,field} from '../strand/study.js'
import {trainingLines} from '../sundial/pressure.js'
import {fresh} from '../quasar/data.js'
import {playable as aster} from '../aster/playable.js'
import {playable as vega} from '../vega/playable.js'
import {deploy} from '../lumen/playable.js'
import {playable,names} from './playable.js'

export const lineup=Object.fromEntries(names.map(k=>[k,playable(k,read)]))
const {Helios,HeliosFive,HeliosAlways,HeliosAlwaysFive,HeliosMonte,HeliosPress,HeliosMap,HeliosMapFive,
  HeliosFlat,HeliosSilent,HeliosPassive,HeliosPassiveFive,HeliosSilentFive,HeliosTree}=lineup
const Aster=aster('AsterAim',read),AsterFive=aster('AsterAimFive',read)
const VegaWide=vega('VegaWide',read),Vega=vega('Vega',read),Lumen=deploy('Lumen',read)
const {Haven2,Vortex}=actors
const lead={Strand,Lumen,VegaWide,Helios,HeliosFive}
const aim={Aster,HeliosSilent,HeliosFlat,Helios,HeliosTree,HeliosAlways}
const energy={AsterFive,HeliosPassiveFive,HeliosSilentFive,HeliosFive}
const {HeliosWatch,HeliosWatchFive,HeliosWatchTree}=lineup
const safety={HeliosSilentFive,HeliosFive,HeliosWatchFive,HeliosSilent,Helios,HeliosWatch}
const close={Aster,HeliosPassive,Helios,HeliosMonte,HeliosPress,HeliosFive}
const wall={VegaWide,Helios,HeliosMap,Vega,HeliosFive,HeliosMapFive}
const steady={Strand,Lumen,Helios,HeliosFive,HeliosAlways,HeliosAlwaysFive}
const focus=['Triplet','Twin','Hunter','Sprayer','Predator','GunnerTrapper','Rocketeer','PentaShot',
  'AutoGunner','Auto5','Overlord','Factory']
const league=trainingLines()
const mirrors=Object.fromEntries(Object.entries(league).filter(([,v])=>v.build.tank===42))
const rivals48=rivals([...focus.slice(0,-1),'MachineGun'],2007672000,4)
const few=Object.fromEntries(focus.map(k=>[k,field[k]]))
const peers={Strand,Vortex,Haven2,Two:fresh.Two,Follow:fresh.Follow,Inside:fresh.Inside}
const sample=['arena','clean','near','lag3','thin','jitter','burst','arenaFive','arenaEight','soloLoss']
const regular=['arena','center','clean','open','physics']
const uneven=['loss','uneven','jitter','burst','short']
const dual=['half','sampled','near','far','lag3','lag7','lag8','thin','longView','twinDelay']
const room=['arenaFull','arenaHalf','arenaTwo','arenaFive','arenaEight','arenaTen']
const alone=['arenaLoss','soloLoss','soloDrop','soloBurst','soloJitter']
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
export const panels={
  aim:panel(2007500000,2,few,['loss','arenaLoss','burst'],aim),
  cadence:panel(2007500500,2,few,['center','arena','clean'],steady),
  pair:panel(2007501000,2,peers,['arena','near','loss','lag5'],close),
  five:panel(2007501500,2,mirrors,['lag3','lag7','jitter','burst'],energy),
  preview:panel(2007502000,2,{...few,...peers},sample,lead),
  sample:panel(2007503000,2,league,sample,lead),
  watch:panel(2007505000,3,mirrors,['jitter','burst','arenaLoss'],safety),
  other:panel(2007506000,3,few,['jitter','burst','arenaLoss'],{Helios,HeliosWatch,HeliosTree,HeliosWatchTree}),
  falsealarm:panel(2007567000,6,rivals48,uneven,{Helios,HeliosWatch,HeliosTree,HeliosWatchTree}),
  early:panel(2007570000,8,mirrors,[...uneven,...alone],safety),
  league:panel(2007510000,5,league,sample,lead),
  field:panel(2007513000,5,field,sample,lead),
  change:panel(2007516000,5,rivals48,sample,lead),
  rate:panel(2007519000,6,field,regular,steady),
  usual:panel(2007522000,6,league,regular,steady),
  control:panel(2007525000,6,rivals48,regular,steady),
  loss:panel(2007528000,6,rivals48,uneven,aim),
  uneven:panel(2007531000,6,league,uneven,aim),
  drop:panel(2007534000,6,league,alone,aim),
  delay:panel(2007537000,4,league,dual,wall),
  arena:panel(2007540000,5,league,room,wall),
  duel:panel(2007543000,8,fresh,regular,close),
  gaps:panel(2007546000,8,fresh,uneven,close),
  half:panel(2007549000,8,fresh,dual,close),
  longer:panel(2007552000,5,peers,regular,close,3000),
  mirror:panel(2007555000,10,mirrors,dual,energy),
  slow:panel(2007558000,10,mirrors,uneven,energy),
  different:panel(2007561000,10,mirrors,alone,energy),
  varied:panel(2007564000,5,rivals48,alone,lead)
}
export function report(k,base){
  const c=panels[k],games=check(c,read('season7/helios/'+k+'.json'))
  base??=Object.keys(games)[0]
  assert.ok(Object.hasOwn(games,base))
  for(const [id,rows] of Object.entries(games)){
    const {after:a,delta:d}=table(rows,games[base],c.seed,false)
    const {interval:t}=cluster(rows,games[base],c.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(q=>(q*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const f={...few,Strand,Vortex,Haven2}
    const tape=streams(Object.keys(f),2007680000,f,Strand,['arena','near','lag7','lag8','jitter'])
    const q=measure(tape,{Strand,Lumen,VegaWide,Helios,HeliosFive,HeliosMonte},5)
    save('season7/helios/cost.json',q)
  }else await experiment('helios',panels)
}
