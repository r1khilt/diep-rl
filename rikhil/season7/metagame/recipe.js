// A policy is selected before the first camera frame, including all its
// build points. No lineup or timing detection can change the selected build.
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {field,Strand} from '../strand/study.js'
import {focus,league,lineup as zenith} from '../zenith/recipe.js'
import {lineup as juno} from '../juno/recipe.js'
import {lineup as caldera} from '../caldera/recipe.js'
import {lineup as fast} from '../parhelion/recipe.js'
import {playable as azimuth} from '../meridian/azimuth/playable.js'
import {playable as helios} from '../helios/playable.js'

const {HeliosPress:Press,HeliosFive:Five,Corona,Factory:School,Haven2}=focus
const {Caldera,EddylineJuno,CalderaRank,Eddyline}=caldera
const {Juno,JunoLinear,JunoLate}=juno
const {Zenith,ZenithFive}=zenith
const {Both:Parhelion,Minus,Learn}=fast
const Azimuth=azimuth('Azimuth',read)
const Linear=azimuth('AzimuthLinear',read)
const Monte=helios('HeliosMonte',read)
const Breakwater=read('season7/breakwater/local.json')
const Inside=read('season7/flank/direct.json')
export const pool={Press,Five,Juno,Caldera,Linear,Parhelion,Corona,Breakwater}
export const expanded={...pool,Azimuth,Minus,Learn,Zenith,ZenithFive,Monte,EddylineJuno,Eddyline,
  CalderaRank,JunoLinear,JunoLate,Inside,School}
const entrants={Press,Five,Caldera,Parhelion,Corona,Breakwater}
const varied={Haven2,Strand,School,EddylineJuno,ZenithFive,Azimuth,JunoLate,Monte,Inside}
const even=['arena','near','burst']
const transfer=['center','clean','lag5','loss']
const broad=['arena','clean','near','jitter','arenaEight']
const panel=(seed,n,players,bench,conditions,limit=1500)=>({seed,n,players,bench,conditions,limit})
export const panels={
  fit:panel(2029500000,3,pool,pool,even),
  repeat:panel(2029501000,5,pool,pool,even),
  change:panel(2029502000,3,pool,varied,transfer),
  base:panel(2029503000,2,pool,league,['arena','near']),
  speed:panel(2029504000,2,pool,field,['clean','burst']),
  // The larger frozen game can be split by opposing policy and reassembled.
  core:panel(2029510000,22,pool,pool,even),
  verify:panel(2029512000,18,pool,pool,even),
  opponents:panel(2029514000,22,pool,varied,transfer),
  open:panel(2029516000,4,pool,field,broad),
  league:panel(2029518000,4,pool,league,broad),
  longer:panel(2029520000,14,pool,pool,even,3000),
  classic:panel(2029522000,16,pool,pool,['arena','center','clean','open','physics']),
  jitter:panel(2029524000,16,pool,pool,['jitter','loss','short','burst','uneven']),
  handicap:panel(2029526000,16,pool,pool,['arenaFive','arenaEight','arenaLoss','soloBurst']),
  subset:panel(2029528000,15,expanded,entrants,even)
}
export const bins=['one','two','three','four','five','six','seven']
for(const [i,id] of bins.entries()){
  const rivals=Object.fromEntries(Object.entries(expanded).slice(i*3,i*3+3))
  panels['round'+id]=panel(2029530000+i*1000,18,expanded,rivals,even)
  panels['next'+id]=panel(2029540000+i*1000,12,expanded,rivals,even)
}
export function report(id){
  const c=panels[id],q=read('season7/metagame/'+id+'.json'),g=check(c,q)
  console.log(id,digest(c),q.usage.jobs,q.usage.ticks)
  for(const [key,rows] of Object.entries(g)){
    const w=rows.filter(r=>r.result===1).length,l=rows.filter(r=>r.result===-1).length
    console.log(key,w,rows.length-w-l,l,(50+50*(w-l)/rows.length).toFixed(2))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else await experiment('metagame',panels)
}
