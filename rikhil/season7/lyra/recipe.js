import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {table} from '../polar/paired.js'
import {cluster} from '../lumen/audit.js'
import {field} from '../strand/study.js'
import {trainingLines} from '../sundial/pressure.js'
import {Lumen} from '../lumen/recipe.js'
import {rivals} from '../gust/recipe.js'
import {model} from './scout.js'
import {options} from './decision.js'
import {verify,path} from './fit.js'
import {equip} from './index.js'
import {sets} from './rollout.js'

const build=rule=>equip(Lumen,model,rule)
const fixed=Object.fromEntries(options.slice(1).map((k,i)=>[k,build({fixed:i+1})]))
export const {Net,Short,Tree,Blend}=fixed
export function learned(key){
  const {models:m}=verify(key)
  return {Flat:build(m.flat),Attention:build(m.attention),Memory:build(m.memory),
    Lyra:build(m.both),Actor:build(m.actor),Distribution:build(m.distribution),
    Cautious:build({...m.both,margin:.018,risk:.35})}
}
const fresh=rivals(['PentaShot','Triplet','Streamliner','Annihilator','Auto5',
  'GunnerTrapper','Predator','Hunter'],1792385000,2)
const external=rivals(['Ranger','Spike','OctoTank','Sniper','TripleTwin','FlankGuard','Fighter','Assassin'],
  1792386000,2)
const lines=trainingLines(),feeds=['burst','jitter','loss','uneven','short']
const out=new Set(['warm','wide'].flatMap(k=>Object.values(sets[k].bench)).map(digest))
for(const pool of [fresh,external,sets.repeat.bench,sets.unseen.bench,sets.check.bench,lines,field])
  for(const w of Object.values(pool))assert.ok(!out.has(digest(w)))
const set=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
const warm=learned('warm')
const basic={Lumen,Net,Blend,Tree}
export const panels={
  trial:set(1792335000,2,fresh,['burst','jitter','loss'],{...basic,...warm}),
  correction:set(1792336000,3,sets.repeat.bench,feeds,{Lumen,Net,Blend,Tree,Short}),
  warmup:set(1792337000,2,sets.unseen.bench,feeds,{Lumen,Blend,...warm})
}
// The first comparison can be replayed while the larger collection runs.
// A large-data panel becomes available only after the export has verified.
if(existsSync(path('wide'))){
  const large=learned('wide')
  const compact={Lumen,Blend,Net,Flat:large.Flat,Lyra:large.Lyra,Actor:large.Actor,Distribution:large.Distribution}
  const full={...basic,...large}
  Object.assign(panels,{
    matched:set(1792338000,2,fresh,['jitter','burst','loss'],full),
    other:set(1792339000,2,external,['short','uneven','burst'],full),
    outside:set(1792357000,10,external,feeds,full),
    repeat:set(1792320000,4,sets.repeat.bench,feeds,full),
    unseen:set(1792325000,4,sets.unseen.bench,feeds,full),
    check:set(1792330000,4,sets.check.bench,feeds,full),
    class:set(1792340000,6,field,feeds,compact),
    league:set(1792343000,6,lines,feeds,compact),
    normal:set(1792346000,2,field,['center','near','half','lag1','lag5','longEven'],{Lumen,Blend,Lyra:large.Lyra}),
    growth:set(1792350000,5,sets.unseen.bench,feeds,{Lumen,Blend,Small:warm.Lyra,Lyra:large.Lyra,
      SmallActor:warm.Actor,Actor:large.Actor}),
    deep:set(1792353000,8,sets.check.bench,['jitter','burst','uneven'],compact)
  })
}
export function report(key,base='Lumen'){
  const spec=panels[key],g=check(spec,read('season7/lyra/'+key+'.json'))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g[base],spec.seed,false)
    const {interval:r}=cluster(rows,g[base],spec.seed)
    console.log(key,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi,r.lo,r.hi].map(z=>(100*z).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const streams0=streams(['Hunter','SpreadShot','GunnerTrapper','Rocketeer','Factory','Overlord'],
      1792370000,field,Lumen,['center','short','jitter','burst','near'])
    save('season7/lyra/cost.json',measure(streams0,panels.trial.players,7))
  }else await experiment('lyra',panels)
}
