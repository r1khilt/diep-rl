import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {rivals} from '../gust/recipe.js'
import {Strand,field} from '../strand/study.js'
import {league} from '../zenith/recipe.js'
import {pilot as Press,develop,hold,transfer} from './data.js'
import {equip,actions} from './index.js'
import {audit,path} from './archive.js'

const control=Object.fromEntries(actions.slice(1).map((k,i)=>[k,equip(Press,{constant:i+1})]))
const {Long,Apex,Dodge,Follow,Short,Flank}=control
const variants=rivals(['Annihilator','Hybrid','Skimmer'],2009850000,8)
const sample=['arena','near','jitter','arenaEight']
const main=['arena','center','open','clean','physics']
const dual=['near','half','lag5','lag8','lag10','longView']
const gaps=['burst','uneven','jitter','loss','short']
const solo=['arenaEight','arenaFive','arenaLoss','soloBurst','soloDrop']
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
function assemble(stage){
  const {models}=audit(stage)
  const learned=Object.fromEntries(Object.entries(models).map(([id,m])=>[id,equip(Press,m)]))
  const {Flat,Joint,Contrast,Mean,Memory}=learned
  const single=(extra={})=>equip(Press,{...models.Joint,...extra})
  const Once=single({rule:'once'}),First=single({rule:'first'})
  const Risk=single({penalty:2}),Cautious=single({pessimism:1,margin:.08})
  const Free=single({margin:0})
  return {learned:{Press,...learned},strategy:{Press,Long,Apex,Dodge,Joint,Once,First,Risk,Cautious,Free},
    shortlist:{Press,Long,Flat,Joint,Contrast,Mean,Cautious},replicate:{Strand,Press,Long,Memory,Joint,Mean}}
}
const small=assemble('eclipsepilot')
export const panels={
  fixed:panel(2009851000,2,develop,['arena','burst'],{Press,...control}),
  first:panel(2009852000,2,hold,['arena','clean','burst'],small.learned),
  actions:panel(2009853000,2,hold,['arena','near','arenaEight'],small.strategy),
  regular:panel(2009854000,2,variants,['arena','clean'],small.shortlist),
  other:panel(2009855000,2,transfer,['arena','burst'],small.shortlist),
  shift:panel(2009856000,2,hold,['soloBurst','arenaLoss','arenaEight'],small.replicate),
  safe:panel(2009857000,2,field,['arena','near'],{Press,Long,Dodge}),
  opponents:panel(2009858000,8,hold,[...main,...dual,...gaps,...solo],{Press,Long,Apex,Dodge,Follow,Short,Flank}),
  masks:panel(2009860000,6,league,sample,{Press,Long,Apex,Dodge,Follow,Short,Flank}),
  screen:panel(2009863000,10,transfer,sample,small.shortlist),
  risks:panel(2009865000,10,hold,[...main,...dual,...gaps,...solo],small.strategy)
}
for(const [i,[stage,tag]] of [['eclipsefirst','start'],['eclipsestride','step'],['eclipselong','long']].entries()){
  if(!existsSync(file(path(stage))))continue
  const seed=2009870000+35000*i,g=assemble(stage)
  panels[tag+'fixed']=panel(seed,10,hold,main,g.learned)
  panels[tag+'delay']=panel(seed+2000,10,hold,dual,g.learned)
  panels[tag+'loss']=panel(seed+4000,10,hold,[...gaps,...solo],g.learned)
  panels[tag+'switch']=panel(seed+6000,8,hold,[...main,...dual,...gaps,...solo],g.strategy)
  panels[tag+'altered']=panel(seed+9000,8,variants,sample,g.shortlist)
  panels[tag+'transfer']=panel(seed+12000,8,transfer,sample,g.shortlist)
  panels[tag+'league']=panel(seed+15000,6,league,sample,g.shortlist)
}
export function report(k,base='Press'){
  const c=panels[k],games=check(c,read('season7/eclipse/'+k+'.json'))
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
    const tape=streams(Object.keys(hold),2009990000,hold,Press,['arena','near','jitter','burst'])
    save('season7/eclipse/cost.json',measure(tape,{...small.learned,Long,Apex},5))
  }else await experiment('eclipse',panels)
}
