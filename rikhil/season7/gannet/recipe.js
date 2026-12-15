// One fixed build and one camera feed per duel. Preserve the trajectories
// of successful specialists by letting them veto a late course change.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes,check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {digest} from '../matched.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {School} from '../school/independent.js'
import {Gyre,gear} from '../gyre/cross.js'
import {Dual5} from '../gyre/paired.js'
import {trainingLines} from '../sundial/pressure.js'
import {Rapid5,Rapid7,equip} from '../sundial/speed.js'
import {Arc} from '../arc/release.js'
import {Careful,Raw,Margin} from '../luff/large.js'

export function combine(pilot,fit=null,protect=true){
  assert.deepEqual(pilot.build,Rapid5.build)
  assert.ok(pilot.ballast?.pilot&&!pilot.arc&&!pilot.luff&&pilot.trim?.gate==='rapid')
  const late=fit?{...pilot,luff:{...fit.luff,preserveMirror:protect}}:pilot
  return {build:pilot.build,pilot:late,arc:Arc.arc}
}
assert.equal(digest(combine(Rapid5)),digest(Arc))
export const Mirror=equip(Gyre,5)
export const Pair=combine(Mirror)
export const Gannet=combine(Mirror,Careful)
export const Neural=combine(Mirror,Raw)
// Change only the regular two-tick mirror response in these two arms.
export const Core=combine(Dual5)
export const Vortex=combine(Dual5,Raw)
export const Cautious=combine(Mirror,Margin)
export const Free=combine(Mirror,Careful,false)
export const Wait=combine({...Mirror,trim:{...Mirror.trim,warm:240}},Careful)
const names=['Triplet','Auto5','PentaShot','Destroyer','Annihilator','Hunter','Hybrid','Predator','Streamliner','Rocketeer','GunnerTrapper','Twin']
const sample=rivals(names,2141000000)
const field={...entireField,SpreadShot:Haven2,Factory:School}
const peers={Haven2,Variable,Rapid5,Rapid7,Gyre,Heavy:gear(Variable,2),Slow:gear(Haven2,4),Equal:gear(Gyre,5)}
const lines=trainingLines()
const filter=(a,f)=>Object.fromEntries(Object.entries(a).filter(([,v])=>f(v.build.tank)))
const settings=Object.keys(modes)
const regular=['center','open','physics','clean','arena']
const uneven=['short','jitter','burst','uneven','loss']
const half=['half','sampled','near','far']
const make=(seed,n,bench,players,conditions=settings,limit=1500)=>({seed,n,bench,players,conditions,limit})
const first={Rapid5,Pair,Gannet,Neural,Cautious,Wait}
const broad={Haven2,Rapid5,Pair,Gannet,Neural,Wait}
const adapted={Rapid5,Pair,Gannet,Free,Neural}
export const panels={
  first:make(2139010000,2,sample,first,['open','burst','sampled','clean']),
  peer:make(2139020000,3,{Haven2,Rapid5,Slow:peers.Slow,Gyre},{Rapid5,Pair,Gannet,Free},['center','open','clean']),
  fixed:make(2139100000,8,field,broad,regular),
  delayed:make(2139200000,8,field,broad,uneven),
  sampled:make(2139300000,8,field,broad,half),
  hard:make(2139400000,6,rivals(names,2141010000,3),first,['center','open','clean','half','burst','jitter','sampled','loss']),
  league:make(2139500000,6,filter(lines,t=>t!==42),adapted),
  leaguepeers:make(2139600000,8,filter(lines,t=>t===42),adapted),
  mirrors:make(2139700000,24,peers,adapted,regular),
  changed:make(2139800000,6,rivals(names,2141020000,4),{Rapid5,Gannet,Neural,Cautious},settings)
}
export function evaluate(k,q=read('season7/gannet/'+k+'.json'),base='Rapid5'){
  const spec=panels[k],games=check(spec,q)
  return Object.fromEntries(Object.entries(games).map(([id,g])=>[id,table(g,games[base],spec.seed,false)]))
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    for(const [id,{after:a,delta:d,grid,tickChanges}] of Object.entries(evaluate(k)))
      console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)),tickChanges,JSON.stringify(grid))
  }
  else await experiment('gannet',panels)
}
