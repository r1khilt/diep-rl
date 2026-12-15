import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {field} from '../strand/study.js'
import {trainingLines} from '../sundial/pressure.js'
import {Vortex} from '../plover/recipe.js'
import {rivals} from '../gust/recipe.js'
import {actors} from '../auriga/recipe.js'
import {make} from './index.js'

const {Haven2,Auriga,Locked,Adjust}=actors
const motion=Locked.monsoon
export const Wide=make(Adjust),Motion=make(Locked,{motion})
export const Lumen=make(Auriga,{motion}),Straight=make(Auriga),Pinned=make(Auriga,{motion,mirror:false})
const Fast=make(Adjust,{lead:1}),NoShift=make(Adjust,{shift:false}),Swift=make(Adjust,{warm:18,stable:2})
const odd=['lag1','lag3','lag5','lag7','lag9'],view=['nearOdd','mid','thin','displaced','longView']
const even=['half','sampled','near','far','lag4','lag6','lag8','lag10','nearEven','longEven','twinDelay']
const extra=['jitter','clean','burst','loss']
const all=[...odd,...view]
const target=['Hunter','Auto5','Streamliner','Predator','GunnerTrapper','Skimmer','Overlord','Annihilator',
  'AutoTrapper','Hybrid','SpreadShot','Rocketeer']
const pick=keys=>Object.fromEntries(keys.map(k=>[k,field[k]]))
const cohort=trainingLines()
const challenge=pick(target)
const primary={Vortex,Adjust,Wide,Fast,Motion}
const paired={Haven2,Vortex,Auriga,Straight,Lumen}
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  first:panel(1799000000,2,challenge,['lag3','lag7','longView'],primary),
  adjust:panel(1799010000,2,challenge,['lag1','lag5','displaced'],{Adjust,Wide,NoShift,Swift,Motion}),
  peers:panel(1799020000,3,Object.fromEntries(Object.entries(cohort).filter(([,w])=>w.build.tank===42).slice(0,4)),
    ['lag1','lag5','lag9'],{Auriga,Straight,Lumen}),
  preview:panel(1799090000,2,cohort,['nearOdd','lag5','thin','longView'],{Auriga,Lumen}),
  broader:panel(1799100000,2,field,['nearOdd','lag5','thin','longView'],{Auriga,Lumen}),
  compare:panel(1799030000,6,rivals(target.filter(x=>x!=='SpreadShot'),1799410000,3),all,primary),
  field:panel(1799040000,5,field,all,paired),
  rivals:panel(1799050000,5,cohort,all,paired),
  controls:panel(1799060000,3,challenge,[...even,...extra],{Auriga,Lumen}),
  mirrors:panel(1799070000,12,Object.fromEntries(Object.entries(cohort).filter(([,w])=>w.build.tank===42)),
    all,{Haven2,Auriga,Lumen,Straight,Pinned}),
  transfer:panel(1799080000,5,rivals(['Rocketeer','Hunter','GunnerTrapper','Skimmer','Hybrid','Auto5','AutoTrapper',
    'Annihilator','Overlord','Predator','Streamliner','Gunner'],1799420000,4),all,paired)
}
export function report(k,base){
  const spec=panels[k],games=check(spec,read('season7/lumen/'+k+'.json'))
  base??=games.Auriga?'Auriga':'Adjust'
  for(const [id,g] of Object.entries(games)){
    const {after:a,delta:d,changed}=table(g,games[base],spec.seed,false)
    console.log(k,id,base,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(v=>(v*100).toFixed(3)),changed)
  }
}
if(import.meta.main){
  const [op,...items]=process.argv.slice(2)
  if(op==='report')items.forEach(k=>report(k))
  else await experiment('lumen',panels)
}
