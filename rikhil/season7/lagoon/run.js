import {readFileSync,writeFileSync} from 'node:fs'
import {read} from '../../season6/common.js'
import {Vortex,builds} from './build.js'
import {createLagoon} from './index.js'
import {variants} from './adapt.js'
import {game} from './game.js'
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const save=(k,v)=>writeFileSync(path(k),JSON.stringify(v))
const W=read('season7/wild/first-wave.json').roster
const Rapid5=read('models/rapid5.json'),Haven2=read('models/haven2.json')
const School=read('season7/school/local.json')
export const primary={Vortex,Rapid5,Haven2,School,Factory:W[52],Penta:W[14],Triplet:W[2],Auto5:W[40],Twin:W[1],Rocketeer:W[55]}
export const regular=['center','open','clean','arena','physics']
export const half=['half','sampled','near','far']
export const irregular=['burst','jitter','loss','uneven','short']
export function design(stage){
  if(stage==='screen')return [2145500000,2,['center','sampled','burst','jitter'],primary,builds]
  const [{id},{id:second}]=load('rank')
  if(stage==='adapt'){
    const {School,Factory,Penta,Triplet,Auto5,Twin}=primary
    return [2145510000,3,['center','open','sampled','burst','jitter'],{School,Factory,Penta,Triplet,Auto5,Twin},variants(id)]
  }
  const Lagoon={...builds[id],lagoon:load('local').selected}
  const arms={Vortex,[id]:builds[id],[second]:builds[second],Lagoon}
  if(stage==='repeat')return [2145550000,4,[...regular,...half,...irregular],primary,arms]
  throw Error(stage)
}
export function tasks(seed,n,modes,bench){
  const tasks=[]
  for(let j=0;j<n;j++)for(const mode of modes)for(const enemy of Object.keys(bench)){
    for(const seat of [0,1])tasks.push({mode,enemy,seed,seat})
    seed++
  }
  return tasks
}
export function play(task,bench,player){
  const {lagoon,...pilot}=player
  return game(pilot,bench[task.enemy],task,(base,side)=>lagoon?createLagoon(lagoon,side,base):base)
}
export function run(stage,[seed,n,modes,bench,players]){
  const ids=Object.keys(players),rows=[]
  for(const q of tasks(seed,n,modes,bench)){
    const games=Object.values(players).map(p=>play(q,bench,p))
    rows.push([q,games])
    if(rows.length%(2*Object.keys(bench).length)===0){
      save(stage,{ids,rows})
      console.log(stage,q.mode,rows.length,ids.map((_,j)=>[1,0,-1].map(r=>rows.filter(g=>g[1][j][0]===r).length)))
    }
  }
}

if(import.meta.main)for(const stage of process.argv.slice(2))run(stage,design(stage))
