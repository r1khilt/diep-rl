// Estimate dynamics from delivered frames, then compare with configured
// values outside the controller. No privileged observation reaches monitor.
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {read,save} from '../../season6/common.js'
import {group} from '../breakwater/fan.js'
import {monitor} from './clock.js'
const verify=process.argv[2]==='verify'
const Tidal=read('models/tidal.json'),make=duelWorker(),rows=[]
for(const [j,condition] of ['standard','physics'].entries())for(let i=0;i<(j?40:10);i++){
 const seed=1190000000+(verify?1000:0)+100*j+i,p=options(seed,condition)
 const sim=make(p,'center',[Tidal.build,Tidal.build])
 const watch=monitor(),a=createAgent(Tidal,p.side),b=createAgent(Tidal,p.side)
 let [f,g]=sim.observe()
 const trace=[],row={condition,seed,speed:p.projectileSpeedScale??1,reload:p.reloadScale??1,correct:0,old:0,total:0,stable:0,falseAlarms:0,missedLock:0}
 for(let t=0;t<150;t++){
   const s=trace[t]=watch(f,t)
   if(t===48||t===144)row[t]={scale:s.scale,n:s.n,ready:s.ready,times:s.times,period:s.period,offset:s.offset}
   if(t>=50){
     if(!trace[t-2].ready)row.missedLock++
     if(trace[t-2].group>=0&&s.match===undefined)row.falseAlarms++
   }
   if(s.match!==undefined){
     if(t>=50){
       row.correct+=Number(trace[t-2].group===s.match)
       row.old+=Number(group[(t-2)%16]===s.match)
       row.total++
     }
   }
   if(t>=48)row.stable+=Number(s.nominal)
   ;[f,g]=sim.step([a(f),b(g)])
 }
 rows.push(row)

}
save('runs/s7/adapt-'+(verify?'verify':'calibration')+'.json',rows)
for(const condition of ['standard','physics']){
 const sub=rows.filter(q=>q.condition===condition)
 const avg=fn=>sub.reduce((s,r)=>s+fn(r),0)/sub.length
 console.log(condition,avg(q=>q.correct/q.total),avg(q=>q.old/q.total),avg(q=>q[48].ready?1:0),
   [48,144].map(t=>[avg(q=>q[t].scale-q.speed),avg(q=>Math.abs(q[t].scale-q.speed))]))
}
