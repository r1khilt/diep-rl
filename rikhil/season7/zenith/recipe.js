import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {rivals} from '../gust/recipe.js'
import {Strand,actors,field} from '../strand/study.js'
import {source} from '../cohort/archive.js'
import {deploy} from '../lumen/playable.js'
import {playable as helios} from '../helios/playable.js'
import {equip as trap,actions} from '../briar/index.js'
import {playable,names} from './playable.js'

export const lineup=Object.fromEntries(names.map(k=>[k,playable(k,read)]))
const {Zenith,ZenithFive,ZenithPlain,ZenithAim,ZenithMonte,ZenithGuard,ZenithBlend,
  ZenithAlways,ZenithAlwaysFive,ZenithBare,ZenithNoFan,ZenithFiveStraight}=lineup
const {Haven2,Vortex}=actors
const Lumen=deploy('Lumen',read)
const HeliosPress=helios('HeliosPress',read),HeliosFive=helios('HeliosFive',read)
const Corona=read('season7/corona/model.json')
const lines=source(4).bank.lines
export const league=Object.fromEntries(lines.map(({actor},i)=>['Line'+(i+1),actor]))
assert.equal(new Set(lines.map(l=>digest(l.actor))).size,48)
export const focus={Strand,Haven2,Vortex,HeliosPress,HeliosFive,Corona,Factory:field.Factory,
  GunnerTrapper:field.GunnerTrapper,AutoTrapper:field.AutoTrapper,TriTrapper:field.TriTrapper,
  Triplet:field.Triplet,Overlord:field.Overlord}
const cohort=tank=>Object.fromEntries(Object.entries(league).filter(([,a])=>a.build.tank===tank))
const mirrors={...cohort(42),Strand,Haven2,Vortex,HeliosPress,HeliosFive}
const factories={...cohort(52),Corona,School:field.Factory}
const autos=cohort(44)
const closeTraps=Object.fromEntries(['Hold','Close','Coast','Arc','Sweep','Escape','Slip','Breach','Range']
  .map(k=>[k,trap(ZenithPlain,{constant:actions.indexOf(k)})]))
const trial={ZenithPlain,Zenith,Range:closeTraps.Range,Close:closeTraps.Close,
  Slip:closeTraps.Slip,Arc:closeTraps.Arc,Coast:closeTraps.Coast}
const varied=rivals(['Triplet','Twin','Hunter','GunnerTrapper','AutoTrapper','TriTrapper','AutoGunner',
  'Predator','Streamliner','Sprayer','PentaShot','Overlord'],2008180000,4)
const merged={Strand,HeliosPress,Zenith,ZenithFive}
const speed={Strand,Lumen,HeliosPress,HeliosFive,Zenith,ZenithFive}
const timing={HeliosPress,ZenithAim,Zenith,ZenithBlend,ZenithBare}
const full={Strand,Lumen,Zenith,ZenithAlways,ZenithFive,ZenithAlwaysFive}
const close={Strand,ZenithNoFan,ZenithGuard,Zenith,ZenithMonte,ZenithFive,ZenithFiveStraight}
const regular=['arena','center','open','clean','physics']
const dual=['near','far','sampled','half','lag3','lag5','lag7','lag8','thin','longView']
const uneven=['loss','burst','jitter','short','uneven']
const solo=['arenaFive','arenaEight','soloLoss','soloDrop','soloJitter','soloBurst']
const combined=['arena','clean','near','lag3','lag8','burst','jitter','arenaFive','arenaLoss']
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
export const panels={
  probe:panel(2008000000,2,focus,['arena','near','burst','arenaFive'],merged),
  newlines:panel(2008001000,2,league,['arena','clean'],merged),
  branches:panel(2008002000,2,focus,['arena','lag7','jitter'],{HeliosPress,ZenithPlain,Zenith,ZenithAim,ZenithBlend}),
  leading:panel(2008003000,2,league,['arenaLoss','arenaEight','jitter'],speed),
  automatic:panel(2008004000,3,autos,['arena','clean'],trial),
  reactions:panel(2008004500,3,autos,['lag7','burst','near'],trial),
  timing:panel(2008005000,3,autos,['arenaLoss','arenaEight'],trial),
  options:panel(2008090000,8,autos,regular,{ZenithPlain,Zenith,...closeTraps}),
  fences:panel(2008091000,6,autos,combined,{ZenithPlain,Zenith,...closeTraps}),
  field:panel(2008010000,6,field,combined,speed),
  rivals:panel(2008015000,6,league,combined,speed),
  altered:panel(2008020000,6,varied,combined,speed),
  steady:panel(2008025000,6,league,regular,full),
  ordinary:panel(2008030000,6,field,regular,full),
  tactics:panel(2008035000,8,mirrors,regular,close),
  speed:panel(2008040000,6,mirrors,dual,close),
  gaps:panel(2008045000,8,mirrors,uneven,close),
  air:panel(2008050000,8,mirrors,solo,close),
  longer:panel(2008055000,6,mirrors,regular,close,3000),
  factories:panel(2008060000,8,factories,combined,speed),
  control:panel(2008065000,5,varied,regular,full),
  sampled:panel(2008070000,5,league,dual,timing),
  uneven:panel(2008075000,8,league,uneven,timing),
  handicap:panel(2008080000,6,league,solo,timing),
  transfer:panel(2008085000,6,varied,solo,timing)
}
export function report(k,base){
  const c=panels[k],games=check(c,read('season7/zenith/'+k+'.json'))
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
    const tape=streams(Object.keys(focus),2008190000,focus,Strand,['arena','near','lag7','jitter'])
    save('season7/zenith/cost.json',measure(tape,{...speed,ZenithMonte},5))
  }else await experiment('zenith',panels)
}
