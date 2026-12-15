import {readFileSync,writeFileSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {read} from '../../season6/common.js'
import {mutate} from '../wild/shards.js'
import {opening} from '../wild/field.js'
import {paired} from './stats.js'
import {game} from './game.js'
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const Vortex=read('models/vortex.json')
export const model=lantern=>lantern?{build:Vortex.build,pilot:Vortex,lantern}:Vortex
const Penta=read('season7/wild/first-wave.json').roster[14]
const mutateSet=(start,n)=>Object.fromEntries(Array.from({length:n},(_,i)=>['P'+i,mutate(Penta,'focus',rng(start+i),.95+.2*i)]))
const regular=['center','open','clean']
const all=['center','arena','open','physics','short','jitter','half','sampled','near','far','loss','burst','uneven','clean']
const safe={warm:5000,gap:1,range:0,duration:1,rest:0,floor:0,cool:0}
const options=[null,safe,...[
 [420,5000,0,0,0,0],[800,5000,0,0,0,0],
 [360,160,100,60,.55,315],[640,240,60,45,.4,250],
 [72,5000,0,90,.6,0]
].map(([warm,duration,rest,cool,floor,range])=>({...safe,warm,duration,rest,cool,floor,range}))]
function spec(stage){
  if(stage==='screen')return [2143500000,3,mutateSet(2143980000,4),regular,options]
  const p=load('local'),duo=[null,p]
  return {repeat:[2143550000,5,mutateSet(2143980100,8),regular,duo],
    fixed:[2143600000,8,{Penta},all,duo],
    control:[2143650000,1,Object.fromEntries([1,2,3,4,5,7,8,13,20,29,39,40,41].map(id=>[id,opening(id,1)])),regular,duo],
    ablate:[2143700000,3,mutateSet(2143980200,4),regular,[null,p,safe,{...p,cool:60,floor:.55}]]}[stage]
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
    const {players,stats}=load('screen')
    const gains=stats.map(q=>q.delta-.2*(q.wdl[1][2]-q.wdl[0][2])/q.n)
    writeFileSync(path('local'),JSON.stringify(players[1+gains.indexOf(Math.max(...gains))]))
    continue
  }
  const {tasks,bench,players}=design(stage)
  const rows=tasks.map(task=>[task,players.map(p=>game(model(p),bench[task.enemy],task))])
  const stats=players.slice(1).map((_,i)=>paired(rows,0,i+1))
  console.log(stage,stats.map(g=>[g.wdl,g.delta,g.active]))
  writeFileSync(path(stage),JSON.stringify({players,rows,stats}))
}
