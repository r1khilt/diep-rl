import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {legal} from '../builds.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {Variable} from '../sirocco/extension.js'
import {Haven2} from '../sirocco/recipe.js'
import {opening,familyOf} from '../wild/field.js'
import {game} from './game.js'
const train={Octo:opening(5,1),Auto:opening(39,1)}
const modes=['center','arena','open','physics','short','jitter','half','sampled','near','far','loss','burst','uneven','clean']
const model=(radial,stream=radial)=>({build:Variable.build,pilot:Variable,spoke:{radial,stream}})
const common={drive:1,gap:95,turn:0,cut:.09,trust:.13,stale:15}
const screen=[common,{...common,turn:1.35,gap:220},{...common,turn:.75,gap:40},{...common,cut:.21},
  {stale:10,lead:.3},{stale:10,lead:.95},{...common,lead:.85}].map(q=>model(q))
const q=screen[2].spoke.radial
const fast=screen[3].spoke.radial
const altered=(seed,n,i=1)=>Object.fromEntries([5,39].flatMap(id=>Array.from({length:n},(_,j)=>[
  (id===5?'Octo':'Auto')+j,mutate(opening(id,i),familyOf(id),rng(seed+id*100+j),1.35)])))
const variants=altered(1969000000,3)
const controls=Object.fromEntries([4,3,8,14,20,40,41,29,2,1,18,13,9,24,23,7].map(id=>[id,opening(id,1)]))
const rapid={Auto:train.Auto,...Object.fromEntries(Object.entries(variants).filter(([id])=>id.startsWith('Auto')))}
const weave=[[.75,33,.09,0,0],[1.45,23,.09,0,0],[1.05,15,.1,.06,0],[1,48,.1,-.07,0],[1.2,34,0,-.04,.17],[.5,26,.1,-.05,.08],[.95,26,.05,.14,0]].map(([turn,period,cut,coast,track])=>model(fast,{...q,turn,period,cut,coast,track}))
const adaptive=(index,threshold=0)=>({...weave[index].spoke.stream,adapt:true,threshold})
const late={...fast,wait:210}
const candidates=[Variable,model(fast,q),model(fast,adaptive(5)),model(late,adaptive(6)),model(late,adaptive(5,.55))]
export const stages={fit:[1960500000,3,{...variants,...train},candidates],weave:[1960400000,3,rapid,[Variable,...weave]],check:[1960200000,2,variants,[Variable,model(q),model(fast,q)]],
  control:[1960300000,1,controls,[Variable,model(fast,q)]],screen:[1960100000,5,train,[Variable,...screen]]}

const path=key=>new URL('./'+key+'.json',import.meta.url)
// A duel stores result, elapsed ticks and the number of frames where
// the correction ran. Task metadata follows the deterministic schedule.
export function pack({rows,arms}){
  return {arms,packed:rows.map(([,games])=>games.map(([r,t,u])=>((r+1)*1501+t)*1501+u))}
}
export function load(key){
  const doc=JSON.parse(readFileSync(path(key)))
  if(!doc.packed)return doc
  const {tasks}=design(key)
  if(tasks.length!==doc.packed.length)throw Error('Incomplete Spoke record')
  return {arms:doc.arms,rows:tasks.map((q,i)=>[q,doc.packed[i].map(n=>[
    Math.floor(n/(1501*1501))-1,Math.floor(n/1501)%1501,n%1501])])}
}
export function choose(fit){
  const best=(prefix,field)=>{
    const rows=fit.rows.filter(([task])=>task.enemy.startsWith(prefix))
    const values=fit.arms.map((_,k)=>rows.reduce((s,[,g])=>s+g[k][0],0))
    return fit.arms[values.indexOf(Math.max(...values.slice(1)),1)][field]
  }
  return {radial:best('Octo','radial'),stream:best('Auto','stream')}
}
export function guarded(p){
  return {strict:true,radial:{...p.radial,wait:400},
    stream:{...p.stream,adapt:true,threshold:0,until:350}}
}
export function selective(p){
  return {...p,speed:6.8,hits:3,frames:25,release:700,radial:{...p.radial,wait:700}}
}
function panel(stage){
  if(Object.hasOwn(stages,stage))return stages[stage]
  const local=load('local'),p=model(local.radial,local.stream)
  if(stage==='rapid'||stage==='mirror'){
    const rapid5=JSON.parse(readFileSync(new URL('../../models/rapid5.json',import.meta.url)))
    const overlay=w=>({build:w.build,pilot:w,spoke:load('radial-only')})
    if(stage==='mirror')return [1968050000,2,{rapid5,Variable},[Variable,overlay(Variable),rapid5,overlay(rapid5)]]
    const mutants=altered(1969900000,4)
    const roster={OctoLight:train.Octo,OctoQuick:opening(5,0),OctoHeavy:opening(5,2),
      ...Object.fromEntries(Object.entries(mutants).filter(([k])=>k.startsWith('Octo')))}
    return [1968100000,6,roster,[rapid5,overlay(rapid5)]]
  }
  if(stage==='radial'){
    const locked={...p,spoke:load('radial-only')}
    const mutants=altered(1969700000,4)
    const roster={OctoLight:train.Octo,OctoQuick:opening(5,0),OctoHeavy:opening(5,2),
      ...Object.fromEntries(Object.entries(mutants).filter(([k])=>k.startsWith('Octo')))}
    return [1967900000,8,roster,[Variable,locked]]
  }
  if(stage==='speed'||stage==='audit'){
    const locked={...p,spoke:load('selective')}
    if(stage==='audit'){
      const ids=legal.filter(id=>id!==5&&id!==39)
      const roster=Object.fromEntries(ids.map(id=>[id,id===42?Variable:mutate(opening(id,2),familyOf(id),rng(1968800000+id),1.6)]))
      return [1968300000,1,roster,[Variable,locked]]
    }
    const rivals={AutoLight:train.Auto,OctoLight:train.Octo,
      AutoQuick:opening(39,0),OctoQuick:opening(5,0),AutoHeavy:opening(39,2),OctoHeavy:opening(5,2),
      ...altered(1969500000,4)}
    return [1967800000,8,rivals,[Variable,locked]]
  }
  if(['confirm','transfer','rare'].includes(stage)){
    const locked={...p,spoke:load('candidate')}
    if(stage==='confirm'){
      const rivals={AutoLight:train.Auto,OctoLight:train.Octo,
        AutoQuick:opening(39,0),OctoQuick:opening(5,0),AutoHeavy:opening(39,2),OctoHeavy:opening(5,2),
        ...altered(1969800000,4)}
      return [1967500000,6,rivals,[Variable,locked]]
    }
    const rare=stage==='rare'
    const ids=rare?[18,20,4,40,41,54,55,14]:legal.filter(id=>id!==5&&id!==39)
    const roster=Object.fromEntries(ids.flatMap(id=>Array.from({length:rare?3:1},(_,j)=>{
      const start=rare?j:1,seed=(rare?1968500000:1968600000)+100*id+j
      const opponent=id===42?Variable:mutate(opening(id,start),familyOf(id),rng(seed),1.4)
      return [id+'-'+start,opponent]
    })))
    return [rare?1968000000:1968200000,rare?2:1,roster,[Variable,locked]]
  }
  if(stage==='lane'){
    const base=load('guarded')
    const streams=[q,{...q,wait:350},{...q,risk:1.4,horizon:24},{...q,risk:4,horizon:28},
      {...q,turn:0,cut:.16,risk:3,horizon:26},{...weave[6].spoke.stream,risk:1.5,horizon:25}]
    const roster={...rapid,AutoQuick:opening(39,0),AutoHeavy:opening(39,2)}
    return [1967200000,2,roster,[Variable,...streams.map(stream=>({...p,spoke:{...base,stream}}))]]
  }
  if(stage==='retest'||stage==='outside'){
    const locked={...p,spoke:load('guarded')}
    if(stage==='outside')return [1967000000,1,panel('others')[2],[Variable,locked]]
    const shifted=altered(1969600000,3)
    const rivals={AutoLight:train.Auto,OctoLight:train.Octo,
      AutoQuick:opening(39,0),OctoQuick:opening(5,0),AutoHeavy:opening(39,2),OctoHeavy:opening(5,2),...shifted}
    return [1966000000,6,rivals,[Variable,locked]]
  }
  if(stage==='fresh')return [1961000000,18,train,[Variable,p,Haven2]]
  if(stage==='novel')return [1962000000,4,altered(1969300000,5),[Variable,p]]
  if(stage==='opening')return [1963000000,8,{Octo0:opening(5,0),Auto0:opening(39,0),Octo2:opening(5,2),Auto2:opening(39,2)},[Variable,p]]
  if(stage==='others'){
    const others=Object.fromEntries(legal.filter(id=>id!==5&&id!==39).map(id=>[id,id===42?Haven2:opening(id,0)]))
    return [1964000000,1,others,[Variable,p]]
  }
  throw Error('No such Spoke panel')
}
export function design(stage){
  const [start,n,bench,players]=panel(stage)
  const tasks=[]
  const span=Math.max(Object.keys(bench).length,16)
  for(let i=0;i<n*modes.length;i++)for(const [j,enemy] of Object.keys(bench).entries())for(const seat of [0,1]){
    tasks.push({mode:modes[(i+5*j)%modes.length],seed:start+span*i+j,seat,enemy})
  }
  return {tasks,players,bench}
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  if(stage==='isolate'){
    const {strict,radial}=load('selective')
    writeFileSync(path('radial-only'),JSON.stringify({strict,radial}))
    continue
  }
  if(stage==='protect'){writeFileSync(path('selective'),JSON.stringify(selective(load('candidate'))));continue}
  if(stage==='lock'){
    const study=load('lane')
    const scores=study.arms.map((_,i)=>study.rows.reduce((s,r)=>s+r[1][i][0],0))
    const selected=study.arms[scores.indexOf(Math.max(...scores.slice(1)),1)]
    writeFileSync(path('candidate'),JSON.stringify(selected))
    console.log('locked',selected)
    continue
  }
  if(stage==='guard'){writeFileSync(path('guarded'),JSON.stringify(guarded(load('local'))));continue}
  if(stage==='freeze'){
    const p=choose(load('fit'))
    writeFileSync(path('local'),JSON.stringify(p))
    console.log('selected',p)
    continue
  }
  const {tasks,players,bench}=design(stage)
  const rows=[],sum=players.map(()=>0)
  for(const task of tasks){
    const games=players.map((w,k)=>{
      const g=game(w,bench[task.enemy],task)
      sum[k]+=(g[0]+1)/2
      return g
    })
    rows.push([task,games])
    if(rows.length%280===0||rows.length===tasks.length)console.log(stage,rows.length,sum)
  }
  writeFileSync(path(stage),JSON.stringify(pack({arms:players.map(w=>w.spoke??null),rows})))
}
