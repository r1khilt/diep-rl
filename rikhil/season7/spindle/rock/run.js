import {readFileSync,writeFileSync} from 'node:fs'
import {read} from '../../../season6/common.js'
import {game} from './game.js'
import {paired} from './stats.js'
import {rng} from '../../../sim/engine.js'
import {mutate} from '../../wild/shards.js'
import {familyOf,opening} from '../../wild/field.js'
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const Rapid5=read('models/rapid5.json')
const Rock=read('season7/wild/first-wave.json').roster[55]
const all=['center','arena','open','physics','short','jitter','half','sampled','near','far','loss','burst','uneven','clean']
const lag=['short','jitter','loss','burst','uneven']
export const model=arc=>arc?{build:Rapid5.build,pilot:Rapid5,arc}:Rapid5
const arms=[null,...[[1.4,.2,.5,.8],[.65,1.4,1,.4],[.25,1.4,2,.3],[.9,.95,.2,.15],[.4,.65,.4,.9],[1.75,1.8,3,.5]].map(([arc,dodge,react,trust])=>({arc,dodge,react,trust,lag:true,bound:1.6,wall:3,stick:.75,inertia:.7,lead:10,age:17,gap:100}))]
const full=[null,...[[1.75,1.8,3,0],[2.4,1.4,3.5,0],[1.5,3,4,0],[1,2,3,32],[1.3,1.5,5,22]].map(([arc,dodge,react,only])=>({...arms[6],arc,dodge,react,only,lag:false}))]
const search=[null,...[[0,false,true],[.65,false,true],[.25,true,true],[.8,true,true],[.2,true,false],[0,true,false]].map(([sweep,aim,safe])=>({sweep,aim,safe,stale:12,reach:765,trust:.15,memory:62}))]
export function best(study){
  const scores=study.stats.map(r=>r.delta)
  return study.players[scores.indexOf(Math.max(...scores))+1]
}
const shifted=Object.fromEntries(Array.from({length:5},(_,i)=>['Rock'+i,mutate(Rock,familyOf(55),rng(2134200000+i),1.1+.18*i)]))
const stock=Object.fromEntries([0,1,2].map(i=>['Open'+i,opening(55,i)]))
const controls=Object.fromEntries([54,10,25,49,5,39,40,14,20,29].map(id=>[id,opening(id,1)]))
function spec(stage){
  if(stage==='screen')return [2130000000,10,{Rock},lag,arms]
  if(stage==='full')return [2130100000,6,{Rock},all,full]
  if(stage==='search')return [2130200000,8,{Rock},['open','clean','sampled','burst'],search]
  const p=load('local'),duo=[null,p]
  return {repeat:[2130300000,12,{Rock},all,duo],novel:[2130400000,3,shifted,all,duo],
    stock:[2130500000,4,stock,all,duo],control:[2130600000,1,controls,all,duo],
    ablate:[2130700000,16,{Rock},['clean','open','sampled','burst'],[null,p,{...p,memory:-1},{...p,safe:false}]]}[stage]
}
export function design(stage){
  const [start,n,bench,modes,players]=spec(stage)
  const tasks=[]
  for(let i=0;i<n*modes.length;i++)for(const [j,enemy] of Object.keys(bench).entries())
    for(const seat of [0,1])tasks.push({enemy,seed:start+32*i+j,mode:modes[(i+j*3)%modes.length],seat})
  return {tasks,bench,players}
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  if(stage==='freeze'){
    writeFileSync(path('local'),JSON.stringify(best(load('search'))))
    continue
  }
  const {tasks,bench,players}=design(stage)
  const rows=tasks.map(task=>[task,players.map(p=>game(model(p),bench[task.enemy],task))])
  const stats=players.slice(1).map((_,i)=>paired(rows,0,i+1))
  console.log(stage,stats.map(g=>g.score))
  writeFileSync(path(stage),JSON.stringify({players,rows,stats}))
}
