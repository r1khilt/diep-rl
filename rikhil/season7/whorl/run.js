import {readFileSync,writeFileSync} from 'node:fs'
import {read} from '../../season6/common.js'
import {game} from './game.js'
import {paired} from './stats.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf,opening} from '../wild/field.js'
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const Rapid5=read('models/rapid5.json')
const Triplet=read('season7/wild/first-wave.json').roster[2]
const all=['center','arena','open','physics','short','jitter','half','sampled','near','far','loss','burst','uneven','clean']

export const model=whorl=>whorl?{build:Rapid5.build,pilot:Rapid5,whorl}:Rapid5
const arms=[null,...[
  [280,.95,25,14,56,.15],[410,1.2,35,16,75,.2],[200,.65,15,12,42,.1],
  [460,.55,25,12,45,.4],[340,1.5,60,20,100,.1],[180,1.5,35,18,80,.3],
  [270,.8,50,22,90,.65],[390,.9,5,8,38,.6]
].map(([gap,orbit,width,min,max,trust])=>({gap,orbit,width,min,max,trust}))]
const shifted=Object.fromEntries(Array.from({length:5},(_,i)=>['T'+i,mutate(Triplet,familyOf(2),rng(2078960000+i),1.1+.18*i)]))
const stock=Object.fromEntries([0,1,2].map(i=>['Open'+i,opening(2,i)]))
const controls=Object.fromEntries([1,10,25,49,5,39,40,14,20,29].map(id=>[id,opening(id,1)]))
function spec(stage){
  if(stage==='screen')return [2078000000,5,{Triplet},['center','open','physics','short','sampled','burst','uneven','half'],arms]
  if(stage==='fit')return [2078100000,10,{Triplet},['sampled','short','burst','uneven'],[null,...[1,5,6].map(i=>({...arms[i],guard:true}))]]
  const p=load('local'),duo=[null,p]
  return {repeat:[2078300000,12,{Triplet},all,duo],novel:[2078400000,6,shifted,["short","uneven","loss","jitter"],duo],
    stock:[2078500000,5,stock,["short","uneven","loss","jitter"],duo],control:[2078600000,2,controls,["short","uneven"],duo],
    ablate:[2078700000,30,{Triplet},["short","uneven"],[null,p,{...p,width:999}]]}[stage]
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
    const {players,stats}=load('fit')
    const gains=stats.map(q=>q.delta)
    writeFileSync(path('local'),JSON.stringify({...players[1+gains.indexOf(Math.max(...gains))],mixed:true}))
    continue
  }
  const {tasks,bench,players}=design(stage)
  const rows=tasks.map(task=>[task,players.map(p=>game(model(p),bench[task.enemy],task))])
  const stats=players.slice(1).map((_,i)=>paired(rows,0,i+1))
  console.log(stage,stats.map(g=>g.score))
  writeFileSync(path(stage),JSON.stringify({players,rows,stats}))
}
