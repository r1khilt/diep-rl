import {game} from '../lagoon/game.js'
import {School,Champion,One,Two,schedule,save,load} from './setup.js'
import {createCove} from './index.js'
export const defaults={start:90,ahead:24,heat:10,close:275,span:31,recover:35,
  mass:2.6,drive:.8,slide:1,pack:-1,track:.38,trust:.35,gain:.8}
export const options=[null,...[
 {mass:99,ahead:36,gain:1.6,trust:.1},{mass:99,ahead:0,trust:0},
 {},{pack:1},{drive:-.4,span:18,recover:52},{slide:1.95,track:1,span:43,pack:-.5},
 {ahead:60,track:2.5,gain:2,trust:.7},{trust:.12,gain:-.55,slide:1.5,pack:1},
 {slide:1.25,drive:.18,track:0,pack:-1,span:22,recover:64,mass:1.75}
].map(p=>({...defaults,...p}))]
export function design(stage){
  if(stage==='screen')return [1796510000,4,['center','open','clean','burst'],{School,Champion},Two,options]
  throw Error(stage)
}
export function play(task,rival,pilot,p){
  return game(pilot,rival,task,(a,side)=>p?createCove(p,side,a,pilot.build.stats[4]):a)
}
export function run(stage){
  const [seed,n,modes,bench,pilot,arms]=design(stage)
  const rows=[]
  for(const task of schedule(seed,n,modes,bench)){
    rows.push([task,arms.map(p=>play(task,bench[task.enemy],pilot,p))])
    if(rows.length%16===0){
      save(stage,{arms,rows})
      console.log(stage,rows.length,arms.map((_,i)=>rows.filter(([,g])=>g[i][0]>0).length))
    }
  }
  save(stage,{arms,rows})
}
if(import.meta.main)for(const stage of process.argv.slice(2))run(stage)
