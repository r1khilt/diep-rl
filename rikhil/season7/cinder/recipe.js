import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {rivals} from '../gust/recipe.js'
import {Strand,field} from '../strand/study.js'
import {playable} from '../zenith/playable.js'
import {settings,equip} from './index.js'
const Zenith=playable('Zenith',read),Five=playable('ZenithFive',read)
const learn=rivals(['GunnerTrapper'],2008280000,6)
const other=rivals(['GunnerTrapper'],2008281000,12)
const stock={GunnerTrapper:field.GunnerTrapper}
const subset={GunnerTrapper:field.GunnerTrapper,...Object.fromEntries(Object.entries(learn).slice(0,3))}
const regular=['center','arena','open','physics','clean']
const varied=['near','sampled','far','lag3','lag5','lag7','lag8','half','thin','longView']
const gaps=['loss','short','uneven','jitter','burst']
const solo=['soloLoss','soloBurst','arenaLoss','arenaFive','openFive','arenaEight']
const all=Object.fromEntries(Object.keys(settings).map(k=>[k,equip(Zenith,k)]))
const {Cinder,CinderLearn,CinderLinear,CinderEarly,CinderFull,CinderFlat,CinderQuick,CinderLate,CinderHidden,CinderMass}=all
const main={Strand,Five,Zenith,CinderLinear,Cinder,CinderLearn}
const study={Zenith,Cinder,CinderLearn,CinderMass,CinderFlat,CinderQuick,CinderLate,CinderHidden}
const classic={Strand,Five,Zenith,CinderEarly,CinderFull}
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  pilot:panel(2008200000,3,subset,['near','burst','lag5','arenaLoss'],main),
  regular:panel(2008201000,4,subset,regular,classic),
  change:panel(2008202000,2,subset,['sampled','loss','lag7','soloBurst'],study),
  typical:panel(2008203000,12,stock,[...varied,...gaps,...solo],main),
  shift:panel(2008204000,2,other,['sampled','burst','lag5','arenaLoss'],main),
  stock:panel(2008210000,48,stock,[...varied,...gaps,...solo],main),
  familiar:panel(2008213000,10,learn,[...varied,...gaps],study),
  other:panel(2008216000,10,other,varied,main),
  loss:panel(2008219000,16,other,gaps,main),
  solo:panel(2008222000,14,other,solo,main),
  stable:panel(2008225000,20,other,regular,classic)
}
export function report(k,base='Zenith'){
  const spec=panels[k],games=check(spec,read('season7/cinder/'+k+'.json'))
  assert.ok(Object.hasOwn(games,base))
  for(const [id,rows] of Object.entries(games)){
    const {after:a,delta:d}=table(rows,games[base],spec.seed,false)
    const {interval:t}=cluster(rows,games[base],spec.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(q=>(q*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const tape=streams(Object.keys(subset),2008290000,subset,Strand,['center','near','burst','lag7','jitter'])
    save('season7/cinder/cost.json',measure(tape,{...main,CinderFull},5))
  }else await experiment('cinder',panels)
}
