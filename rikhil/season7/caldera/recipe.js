import {read,save} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {field} from '../strand/study.js'
import {focus,league,lineup as original} from '../zenith/recipe.js'
import {lineup as junos} from '../juno/recipe.js'
import {names,playable} from './playable.js'

export const lineup=Object.fromEntries(names.map(k=>[k,playable(k,read)]))
const {HeliosPress:Press,Corona,Factory:School,HeliosFive:Five}=focus
const {Juno,JunoLinear:Linear,JunoLate:Late}=junos
const {Zenith}=original
const {Eddyline,EddylinePress,EddylineJuno,Caldera,CalderaRisk,CalderaLearn,CalderaLinear,CalderaRank,CalderaMemory}=lineup
const group=tank=>Object.fromEntries(Object.entries(league).filter(([,w])=>w.build.tank===tank))
const factories={Corona,School,...group(52)}
const automatics=group(44)
const traps=Object.fromEntries(Object.entries(league).filter(([,w])=>[31,32,33,35,44].includes(w.build.tank)))
const standard=['arena','center','open','physics','clean']
const delays=['near','sampled','lag3','lag5','lag8','longView']
const jitter=['jitter','loss','burst','uneven','short']
const solo=['arenaTwo','arenaLoss','arenaEight','soloJitter','soloBurst']
const range=['arena','clean','near','burst','loss','arenaEight','arenaLoss']
const general={Press,Five,Zenith,Juno,Eddyline,EddylineJuno,Caldera}
const factory={Press,Zenith,Juno,Linear,EddylinePress,Eddyline,EddylineJuno,Caldera}
const models={Press,Juno,Linear,Late,Caldera,CalderaLearn,CalderaRisk,CalderaRank,CalderaMemory}
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
export const panels={
  first:panel(2029360000,6,{Corona,School},['arena','clean','jitter','loss'],{Juno,EddylineJuno,Linear,Caldera}),
  traps:panel(2029361000,3,automatics,['arena','near','arenaLoss'],models),
  other:panel(2029362000,2,group(52),['arena','near','arenaEight','burst'],{Juno,EddylineJuno,Linear,Caldera}),
  gate:panel(2029363000,2,field,['clean','near'],{Linear,CalderaLinear,Caldera,CalderaRank}),
  confirm:panel(2029364000,8,automatics,range,{Press,Juno,Caldera,CalderaRank,CalderaMemory}),
  counter:panel(2029365000,6,factories,['center','arena','clean','loss','arenaEight'],
    {Juno,EddylineJuno,CalderaRank}),
  safety:panel(2029366000,2,league,['arena','clean','near','burst'],{Press,Juno,CalderaRank}),
  risk:panel(2029367000,2,league,['arenaEight','arenaLoss','soloBurst'],{Press,Juno,CalderaRank}),
  classic:panel(2029370000,18,factories,standard,factory),
  back:panel(2029372000,18,factories,delays,factory),
  gaps:panel(2029374000,18,factories,jitter,factory),
  handicap:panel(2029376000,18,factories,solo,factory),
  long:panel(2029378000,24,factories,standard,factory,3000),
  automatic:panel(2029380000,24,automatics,range,models),
  related:panel(2029382000,10,traps,range,models),
  league:panel(2029390000,5,league,standard,general),
  field:panel(2029395000,5,field,standard,general),
  late:panel(2029400000,5,league,delays,general),
  variable:panel(2029405000,5,league,jitter,general),
  solo:panel(2029410000,5,league,solo,general)
}
export function report(k){
  const c=panels[k],g=check(c,read('season7/caldera/'+k+'.json')),base=g.Juno??g.Linear
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,base,c.seed,false)
    const {interval:t}=cluster(rows,base,c.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(n=>(n*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else if(op==='cost'){
    const bench={Corona,School,Press,AutoTrapper:field.AutoTrapper,GunnerTrapper:field.GunnerTrapper}
    const tape=streams(Object.keys(bench),2029420000,bench,Juno,['arena','near','jitter','burst'],1200)
    save('season7/caldera/cost.json',measure(tape,{...general,CalderaRank,CalderaMemory},5))
  }else await experiment('caldera',panels)
}
