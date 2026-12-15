import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {signature} from '../intercept/shard.js'
import {compact} from '../ripple/report.js'
import {compare} from '../drift/report.js'
import {play,profiles} from './games.js'

export function players(c,fit){
 assert.equal(fit.hash,signature(c))
 const make=params=>({...c.pilot,squint:{mode:'learned',net:fit.net,collect:true,...params}})
 return {Pilot:c.pilot,Squint:make({}),Coast:make({mode:'coast',net:undefined}),
   Pure:make({protect:0,block:0}),Cautious:make({tie:.12}),Half:make({only:'half'})}
}

export function schedule(seed,n,modes,enemies){
 assert.ok(Number.isSafeInteger(seed)&&seed>=1280000000&&Number.isSafeInteger(n)&&n>0&&
   seed+n*modes.length*enemies.length<=1290000000)
 const tasks=modes.flatMap(condition=>enemies.map(enemy=>{
   assert.ok(Object.hasOwn(profiles,condition))
   const q={seed,condition,enemy}
   seed+=n
   return q
 }))
 const rows=tasks.flatMap(q=>Array.from({length:n*2},(_,i)=>({...q,seed:q.seed+(i>>1),seat:i%2})))
 return {tasks,rows}
}

export async function evaluate(c,fit,seed,n,limit,modes,enemies,ids){
 const roster={...c.train,...c.held,Blend:read('season7/drift/blend.json'),Apex:read('models/apex.json'),
   Pioneer:read('models/pioneer.json')}
 const variants=players(c,fit)
 for(const key of enemies)assert.ok(Object.hasOwn(roster,key))
 for(const id of ids)assert.ok(Object.hasOwn(variants,id))
 assert.ok(seed>=c.seed+c.starts)
 const {tasks,rows}=schedule(seed,n,modes,enemies)
 const jobs=ids.flatMap(actor=>rows.map(q=>({...q,actor})))
 const records=Object.fromEntries(ids.map(id=>[id,[]]))
 const stats=Object.fromEntries(ids.map(id=>[id,{active:0,changed:0,engaged:0}]))
 const usage=await play(variants,roster,limit,jobs,(g,i,u)=>{
   const id=jobs[i].actor,slot=i%rows.length
   records[id][slot]=g
   if(g.sample){
     stats[id].active+=g.sample.active
     stats[id].changed+=g.sample.changed
     stats[id].engaged+=Number(g.sample.changed>0)
   }
   if(u.jobs%64===0||u.jobs===jobs.length)console.log(u.jobs,u.ticks,u.ms)
 })
 const data={...compact({n,tasks,records,usage}),limit,stats,hash:fit.hash}
 return data
}
export function print(data,id){
 for(const [key,q] of Object.entries(compare(data,id))){
   console.log(key,q.scores,q.points)
   for(const [k,v] of Object.entries(q.deltas))console.log('vs',k,v.points)
 }
 console.log(data.stats)
}
if(import.meta.main){
 const [name,input,model,seed,n,limit,modes,enemies,ids='Squint,Coast,Pure,Pilot']=process.argv.slice(2)
 if(name==='report')print(read(input),model??'Squint')
 else{
   assert.match(name,/^squint-[a-z0-9-]+$/)
   const data=await evaluate(read(input),read(model),+seed,+n,+limit,modes.split(','),enemies.split(','),ids.split(','))
   save('runs/s7/'+name+'.json',data)
   print(data,ids.split(',')[0])
 }
}
