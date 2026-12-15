import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {legal,preset,types} from '../builds.js'
import {play} from './games.js'
import {players} from './evaluate.js'
export async function controls(c,fit,id,seed=1314000000){
 const roster=Object.fromEntries(legal.filter(k=>k!==43).map(k=>[types[k].name,{build:preset(k),pilot:{}}]))
 Object.assign(roster,{Aurora:c.pilot,Cover:read('season7/phase/cover.json'),Direct:c.train.Direct})
 const modes=['standard','lag','arrival'],jobs=[]
 for(const condition of modes)for(const enemy of Object.keys(roster)){
   for(const seat of [0,1])jobs.push({seed,seat,condition,enemy,actor:id})
   seed++
 }
 const rows=[],challengers=players(c,fit)
 assert.ok(challengers[id].lens)
 const usage=await play(challengers,roster,500,jobs,(g,i)=>{
   rows[i]=[g.ticks,g.sample.active,g.sample.changed]
 })
 const counts={}
 for(const [i,[ticks,active,changed]] of rows.entries()){
   const {enemy}=jobs[i]
   const q=counts[enemy]??={ticks:0,engaged:0,active:0,changed:0}
   q.engaged+=Number(changed>0)
   q.active+=active;q.changed+=changed;q.ticks+=ticks
 }
 return {seed:jobs[0].seed,id,modes,limit:500,enemies:Object.keys(roster),usage,counts,rows}
}
if(import.meta.main){
 const [name,input,model,id]=process.argv.slice(2)
 assert.match(name,/^lens-[a-z0-9-]+$/)
 const data=await controls(read(input),read(model),id)
 save('runs/s7/'+name+'.json',data)
 console.log(data.usage,Object.entries(data.counts).filter(([k,q])=>q.engaged))
}
