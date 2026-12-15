import assert from 'node:assert/strict'
import {writeFileSync,appendFileSync} from 'node:fs'
import {file,save} from '../../season6/common.js'
import {z} from '../builds.js'
import {path,training,schedule,play} from './game.js'
const rows=[],dest=file('runs/s7/undertow2-traces.jsonl'),start=performance.now()
writeFileSync(dest,'')
for(const job of schedule(training,1795510000,6,['burst','storm','drift','uneven','sampled','loss'])){
 const tape={frames:[],labels:[]}
 const game=play(job,training,null,tape)
 const labels=tape.labels.map(([x,y])=>[Math.round(z*x),Math.round(z*y)])
 const frames=tape.frames.map(f=>{
   const entities=f.entities.filter(q=>!q.self&&q.color===15).map(q=>[q.x,q.y,q.radius,q.sides])
   const b=entities.find(q=>q[2]===34&&q[3]===1)
   if(b){
     const [x,y]=labels[f.tick]
     assert.ok(Math.abs(x-b[0]-f.gridX)<=1&&Math.abs(y-b[1]-f.gridY)<=1)
   }
   return [f.tick,f.gridX,f.gridY,entities]
 })
 appendFileSync(dest,JSON.stringify({job,side:tape.side,frames,labels})+'\n')
 rows.push({...job,...game,frames:frames.length})
 if(rows.length%36===0){
   save(path('collection'),rows)
   console.log(rows.length,Math.round((performance.now()-start)/1000),'seconds')
 }
}
