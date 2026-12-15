import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {panels as prior} from '../azimuth/recipe.js'
import {lineup as timings} from '../parhelion/recipe.js'
import {names,playable} from './playable.js'
import {allocate} from './build.js'

export const lineup=Object.fromEntries(names.map(k=>[k.slice(8)||'Full',playable(k,read)]))
const {HeliosPress:Press,Linear,Azimuth,HeliosFive:Five,Guard}=prior.first.players
const {Full,Control,Short,Middle,Early,Later,Chase,Follow,Guard:Cautious,Angle,Reverse,Withdraw}=lineup
const fresh={Linear,Azimuth,Five,Parhelion:timings.Both}
const peers=prior.first.bench,league=prior.evolved.bench
const pair={Press,Full},durations={Press,Full,Short,Middle,Early,Later}
const actions={Press,Full,Chase,Follow,Cautious,Angle,Reverse,Withdraw}
export const durability={Press,One:allocate(Press,5,4,1),Two:allocate(Press,5,3,2),
  Four:allocate(Press,4,2,4),Six:allocate(Press,3,1,6)}
const durabilityFast={Linear,Zero:allocate(Linear,3,2,0),One:allocate(Linear,3,1,1),
  Three:allocate(Linear,2,0,3),Four:allocate(Linear,1,0,4)}
const regular=['arena','clean','center','open','physics']
const latency=['near','lag5','lag8','burst','loss','arenaEight','arenaLoss']
const panel=(seed,n,bench,conditions,players,limit=3000)=>({seed,n,bench,conditions,players,limit})
export const panels={
  first:panel(2029600000,16,{Linear},regular,pair),
  control:panel(2029601000,2,{Linear,Press},['arena','clean','near'],{Press,Control,Full},1500),
  trial:panel(2029602000,2,peers,['arena','clean'],pair),
  fast:panel(2029603000,2,fresh,['arena','clean'],durations),
  gap:panel(2029604000,2,fresh,['near','arenaEight','burst'],pair),
  alternative:panel(2029605000,4,{Linear,Azimuth},['arena','clean','open'],actions),
  mirror:panel(2029606000,2,league,['arena','clean'],pair),
  extended:panel(2029610000,80,{Linear,Azimuth},regular,pair),
  rivals:panel(2029612000,24,peers,regular,pair),
  timing:panel(2029614000,20,peers,latency,pair),
  league:panel(2029616000,18,league,regular,pair),
  stress:panel(2029618000,16,league,latency,pair),
  choices:panel(2029620000,15,fresh,regular,actions),
  duration:panel(2029622000,24,fresh,regular,durations),
  steady:panel(2029624000,24,{Press,Full,Guard,Five},regular,pair),
  mixed:panel(2029626000,6,prior.competition.bench,regular,pair),
  shifted:panel(2029627800,6,prior.competition.bench,latency,pair),
  regen:panel(2029630000,4,{Linear},['arena','clean','center','open'],durability),
  reverse:panel(2029631000,4,{Press},['arena','clean','center','open'],durabilityFast),
  hardy:panel(2029632000,2,peers,['arena','clean'],durability),
  light:panel(2029633000,2,peers,['arena','clean'],durabilityFast),
  exchange:panel(2029634000,4,{Linear,Press,Five},['near','arenaLoss','burst'],durability),
  sustained:panel(2029640000,22,fresh,regular,durability),
  sustainedfast:panel(2029642000,22,peers,regular,durabilityFast),
  recovery:panel(2029644000,12,league,regular,durability),
  delayed:panel(2029646000,10,league,latency,durability),
  general:panel(2029650000,5,prior.competition.bench,regular,durability,1500),
  generalfast:panel(2029652000,5,prior.competition.bench,regular,durabilityFast,1500),
  confirm:panel(2029654000,12,{Linear},regular,{Press,Two:durability.Two,Four:durability.Four,Six:durability.Six}),
  confirmfast:panel(2029655000,12,{Press},regular,durabilityFast),
  pairing:panel(2029656000,6,{Press,Linear,Four:durability.Four},['arena','clean','near','burst'],
    {Press,Linear,Four:durability.Four,Two:durability.Two}),
  pressure:panel(2029657000,8,{Linear,Azimuth},regular,
    {Press,Four:durability.Four,EarlyFour:allocate(Early,4,2,4),FullFour:allocate(Full,4,2,4),
      AngleFour:allocate(Angle,4,2,4),DashFour:allocate(Chase,4,2,4),FollowFour:allocate(Follow,4,2,4)})
}
export function audit(spec,data){
  const g=check(spec,data)
  // Up to the first possible policy change, terminal rows, including HP,
  // must match in both directions. This also detects early termination bias.
  for(const id of ['Control','Full'])if(g[id]){
    for(const [j,q] of g[id].entries()){
      if(id==='Control'||Math.min(q.ticks,g.Press[j].ticks)<=1500)
        assert.deepEqual(data.records[id][j],data.records.Press[j])
    }
  }
  return g
}
export function report(k){
  const spec=panels[k],g=audit(spec,read('season7/overtime/'+k+'.json'))
  const base=g.Press??g.Linear
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,base,spec.seed,false)
    const late=rows.filter((r,j)=>base[j].ticks>1500)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi].map(v=>(v*100).toFixed(2)),
      'reference past 1500',...[1,0,-1].map(v=>late.filter(r=>r.result===v).length))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else if(op==='cost'){
    const tape=streams(['Linear','Press','Five'],2029690000,{Linear,Press,Five},Press,['arena','clean','near'],3000)
    save('season7/overtime/cost.json',measure(tape,{Press,Control,Full,Linear},5))
  }else await experiment('overtime',panels)
}
