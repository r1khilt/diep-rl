import {save} from '../../season6/common.js'
import {path,training,schedule,play} from './game.js'
import {clock,release} from '../kittiwake/clock.js'
import {fan} from '../prismarc/fan.js'
const rows=[]
for(const job of schedule(training,1799500000,1,['lag1','lag5','thin','longView','sampled'])){
 const timer=clock(),watch=fan()
 let at=null,offset=null,prev
 const hist={}
 const wrap=(side,base)=>f=>{
   const a=base(f),s=timer.observe(f)
   if(watch(f))at??=f.tick
   if(s.c.points>=4)offset=s.c.offset
   const b=f.entities.find(q=>q.radius===34&&q.color===15&&!q.self&&q.sides===1)
   const event=release(f,s.ux,s.uy)
   if(b&&event){
     const line=Math.atan2(b.y,b.x)
     const miss=Math.abs(Math.atan2(Math.sin(event.angle-line),Math.cos(event.angle-line)))-event.group*Math.PI/12
     const q=hist[event.group]??=[0,0,0]
     q[0]++;q[1]+=Math.abs(miss);q[2]+=+(Math.abs(miss)<.17)
   }
   return timer.remember(s,a)
 }
 const game=play(job,training,wrap)
 rows.push({...job,...game,at,offset,hist})
 if(rows.length%14===0)save(path('survey'),rows)
}
