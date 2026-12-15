import {design,load} from './run.js'
import {game} from './game.js'
import {detect} from './index.js'
const {bench,players}=design('others')
for(const [task,g] of load('others').rows){
  if(!g[1][2])continue
  const check=detect()
  let seen=new Set(),t0,id
  game(players[0],bench[task.enemy],task,1500,f=>{
    if(t0!==undefined)return
    for(const o of f.entities)if(!o.self&&o.color===15&&o.sides===1)seen.add(o.radius)
    if(id=check(f))t0=f.tick
  })
  console.log(task.enemy,id,t0,[...seen].join())
}
