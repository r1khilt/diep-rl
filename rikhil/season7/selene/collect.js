import {writeFileSync,appendFileSync} from 'node:fs'
import {save,file} from '../../season6/common.js'
import {path,training,schedule,play} from './game.js'
const rows=[],dest=file('runs/s7/selene-tape.jsonl')
writeFileSync(dest,'')
for(const job of schedule(training,1799510000,3,['lag1','lag5','thin','longView','lag3'])){
 const tape={frames:[]},game=play(job,training,null,tape)
 const frames=tape.frames.map(f=>[f.tick,f.gridX,f.gridY,f.healthFraction,f.entities.filter(o=>!o.self&&[2,15].includes(o.color)&&o.sides===1&&[10,14,34].includes(o.radius)).map(o=>[o.x,o.y,o.radius,o.color])])
 appendFileSync(dest,JSON.stringify({job,side:tape.side,frames})+'\n')
 rows.push({...job,...game,n:frames.length})
 if(rows.length%14===0){
   save(path('collection'),rows)
   console.log(rows.length)
 }
}
