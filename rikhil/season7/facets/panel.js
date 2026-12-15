import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {compact} from '../ripple/report.js'
import {play,layouts} from './games.js'
import {compare} from '../drift/report.js'
export const Polar=read('models/polar.json')
export const Beacon={...Polar,glint:{mode:'learned',net:read('season7/glint/network.json'),steer:false}}
export const roster=Object.fromEntries(Object.entries(read('season7/wild/first-wave.json').roster)
 .filter(([id])=>+id!==52).map(([id,w])=>[types[id].name.replaceAll(' ',''),w]))
export const modes=['standard','arena','open','lag','physics','arrival','burst','half']
export const Facets={...Beacon,facets:{mode:'select'}}
export const actors={Polar,Glint:Beacon,Facets}

export async function evaluate(seed,n,limit,conditions,enemies,ids){
 assert.ok(seed>=1400000000&&seed+n*conditions.length*enemies.length<=1410000000)
 const tasks=[]
 for(const condition of conditions)for(const enemy of enemies){
   assert.ok(Object.hasOwn(layouts,condition)&&Object.hasOwn(roster,enemy))
   tasks.push({seed,condition,enemy})
   seed+=n
 }
 const rows=tasks.flatMap(t=>Array.from({length:2*n},(_,i)=>({...t,seat:i%2,seed:t.seed+(i>>1)})))
 const jobs=ids.flatMap(actor=>rows.map(q=>({...q,actor})))
 const records=Object.fromEntries(ids.map(id=>[id,[]]))
 const usage=await play(actors,roster,limit,jobs,(g,i,u)=>{
   records[jobs[i].actor][i%rows.length]=g
   if(u.jobs%128===0)console.log(u.jobs,u.ticks,u.ms)
 })
 const data={...compact({n,tasks,records,usage}),limit}
 return data
}
if(import.meta.main){
 const [name,seed,n,enemies,ids='Glint,Polar',conditions=modes.join(','),limit=1500]=process.argv.slice(2)
 assert.match(name,/^facets-[a-z0-9-]+$/)
 const data=await evaluate(+seed,+n,+limit,conditions.split(','),enemies.split(','),ids.split(','))
 save('runs/s7/'+name+'.json',data)
 const first=ids.split(',')[0]
 for(const [k,q] of Object.entries(compare(data,first)))console.log(k,q.scores,q.points)
}
