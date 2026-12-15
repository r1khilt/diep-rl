import {writeFileSync} from 'node:fs'
import {read} from '../../season6/common.js'
import {types} from '../builds.js'
import {Rapid5} from './run.js'
import {game} from './game.js'
const roster=read('season7/wild/first-wave.json').roster
const modes=['center','open','sampled','short','half','jitter','uneven','burst']
export function tasks(){
  return Object.keys(roster).map(Number).flatMap(id=>modes.flatMap((mode,i)=>[0,1].map(seat=>({
    id,mode,seat,seed:2105000000+id*100+i
  }))))
}
if(import.meta.main){
  const rows=tasks().map(task=>[task,game(Rapid5,roster[task.id],task)])
  const scores=Object.keys(roster).map(Number).map(id=>[types[id].name,id,rows.reduce((s,[task,g])=>s+(task.id===id?(1+g[0])/2:0),0)])
  scores.sort((a,b)=>a[2]-b[2])
  console.log(scores.slice(0,12))
  writeFileSync(new URL('./probe.json',import.meta.url),JSON.stringify({scores,rows}))
}
