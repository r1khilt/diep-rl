import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {streams,measure} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {rivals} from '../gust/recipe.js'
import {field} from '../strand/study.js'
import {trainingLines} from '../sundial/pressure.js'
import {playable as vega} from '../vega/playable.js'
import {names,playable} from './playable.js'

export const roster=Object.fromEntries(names.map(id=>[id,playable(id,read)]))
const {Aster,AsterFive,AsterHistory,AsterDamped,AsterFull,AsterNarrow}=roster
const Vega=vega('Vega',read),VegaWide=vega('VegaWide',read),VegaFull=vega('VegaFull',read),VegaStrand=vega('VegaStrand',read)
const matched={VegaWide,Aster,AsterHistory,AsterDamped}
const {AsterRim,AsterMap,AsterAim,AsterFree,AsterMapFive,AsterRimFive}=roster
const boundary={VegaWide,Aster,AsterRim,AsterMap,AsterAim,AsterFree}
const corrected={VegaWide,AsterRim,AsterMap,Vega,AsterRimFive,AsterMapFive}
const target={VegaWide,AsterAim,AsterMap,Vega,AsterAimFive:roster.AsterAimFive,AsterMapFive}
const two={VegaWide,Aster,Vega,AsterFive}
const builds={VegaWide,Aster,VegaFull,AsterFull,VegaStrand,AsterNarrow}
const focus=['GunnerTrapper','Overlord','Hunter','Triplet','SpreadShot','Factory','PentaShot','Predator']
const subset=keys=>Object.fromEntries(keys.map(id=>[id,field[id]]))
export const small=subset(focus)
const trained=trainingLines()
const peers=Object.fromEntries(Object.entries(trained).filter(([,p])=>p.build.tank===42))
const mixed=rivals(['Hunter','GunnerTrapper','Triplet','Predator','Twin','PentaShot','Overlord','Rocketeer',
  'Hybrid','AutoGunner','Sprayer','Auto5'],2007460000,4)
const solo=['arenaThree','arenaFive','arenaSeven','arenaEight','arenaTen','openEight','slowFive','centerEight']
const delay=['lag3','lag4','lag5','lag7','lag8','lag10','thin','displaced','longView','twinDelay']
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  first:panel(2007300000,2,small,['arenaFive','arenaEight','arenaTen'],matched),
  both:panel(2007301000,2,small,['lag3','lag7','lag10','thin'],two),
  controls:panel(2007302000,2,small,['arenaFull','soloLoss','jitter','half'],two),
  versus:panel(2007303000,2,peers,['arenaEight','arenaFive'],matched),
  direct:panel(2007304000,2,trained,['arenaEight','arenaFive'],two),
  compare:panel(2007306000,2,field,['lag8','lag5','lag10'],matched),
  edge:panel(2007307000,3,small,['arenaFive','arenaEight','arenaTen','lag5'],boundary),
  pair:panel(2007308000,2,small,['lag3','lag7','lag10','thin'],corrected),
  map:panel(2007309000,2,trained,['arenaEight','arenaFive'],corrected),
  wall:panel(2007349000,2,field,['arenaFive','arenaEight','lag7'],target),
  neutral:panel(2007351000,2,small,['arenaFull','soloLoss','jitter','half'],target),
  follow:panel(2007353000,4,mixed,solo,target),
  check:panel(2007356000,4,trained,delay,target),
  transfer:panel(2007310000,5,mixed,solo,matched),
  network:panel(2007313000,5,trained,solo,matched),
  classes:panel(2007316000,5,field,solo,two),
  timings:panel(2007319000,4,trained,delay,two),
  variations:panel(2007322000,4,mixed,delay,two),
  hand:panel(2007325000,5,field,delay,matched),
  mirrors:panel(2007328000,7,peers,solo,builds),
  shorter:panel(2007331000,4,trained,['arenaOne','arenaTwo','arenaThree','arenaFive','arenaSeven'],builds),
  margin:panel(2007334000,4,trained,solo,boundary),
  farther:panel(2007337000,5,mixed,solo,corrected),
  varied:panel(2007340000,4,mixed,delay,boundary),
  speed:panel(2007343000,4,trained,delay,corrected),
  alone:panel(2007346000,4,field,solo,corrected)
}
export function report(k,base='VegaWide'){
  const c=panels[k],games=check(c,read('season7/aster/'+k+'.json'))
  assert.ok(games[base])
  for(const [id,rows] of Object.entries(games)){
    const {after:v,delta:d}=table(rows,games[base],c.seed,false)
    const {interval:t}=cluster(rows,games[base],c.seed)
    console.log(k,id,v.w,v.l,v.d,...[v.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(q=>(100*q).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...args]=process.argv.slice(2)
  if(op==='report')args.forEach(k=>report(k))
  else if(op==='cost'){
    const tapes=streams(focus,2007470000,small,VegaWide,['center','lag5','lag8','longView'])
    save('season7/aster/cost.json',measure(tapes,{...matched,AsterRim,AsterMap},6))
  }else await experiment('aster',panels)
}
