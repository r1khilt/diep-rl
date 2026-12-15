import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {compact} from '../ripple/report.js'
import {schedule,players,print} from './evaluate.js'
import {play} from './games.js'

export function variants(c,fit){
 const {Aim,Relay,Pilot}=players(c,fit)
 const alter=p=>({...Aim,glint:{...Aim.glint,...p}})
 return {Aim,Relay,Pilot,Center:alter({mode:'coast',net:undefined}),
   Radial:alter({simple:true}),Body:alter({hidden:false})}
}

export async function challenge(c,fit,seed,n){
 const modes=['standard','open','lag','arrival','burst','half','loss','uneven']
 const actors=variants(c,fit),ids=Object.keys(actors)
 const {tasks,rows}=schedule(seed,n,modes,['Ranger'])
 const jobs=ids.flatMap(actor=>rows.map(q=>({...q,actor})))
 const records=Object.fromEntries(ids.map(id=>[id,[]]))
 const limit=1500
 const usage=await play(actors,c.train,limit,jobs,(g,i,u)=>{
   records[jobs[i].actor][i%rows.length]=g
   if(u.jobs%128===0)console.log(u.jobs,u.ticks,u.ms)
 })
 const stats={}
 for(const [id,games] of Object.entries(records)){
   let engaged=0,changed=0
   for(const [i,g] of games.entries()){
     if(g.sample?.changed){engaged++;changed+=g.sample.changed}
     else for(const k of ['result','ticks','hp'])assert.deepEqual(g[k],records.Pilot[i][k])
   }
   stats[id]={engaged,changed}
 }
 return {...compact({n,tasks,records,usage}),limit,hash:fit.hash,stats}
}
if(import.meta.main){
 const [name,input,model,seed,n]=process.argv.slice(2)
 assert.match(name,/^glint-[a-z0-9-]+$/)
 const data=await challenge(read(input),read(model),+seed,+n)
 save('runs/s7/'+name+'.json',data)
 print(data,'Aim')
}
