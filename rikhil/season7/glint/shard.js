import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {pack,signature,bytes} from '../intercept/shard.js'
import {play} from './games.js'

export function schedule(c,start,n){
 assert.ok(c.version===1&&[c.seed,c.starts,c.limit,start,n].every(Number.isSafeInteger)&&
   start>=0&&n>0&&start+n<=c.starts&&c.seed>=1380000000&&c.seed+c.starts<=1390000000&&
   c.limit>100&&c.limit<=1500)
 const roster=Object.keys(c.train)
 assert.ok(roster.every(k=>!c.held[k]))
 return Array.from({length:n*2},(_,i)=>{
   const j=start+(i>>1),enemy=roster[j%roster.length],condition=c.modes[Math.floor(j/roster.length)%c.modes.length]
   return {actor:'Record',enemy,seed:c.seed+j,seat:i%2,condition}
 })
}
export async function collect(name,c,start,n){
 assert.match(name,/^glint-[a-z0-9-]+$/)
 const jobs=schedule(c,start,n),games=[]
 const hash=signature(c),players={Record:{...c.pilot,glint:{mode:'record'}}}
 let labels=0,hidden=0,cropped=0
 await play(players,c.train,c.limit,jobs,(g,i,usage)=>{
   const task=jobs[i]
   assert.deepEqual([g.seed,g.seat,g.condition],[task.seed,task.seat,task.condition])
   const packed=pack(g)
   const marks=g.sample.rows.map(q=>q.kind)
   games[i]={...packed,marks:Buffer.from(marks).toString('base64'),enemy:task.enemy}
   hidden+=marks.filter(k=>k===1).length
   cropped+=marks.filter(k=>k===2).length
   labels+=packed.n
   const done=usage.jobs===jobs.length
   if(done||usage.jobs%64===0)console.log(name,usage.jobs,usage.ticks,labels,hidden,cropped,usage.ms)
   if(done||usage.jobs%512===0)save('runs/s7/'+name+'.json',{done,hash,bytes,start,n,labels,hidden,cropped,usage,games})
 })
}
if(import.meta.main){
 const [name,input,start,n]=process.argv.slice(2)
 await collect(name,read(input),+start,+n)
}
