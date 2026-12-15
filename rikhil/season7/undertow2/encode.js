import assert from 'node:assert/strict'
import {createReadStream,writeFileSync,appendFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {file} from '../../season6/common.js'
import {tracker,angles,width,count,token} from './track.js'
const base='runs/s7/undertow2-',dest=file(base+'examples.bin')
const input=createReadStream(file(base+'traces.jsonl'))
writeFileSync(dest,'')
let n=0
for await(const line of createInterface({input})){
 const {job,side,frames,labels}=JSON.parse(line)
 const read=tracker(side),out=[]
 for(const [tick,gridX,gridY,row] of frames){
   const s=read({tick,gridX,gridY,entities:row.map(([x,y,radius,sides])=>({color:15,x,y,radius,sides}))})
   const x=[...s.h,...s.tokens.flat()]
   while(x.length<width+count*token)x.push(0)
   const targets=[]
   for(const h of angles){
     const q=labels[tick+h]
     const ok=q&&(s.known||s.shots.length)
     targets.push(ok?(q[0]-s.a)/180:0,ok?(q[1]-s.b)/180:0,ok?1:0)
   }
   out.push(...x,...targets)
 }
 const block=Float32Array.from([frames.length,+(job.enemy==='G1795990005'),...out])
 assert.equal(block.length,2+138*frames.length)
 appendFileSync(dest,Buffer.from(block.buffer));n++
}
assert.equal(n,432)
console.log(n,'sequences')
