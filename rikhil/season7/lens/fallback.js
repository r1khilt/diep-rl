import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {preset,types} from '../builds.js'
import {compact} from '../ripple/report.js'
import {play} from './games.js'
import {schedule,players,print} from './evaluate.js'

// Four non-target classes that can present a similar stream of small rounds.
export async function fallback(c,fit,seed,n,limit){
 const roster=Object.fromEntries([39,40,41,50].map(k=>[types[k].name,{build:preset(k),pilot:{}}]))
 const modes=['standard','lag','arrival']
 const {tasks,rows}=schedule(seed,n,modes,Object.keys(roster))
 const actors=players(c,fit),ids=['Lens','Aurora']
 const jobs=ids.flatMap(actor=>rows.map(q=>({...q,actor})))
 const records={Lens:[],Aurora:[]}
 const usage=await play(actors,roster,limit,jobs,(g,i)=>{
   records[jobs[i].actor][i%rows.length]=g
 })
 const engaged=records.Lens.map((g,i)=>{
   if(!g.sample.changed){
     for(const key of ['ticks','hp','result'])assert.deepEqual(g[key],records.Aurora[i][key])
   }
   return g.sample.changed
 })
 const stats={engaged:engaged.filter(Boolean).length,changed:engaged.reduce((a,b)=>a+b,0)}
 return {...compact({n,tasks,records,usage}),limit,hash:fit.hash,engaged,stats}
}
if(import.meta.main){
 const [name,input,model]=process.argv.slice(2)
 assert.match(name,/^lens-[a-z0-9-]+$/)
 const data=await fallback(read(input),read(model),1314100000,6,1500)
 save('runs/s7/'+name+'.json',data)
 print(data,'Lens')
}
