import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {preset,types} from '../builds.js'
import {compact} from '../ripple/report.js'
import {players,schedule,print} from './evaluate.js'
import {play} from './guard-games.js'

export async function check(c,fit,seed,n,kind,wide=false){
 const {Lens,Aurora}=players(c,fit)
 const roster=kind==='stream'?{...c.train,...c.held}:Object.fromEntries(
   [39,40,41,50].map(k=>[types[k].name,{build:preset(k),pilot:{}}]))
 const modes=kind==='stream'?['standard','open','lag','arrival']:['standard','lag','arrival']
 const {tasks,rows}=schedule(seed,n,modes,Object.keys(roster))
 const actors={Guarded:{...Lens,lens:{...Lens.lens,wide}},Lens,Aurora},ids=Object.keys(actors)
 const jobs=ids.flatMap(actor=>rows.map(q=>({...q,actor})))
 const records={Guarded:[],Lens:[],Aurora:[]}
 const limit=1500
 const usage=await play(actors,roster,limit,jobs,(g,i)=>{
   records[jobs[i].actor][i%rows.length]=g
 })
 const flags=records.Guarded.map((g,i)=>{
   if(!g.sample.rejected)for(const key of ['ticks','hp','result'])assert.deepEqual(g[key],records.Lens[i][key])
   if(!g.sample.changed)for(const key of ['ticks','hp','result'])assert.deepEqual(g[key],records.Aurora[i][key])
   return [Number(g.sample.rejected),g.sample.changed]
 })
 const stats={rejected:flags.filter(q=>q[0]).length,engaged:flags.filter(q=>q[1]).length}
 return {...compact({n,tasks,records,usage}),limit,hash:fit.hash,wide,flags,stats}
}
if(import.meta.main){
 const [name,input,model,seed,n,kind,version]=process.argv.slice(2)
 assert.match(name,/^lens-[a-z0-9-]+$/)
 const data=await check(read(input),read(model),+seed,+n,kind,version==='wide')
 save('runs/s7/'+name+'.json',data)
 print(data,'Guarded')
}
