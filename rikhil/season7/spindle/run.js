import {readFileSync,writeFileSync} from 'node:fs'
import {read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf,opening} from '../wild/field.js'
import {game} from './game.js'
import {paired} from './stats.js'
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const Rapid5=read('models/rapid5.json')
export const Auto=read('season7/wild/first-wave.json').roster[39]
const modes=['center','arena','open','physics','short','jitter','half','sampled','near','far','loss','burst','uneven','clean']
export const model=spindle=>spindle?{build:Rapid5.build,pilot:Rapid5,spindle}:Rapid5
const screen=[null,...[[22,1,0,.3,80],[14,0,.7,.2,75],[36,1,.4,.1,0],[16,0,-1,0,175],[42,-1,0,.5,65],[18,1,1.4,.6,70]]
.map(([look,bend,follow,damp,gap])=>({look,bend,follow,damp,gap,trust:.22}))]
export function pick(packet){
  const scores=packet.stats.map(g=>g.delta)
  return packet.arms[1+scores.indexOf(Math.max(...scores))]
}
const mutants=Object.fromEntries(Array.from({length:5},(_,i)=>['New'+i,mutate(Auto,familyOf(39),rng(2109000000+i),.8+.24*i)]))
const control=Object.fromEntries([20,40,41,54,55,5,29,14].map(id=>[id,opening(id,1)]))
const other={Quick:opening(39,0),Mobile:opening(39,1),Heavy:opening(39,2)}
export function design(stage){
  const [start,n,bench]=({
    screen:[2100000000,4,{Auto}],repeat:[2101000000,16,{Auto}],
    novel:[2102000000,4,mutants],opening:[2103000000,4,other],control:[2104000000,2,control]
  })[stage]
  const arms=stage==='screen'?screen:[null,load('local')]
  const tasks=[]
  for(let i=0;i<n*modes.length;i++)for(const [j,enemy] of Object.keys(bench).entries())
    for(const seat of [0,1])tasks.push({enemy,seed:start+16*i+j,mode:modes[(i+j*5)%modes.length],seat})
  return {tasks,bench,arms}
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  if(stage==='freeze'){
    const packet=load('screen')
    packet.stats=packet.arms.slice(1).map((_,i)=>paired(packet.rows,0,i+1))
    writeFileSync(path('screen'),JSON.stringify(packet))
    writeFileSync(path('local'),JSON.stringify(pick(packet)))
    continue
  }
  const {tasks,bench,arms}=design(stage)
  const rows=tasks.map(task=>[task,arms.map(p=>game(model(p),bench[task.enemy],task))])
  const stats=arms.slice(1).map((_,i)=>paired(rows,0,i+1))
  console.log(stage,stats.map(g=>g.score))
  writeFileSync(path(stage),JSON.stringify({arms,rows,stats}))
}
