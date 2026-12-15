import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {compact} from '../ripple/report.js'
import {schedule,players,print} from './evaluate.js'
import {play} from './games.js'

// Different fan settings on the same base. Restrict to irregular camera
// modes where Drift's fan decisions can actually activate.
export function variants(pilot){
 const rival=fan=>({...pilot,drift:{...pilot.drift,fan}})
 return {
   Northstar:pilot,
   Rush:rival({move:1,orbit:.45,gap:160,turn:29,drive:3.2,danger:2.8,margin:16,spin:3,lead:.8}),
   Retreat:rival({move:1,orbit:1.6,gap:480,turn:57,drive:2.5,danger:4,margin:21,blend:1,sharp:.7}),
   Clock:rival({move:0,sharp:2,blend:.4,spin:1,lead:.15,center:1.6})
 }
}
export async function challenge(c,fit,n,limit){
 const roster=variants(c.pilot),ids=['Squint','Pilot'],actors=players(c,fit)
 const conditions=['short','jitter','burst','loss','uneven'],enemies=Object.keys(roster)
 const {tasks,rows}=schedule(1285000000,n,conditions,enemies)
 const jobs=ids.flatMap(actor=>rows.map(q=>({...q,actor})))
 const probes=conditions.flatMap((condition,j)=>enemies.flatMap(enemy=>[0,1].map(seat=>({
   condition,seed:1285100000+j,enemy,seat,actor:'Pilot'
 }))))
 const records={Squint:[],Pilot:[]},terminals=[]
 const usage=await play(actors,roster,limit,[...jobs,...probes],(g,i,u)=>{
   if(i<jobs.length)records[jobs[i].actor][i%rows.length]=g
   else terminals[i-jobs.length]=[g.ticks,g.result,...g.hp]
   if(u.jobs%64===0||u.jobs===jobs.length+probes.length)console.log(u.jobs,u.ticks,u.ms)
 })
 const distinct=conditions.map((_,j)=>{
   const results=enemies.map((_,i)=>{
     const k=2*(j*enemies.length+i)
     return JSON.stringify(terminals.slice(k,k+2))
   })
   return new Set(results).size
 })
 return {...compact({n,tasks,records,usage}),hash:fit.hash,limit,
   controls:{seed:1285100000,conditions,enemies,terminals,distinct}}
}
if(import.meta.main){
 const [name,input,model]=process.argv.slice(2)
 assert.match(name,/^squint-[a-z0-9-]+$/)
 const data=await challenge(read(input),read(model),6,1500)
 save('runs/s7/'+name+'.json',data)
 console.log('Distinct controls',data.controls.distinct)
 print(data,'Squint')
}
