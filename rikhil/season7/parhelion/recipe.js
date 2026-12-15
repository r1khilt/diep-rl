import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {panels as previous} from '../azimuth/recipe.js'
import {names,playable} from './index.js'
export const lineup=Object.fromEntries(names.map(k=>[k.slice(9)||'Both',playable(k,read)]))
const {Linear,HeliosPress:Press,HeliosFive:Five}=previous.first.players
const peers=previous.first.bench,mirrors=previous.evolved.bench,league=previous.competition.bench
const {Both,Aim,Move,Mass,Plus,Minus,Fast,Far,Short,Long,Center,Learn,Trail,Coast,Still,Cover}=lineup
const factorial={Press,Linear,Aim,Move,Both}
const aim={Press,Linear,Both,Mass,Plus,Minus,Short,Long,Center}
const drive={Press,Linear,Both,Far,Fast,Trail,Coast,Still,Cover,Learn}
const compare={Press,Five,Linear,Both,Aim,Move,Learn}
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
const delays=['half','near','sampled','lag3','lag5','lag8','lag10']
const loss=['jitter','burst','uneven','loss','short']
const one=['arenaTwo','arenaEight','arenaLoss','soloBurst','soloJitter']
export const panels={
  first:panel(2029300000,3,peers,['sampled','near'],factorial),
  aim:panel(2029301000,2,peers,['sampled','near'],aim),
  move:panel(2029302000,2,peers,['sampled','near'],drive),
  mirror:panel(2029303000,2,mirrors,['near','sampled'],compare),
  challenge:panel(2029304000,20,{Press},['near','sampled'],{Linear,Both,Aim,Move},2250),
  solo:panel(2029305000,2,mirrors,['arenaEight','arenaLoss'],factorial),
  native:panel(2029310000,30,peers,['sampled','near'],compare,2250),
  rivals:panel(2029311000,20,mirrors,delays,compare),
  gaps:panel(2029314000,25,mirrors,loss,compare),
  asymmetric:panel(2029317000,20,mirrors,one,compare),
  effects:panel(2029320000,10,peers,delays,aim),
  movement:panel(2029323000,10,peers,delays,drive),
  transfer:panel(2029326000,5,league,delays,factorial),
  league:panel(2029330000,5,league,one,factorial)
}
export function report(key){
  const c=panels[key],g=check(c,read('season7/parhelion/'+key+'.json'))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g.Linear,c.seed,false)
    const t=Object.keys(c.bench).length>1?cluster(rows,g.Linear,c.seed).interval:null
    console.log(key,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,...(t?[t.lo,t.hi]:[])].map(n=>(n*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else if(op==='cost'){
    const tape=streams(Object.keys(peers),2029335000,peers,Linear,['arena','near','sampled','burst'])
    save('season7/parhelion/cost.json',measure(tape,compare,5))
  }else await experiment('parhelion',panels)
}
