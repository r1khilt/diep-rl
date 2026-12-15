// Probe whether the gap between two delivered frames signals poor forecasts.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {variants} from '../squint/challenge.js'
import {play} from '../squint/games.js'
import {schedule} from '../squint/evaluate.js'
import {compact} from '../ripple/report.js'
import {compare} from '../drift/report.js'
import {digest} from '../matched.js'
const pilot=read('models/aurora.json')
const {net}=read('season7/squint/scaled.json')
export const spread=recovery=>({...pilot,squint:{mode:'learned',net,...(recovery?{recovery}:{})}})
export const roster=variants(read('models/northstar.json'))
export const players={Aurora:pilot,Squint:spread(),Reset:spread({gap:5,wait:20}),Stop:spread({gap:6,wait:1600}),
  Double:spread({gap:5,wait:1600,repeat:2})}
export const profiles=['burst','jitter','loss','sparse','uneven','short']
export async function screen(){
 const seed=1287000000,n=8,limit=1500
 const {tasks,rows}=schedule(seed,n,profiles,Object.keys(roster))
 const jobs=rows.flatMap(q=>Object.keys(players).map(actor=>({...q,actor})))
 const records=Object.fromEntries(Object.keys(players).map(k=>[k,[]]))
 const stats=Object.fromEntries(Object.keys(players).map(k=>[k,{}]))
 const usage=await play(players,roster,limit,jobs,(g,i,u)=>{
   const id=jobs[i].actor,j=Math.floor(i/Object.keys(players).length)
   records[id][j]=g
   const group=stats[id][g.condition]??={active:0,changed:0,engaged:0}
   if(g.sample){
    group.active+=g.sample.active;group.changed+=g.sample.changed
    group.engaged+=Number(g.sample.changed>0)
   }
   if(u.jobs%128===0||u.jobs===jobs.length)console.log(u.jobs,u.ticks,u.ms)
 })
 assert.equal(usage.jobs,jobs.length)
 return {...compact({n,tasks,records,usage}),limit,stats,hash:digest({players,roster})}
}
if(import.meta.main){
 const out=process.argv[2]==='report'?read('runs/s7/polar-gap.json'):await screen()
 if(process.argv[2]!=='report')save('runs/s7/polar-gap.json',out)
 for(const [k,v] of Object.entries(compare(out,'Squint')))console.log(k,v.scores)
}
