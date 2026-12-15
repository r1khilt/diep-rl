import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {league,focus,lineup} from '../zenith/recipe.js'
import {accelerate} from '../zenith/quick.js'
import {field} from '../strand/study.js'
import {equip,variants} from './index.js'

const {Strand,HeliosPress,HeliosFive,Haven2,Vortex}=focus
const Plain=accelerate(lineup.ZenithPlain)
const Control=accelerate(lineup.ZenithNoFan)
export const crew=Object.fromEntries(Object.keys(variants).map(k=>[k,equip(Plain,k)]))
const {Cassini,Simple,Raw,Guard,Outside,Flight,Close,Hard,Early,Gaps,GapsOuter}=crew
const mirrors=Object.fromEntries(Object.entries(league).filter(([,w])=>w.build.tank===42))
const small=Object.fromEntries(Object.entries(mirrors).filter((_,i)=>i%3===0))
const extra=Object.fromEntries(Object.entries(mirrors).filter((_,i)=>i%3!==0))
const recent={Haven2,Vortex,Strand,HeliosPress,HeliosFive}
const other=Object.fromEntries(Object.entries(field).filter(([,p])=>p.build.tank!==42))
const delayed=['arenaFive','arenaEight','arenaTen','openEight','centerEight','slowEight']
const dual=['lag5','lag6','lag8','lag10','longView','thin']
const irregular=['arenaLoss','soloJitter','soloLoss','soloDrop','soloBurst','jitter','burst']
const tactics={Strand,HeliosPress,Control,Cassini,Guard,Close,Hard,Outside,Flight}
const forecast={HeliosPress,Cassini,Raw,Simple,Early}
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  first:panel(2008502000,2,small,['arenaEight','arenaFive'],tactics),
  uneven:panel(2008502500,2,small,['arenaLoss','soloJitter','burst'],{Strand,HeliosPress,Gaps,GapsOuter}),
  paired:panel(2008503000,2,small,['lag5','lag8','thin'],forecast),
  repeat:panel(2008504000,2,extra,['arenaEight','openEight'],tactics),
  control:panel(2008505000,2,recent,['arena','near','clean'],{Plain,Cassini,Guard,Outside}),
  confirm:panel(2008506000,2,extra,['arenaLoss','soloJitter','soloDrop','burst'],{Strand,HeliosPress,Gaps,GapsOuter}),
  distance:panel(2008507000,2,extra,['arenaFive','arenaEight','arenaTen'],{Strand,HeliosPress,GapsOuter,Outside,Guard}),
  gaps:panel(2008510000,8,mirrors,irregular,{Strand,HeliosPress,HeliosFive,Gaps,GapsOuter}),
  league:panel(2008512000,8,mirrors,delayed,tactics),
  replication:panel(2008514000,6,mirrors,dual,tactics),
  challenge:panel(2008516000,10,recent,delayed,tactics),
  queue:panel(2008518000,10,mirrors,delayed,forecast),
  both:panel(2008520000,10,mirrors,dual,forecast),
  standard:panel(2008522000,6,mirrors,['arena','center','open','physics','clean','near','far','sampled'],
    {Plain,Cassini,Gaps,Guard}),
  safety:panel(2008524000,4,other,['arenaEight','lag5','soloJitter','arenaLoss'],{Plain,Cassini,Gaps})
}
export function report(k,base){
  const c=panels[k],games=check(c,read('season7/cassini/'+k+'.json'))
  base??=Object.hasOwn(games,'HeliosPress')?'HeliosPress':Object.keys(games)[0]
  assert.ok(Object.hasOwn(games,base))
  for(const [id,rows] of Object.entries(games)){
    const {after:a,delta:d}=table(rows,games[base],c.seed,false)
    const {interval:t}=cluster(rows,games[base],c.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(n=>(n*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const tape=streams(Object.keys(small),2008590000,small,HeliosPress,['lag5','lag8','lag10','jitter'])
    save('season7/cassini/cost.json',measure(tape,{Plain,Cassini,Raw,Simple,Guard,Gaps},5))
  }else await experiment('cassini',panels)
}
