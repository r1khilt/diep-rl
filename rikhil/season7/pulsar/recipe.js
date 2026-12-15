import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {trainingLines} from '../sundial/pressure.js'
import {actor} from '../spindrift/index.js'
import {Strand,actors} from '../strand/study.js'
import {equip,options} from './index.js'

const {Vortex,Haven2}=actors
const lines=Object.entries(trainingLines()).filter(([,p])=>p.build.tank===42)
export const peers=Object.fromEntries(lines)
const select=[1,28,37,38]
const focus=([k])=>select.includes(Number(k.slice(4,6)))
export const hard=Object.fromEntries(lines.filter(focus))
export const others=Object.fromEntries(lines.filter(row=>!focus(row)))
assert.equal(Object.keys(hard).length,4)
assert.equal(Object.keys(others).length,10)
export const choices=Object.fromEntries(Object.entries(options).map(([k,p])=>[k,equip(Strand,p)]))
const {Guard,Late,Early,Pocket,Chase,Orbit,Nudge,Uncovered,Open,Every}=choices
const main={Strand,Guard,Late,Early,Pocket,Chase,Orbit,Nudge}
const Bare=equip(Strand,{...options.Nudge,discount:0})
const focusSet={Strand,Guard,Uncovered,Nudge,Bare}
const guards={Strand,Guard,Uncovered,Open,Every}
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
const stable=['center','arena','open','clean','physics']
const steady=['half','sampled','near','far']
const gaps=['short','jitter','loss','burst','uneven']
export const panels={
  early:panel(1792500000,2,hard,['clean','sampled','open'],main),
  cover:panel(1792501000,2,hard,['center','clean','short','sampled'],guards),
  old:panel(1792502000,3,{Vortex,Haven2},['center','arena','sampled'],main),
  other:panel(1792503000,2,others,['clean','sampled','open'],focusSet),
  harder:panel(1792504000,4,{Vortex,Haven2,Strand},['center','clean','sampled','open'],focusSet),
  confirm:panel(1792505000,14,{Vortex,Haven2,Fast:actor({speed:6,turn:-.41}),Close:actor({speed:5,close:.24,lead:.14})},
    ['arena','open','clean','sampled','half'],{Strand,Guard,Nudge}),
  robust:panel(1792530000,16,others,[...stable,...steady],focusSet),
  ordinary:panel(1792533000,7,peers,gaps,focusSet),
  steady:panel(1792510000,10,peers,steady,main),
  stable:panel(1792513000,10,peers,stable,main),
  control:panel(1792516000,10,peers,gaps,guards),
  challenge:panel(1792519000,12,{Vortex,Haven2,Strand},[...stable,...steady],main),
  late:panel(1792522000,10,peers,[...stable,...steady],guards)
}
export function report(key){
  const c=panels[key],g=check(c,read('season7/pulsar/'+key+'.json'))
  for(const [id,v] of Object.entries(g)){
    const {after:a,delta:d,grid,changed,tickChanges}=table(v,g.Strand,c.seed,false)
    console.log(key,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(2)),
      'converted draws',grid[1].join('/'),changed,tickChanges)
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else await experiment('pulsar',panels)
}
