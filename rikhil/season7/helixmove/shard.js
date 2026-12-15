import {play} from './games.js'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function schedule(c){
 const jobs=[]
 for(let i=0;i<c.n;i++){
   const condition=c.conditions[i%c.conditions.length],enemy=Object.keys(c.bench)[Math.floor(i/c.conditions.length)%2]
   const seed=c.seed+i,start=24+((Math.imul(i+131,3793)>>>0)%89)
   for(const seat of [0,1])for(const actor of Object.keys(c.players))jobs.push({seed,seat,enemy,condition,start,actor})
 }
 return jobs
}
export function pack(jobs,results){
 const rows=[]
 for(let i=0;i<jobs.length;i+=4){
   const {start,enemy,condition,seed,seat}=jobs[i],{sample}=results[i]
   const outcomes=[]
   for(const r of results.slice(i,i+4)){
     assert.deepEqual(r.sample.log,sample.log)
     assert.equal(r.marks[0],results[i].marks[0])
     const b=r.hp[0]-r.hp[1]
     const row=[...Array.from({length:3},(_,k)=>r.marks[k]??b),b,r.result,r.ticks].map(x=>Math.round(x*1000)/1000)
     if(!r.sample.changes&&outcomes.length)assert.deepEqual(row,outcomes[0].slice(0,6))
     outcomes.push([...row,r.sample.changes])
   }
   if(sample.log)assert.ok(sample.log.features.every(Number.isFinite))
   rows.push({seed,seat,start,enemy,condition,...sample.log,outcomes})
 }
 return rows
}
if(import.meta.main){
 const [name,file]=process.argv.slice(2)
 assert.match(name,/^helixmove[-a-z0-9]+$/)
 const c=JSON.parse(readFileSync(file))
 const jobs=schedule(c),results=[]
 const usage=await play(c.players,c.bench,c.limit,jobs,(r,i,u)=>{
   results[i]=r
   if(u.jobs%512===0)console.log(name,u.jobs,u.ticks,u.ms)
 })
 const rows=pack(jobs,results)
 const path='runs/s7/'+name+'.json'
 writeFileSync(path+'.tmp',JSON.stringify({hash:hash(c),rows,usage,done:true}))
 renameSync(path+'.tmp',path)
 console.log(usage,rows.filter(q=>q.features).length)
}
