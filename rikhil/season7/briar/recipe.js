import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {file,save,read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {Strand,field,actors} from '../strand/study.js'
import {core,classic,train,novel} from './data.js'
import {actions,equip} from './index.js'
import {path,audit} from './archive.js'

export function learned(stage){
  return Object.fromEntries(Object.entries(audit(stage).models).map(([k,w])=>[k,equip(Strand,w)]))
}
export const fixed=Object.fromEntries(actions.slice(1).map((k,i)=>[k,equip(Strand,{constant:i+1})]))
const {Vortex}=actors
const standard=['arena','clean','center','physics','open']
const gaps=['near','half','jitter','loss','burst','uneven']
const delayed=['lag3','lag7','lag8','lag10','longView']
const solo=['arenaLoss','soloJitter','arenaFive','arenaEight']
const panel=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
const pilot={Strand,...learned('briarpilot')}
const subset=Object.fromEntries(Object.entries(novel).filter(([k])=>k.endsWith('V0')||k.endsWith('V3')))
const controls=Object.fromEntries(Object.entries(field).filter(([,p])=>![31,33,35,44].includes(p.build.tank)))
export const panels={
  actions:panel(2007800000,4,core,['arena','center','near'],{Strand,...fixed}),
  first:panel(2007801000,4,classic,['arena','center','near'],pilot),
  varied:panel(2007802000,2,subset,['clean','near','jitter'],pilot),
  safety:panel(2007803000,2,controls,['arena','burst','lag7'],{Strand,Close:fixed.Close,Rank:pilot.Rank}),
  fixed:panel(2007804000,8,train,standard,{Strand,...fixed}),
  options:panel(2007805000,8,novel,standard,{Strand,...fixed}),
  short:panel(2007806000,8,novel,gaps,{Strand,...fixed}),
  base:panel(2007807000,8,classic,[...standard,...gaps],{Vortex,...pilot}),
  compare:panel(2007808000,3,novel,['arena','near','jitter'],{Strand,Range:fixed.Range,Track:fixed.Track,Rank:pilot.Rank,Monte:pilot.Monte}),
  widecheck:panel(2007809000,3,classic,[...standard,...gaps],{Strand,Range:fixed.Range,Track:fixed.Track,Rank:pilot.Rank})
}
for(const [i,[stage,key]] of [['briar','main'],['briarwide','wide'],['briarfull','full']].entries()){
  if(!existsSync(file(path(stage))))continue
  const seed=2007810000+i*15000
  const players={Strand,Track:fixed.Track,Range:fixed.Range,...learned(stage)}
  panels[key+'scan']=panel(seed+12000,3,subset,['arena','clean','near'],players)
  for(const [j,[name,bench,feeds,n]] of [['native',classic,standard,36],['train',train,standard,10],
    ['transfer',novel,standard,12],['loss',novel,gaps,10],['lag',novel,delayed,10],['solo',novel,solo,10]].entries())
    panels[key+name]=panel(seed+2000*j,n,bench,feeds,players)
}
export function report(k,base='Strand'){
  const c=panels[k],games=check(c,read('season7/briar/'+k+'.json'))
  assert.ok(Object.hasOwn(games,base))
  for(const [id,rows] of Object.entries(games)){
    const {after:a,delta:d}=table(rows,games[base],c.seed,false)
    const {interval:t}=cluster(rows,games[base],c.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(q=>(q*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const tape=streams(Object.keys(classic),2007890000,classic,Strand,['center','clean','near','jitter'])
    save('season7/briar/cost.json',measure(tape,{...pilot,Hold:fixed.Hold,Track:fixed.Track,Range:fixed.Range},5))
  }else await experiment('briar',panels)
}
