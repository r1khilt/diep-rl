// Independent follow-up to the speed-seven motion study. Keep both a
// direct match and a common-opponent comparison against the current pilot.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {cluster} from '../lumen/audit.js'
import {focus,league} from '../zenith/recipe.js'
import {field} from '../strand/study.js'
import {Guard} from '../meridian/azimuth/bench.js'
import {playable} from '../meridian/azimuth/playable.js'
import {playable as helios} from '../helios/playable.js'
import {panels as original} from '../meridian/azimuth/scale.js'

const {HeliosPress,HeliosFive,Strand,Haven2,Vortex}=focus
const Linear=playable('AzimuthLinear',read),Azimuth=playable('Azimuth',read)
const Raw=playable('AzimuthRaw',read),Still=playable('AzimuthStill',read)
const team={HeliosPress,HeliosFive,Guard,Linear,Azimuth}
const full=['arena','clean','center','open','physics']
const stress=['near','lag5','lag8','uneven','burst','arenaEight','arenaLoss']
const mirrors=Object.fromEntries(Object.entries(league).filter(([,v])=>v.build.tank===42))
const peers={Strand,Haven2,Vortex,HeliosPress,HeliosFive,Guard,Linear,Azimuth}
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
const trio={HeliosPress,Linear,Azimuth}
export const panels={
  ...original,
  first:panel(2007250000,3,peers,['arena','clean'],team),
  evolved:panel(2007251000,2,mirrors,['arena','clean'],trio),
  direct:panel(2007252000,8,{HeliosPress,Linear},['arena','clean','open'],{HeliosPress,Linear},3000),
  challenge:panel(2007252400,32,{HeliosPress},full,{Linear,Azimuth,Guard},1500),
  tougher:panel(2007252600,12,{HeliosMonte:helios('HeliosMonte',read),HeliosFive,Guard,Strand},['arena','center','clean'],trio,2250),
  common:panel(2007253000,16,peers,full,team),
  motion:panel(2007254000,14,mirrors,full,{...team,Raw,Still}),
  competition:panel(2007256000,8,league,full,team),
  varied:panel(2007260000,6,league,stress,team),
  stock:panel(2007265000,8,field,full,team),
  long:panel(2007270000,24,peers,full,trio,3000),
  asymmetric:panel(2007275000,10,mirrors,stress,team),
  head:panel(2007278000,140,{HeliosPress},full,{Linear,Azimuth,Guard},3000)
}
export function report(key,base=Object.hasOwn(panels[key].players,'HeliosPress')?'HeliosPress':'Guard'){
  const spec=panels[key],g=check(spec,read('season7/azimuth/'+key+'.json'))
  assert.ok(Object.hasOwn(g,base))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g[base],spec.seed,false)
    const t=Object.keys(spec.bench).length>1?cluster(rows,g[base],spec.seed).interval:null
    console.log(key,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,...t?[t.lo,t.hi]:[]].map(n=>(n*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else await experiment('azimuth',panels)
}
