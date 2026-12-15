import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {actor,digest} from '../cascade/config.js'
import {fit,score} from './index.js'

const train=[],held=[],sources=[]
let config,jobs=0,ticks=0
for(const run of (process.argv[2]||'01,02,03').split(',')){
 assert.match(run,/^[0-9]{2}$/)
 const name='runs/s7/cascade-r'+run
 const c=read(name+'-in.json')
 config??=c
 assert.equal(digest(c.train),digest(config.train))
 const hash=digest(c)
 assert.ok(!sources.includes(hash))
 sources.push(hash)
 let offset=0
 for(let i=0;i<Number(process.argv[3]||2);i++){
   const d=read(name+'-s'+String(i).padStart(3,'0')+'.json')
   assert.ok(d.done&&hash===d.hash&&d.offset===offset&&d.groups.length===2*d.n&&d.usage.jobs===6*d.n)
   for(const [k,row] of d.groups.entries()){
     const j=offset+(k>>1)
     assert.ok(row.seed===c.seed+j&&row.seat===k%2)
     if(row.first)(Math.floor(j/16)%4===3?held:train).push(row)
   }
   offset+=d.n
   jobs+=d.usage.jobs
   ticks+=d.usage.ticks
 }
}
const members=Array.from({length:8},(_,k)=>fit(train,1450000000+k))
const model={members,margin:0,penalty:.25}
const report={sources,jobs,ticks,train:train.length,held:held.length,validation:score(held,model)}
console.log(report)
save('season7/prismshift/local.json',actor(config,{model}))
save('season7/prismshift/training.json',report)
