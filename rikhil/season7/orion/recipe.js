import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {check} from '../polar/bench.js'
import {cluster} from '../lumen/audit.js'
import {trainingLines} from '../sundial/pressure.js'
import {rivals} from '../gust/recipe.js'
import {field,Strand,actors} from '../strand/study.js'
import {Lumen} from '../lumen/recipe.js'
import {Shield} from '../kepler/phase.js'
import {playable} from '../vega/playable.js'
import {playable as lyra} from '../lyra/playable.js'
import {soloFeeds} from './feeds.js'

const {Vortex,Haven2}=actors
export const Vega=playable('Vega',read),VegaStrand=playable('VegaStrand',read)
const VegaWide=playable('VegaWide',read)
const broad={Lumen,Shield,Vega,VegaWide,VegaStrand,Strand}
const inside={Haven2,Vortex,Strand,Lumen,Shield,Vega}
const names=['PentaShot','GunnerTrapper','Overlord','SpreadShot','Hunter','Triplet','Factory','Predator']
export const sample=Object.fromEntries(names.map(k=>[k,field[k]]))
const league=trainingLines()
const odd=['arenaOne','arenaThree','arenaFive','arenaSeven','openFive','centerFive','slowFive']
const even=['arenaHalf','arenaTwo','arenaEight','arenaTen','openEight','centerEight','slowEight']
const openers=['arenaFull','arenaHalf','arenaOne','arenaFive','arenaEight']
const normal=['arenaFull','arenaFive','arenaEight']
const varied=['soloJitter','soloLoss','soloBurst','soloDrop']
const fresh=rivals([...names.filter(k=>!['SpreadShot','Factory'].includes(k)),'Auto5','Streamliner','AutoGunner','Annihilator','Twin','Rocketeer'],1792690000,3)
function panel(seed,n,bench,conditions,players){
  assert.ok(conditions.every(k=>Object.hasOwn(soloFeeds,k)))
  return {seed,n,bench,conditions,players,limit:1500}
}
const irregular={Lumen,Blend:lyra('LyraBlend',read),Tree:lyra('LyraTree',read),Lyra:lyra('Lyra',read),
  Distribution:lyra('LyraDistribution',read),Actor:lyra('LyraActor',read)}
export const panels={
  dropped:panel(1792604000,6,sample,['arenaLoss','soloBurst','soloLoss'],irregular),
  different:panel(1792635000,6,field,['arenaLoss',...varied],irregular),
  against:panel(1792638000,6,league,['arenaLoss',...varied],irregular),
  first:panel(1792600000,3,sample,normal,broad),
  fixed:panel(1792601000,2,field,normal,{Lumen,Shield,Vega,VegaWide}),
  lead:panel(1792602000,2,league,normal,{Lumen,Shield,Vega,VegaWide}),
  test:panel(1792603000,2,sample,['arenaHalf','arenaOne','arenaTwo'],inside),
  classic:panel(1792610000,5,field,openers,inside),
  duel:panel(1792613000,5,league,openers,inside),
  hard:panel(1792616000,9,{Haven2,Vortex,Strand,Lumen,Shield,Vega},[...odd,...even],broad),
  odd:panel(1792620000,5,fresh,odd,broad),
  even:panel(1792623000,5,fresh,even,broad),
  opponents:panel(1792626000,6,league,normal,broad),
  full:panel(1792629000,6,field,normal,broad),
  control:panel(1792632000,5,fresh,varied,inside)
}
export function report(key,reference='Lumen'){
  const p=panels[key],g=check(p,read('season7/orion/'+key+'.json'))
  for(const [k,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g[reference],p.seed,false)
    const {interval:r}=cluster(rows,g[reference],p.seed)
    const by=p.conditions.map(c=>{
      const games=rows.filter(v=>v.condition===c)
      return games.reduce((s,v)=>s+(1+v.result)/2,0)/games.length
    })
    console.log(key,k,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi,r.lo,r.hi,...by].map(z=>(100*z).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else await experiment('orion',panels)
}
