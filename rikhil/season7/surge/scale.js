// One process per shard. The same batch indexes the same layouts across
// pilots, so simultaneous runs must use different output labels.
import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {interval} from '../stats.js'
import {match,plan} from './trials.js'

const modes=['center','open','physics','short','sampled','burst','uneven','half']
export function schedule(enemy,batch,n,shard,shards){
 assert.ok(['Auto','Gunner'].includes(enemy))
 assert.ok(Number.isInteger(batch)&&batch>=0&&batch<4)
 assert.ok(Number.isInteger(n)&&n>0&&n<=256)
 assert.ok(Number.isInteger(shard)&&Number.isInteger(shards)&&shard>=0&&shard<shards&&shards<=24)
 const seed=1469950000+batch*12288+(enemy==='Gunner'?6144:0)
 return ['','Wide','Fast'].flatMap((suffix,i)=>modes.flatMap((mode,j)=>{
   const k=i*8+j
   return k%shards===shard?plan(seed+k*256,n,enemy+suffix,mode):[]
 }))
}
const brief=({enemy,mode,seed,seat,result,ticks,timeout})=>({enemy,mode,seed,seat,result,ticks,timeout})
function summary(rows){
 const polar=rows.map(r=>r[0]),candidate=rows.map(r=>r[1])
 return {control:count(polar),candidate:count(candidate),delta:interval(candidate,polar)}
}
if(import.meta.main){
 const [enemy,b,n,path,label,part='0',size='1',configPath='season7/surge/auto0.json']=process.argv.slice(2)
 assert.match(label,/^[a-zA-Z0-9-]+$/)
 const pilot=read(path),config=read(configPath).config
 assert.equal(pilot.build.tank,42)
 assert.ok(config[enemy]&&!pilot.surgeTrap)
 const chunk=i=>'runs/s7/surge-scale-'+label+'-'+i+'.json'
 const spec={enemy,batch:+b,n:+n,path,label,shards:+size,config,pilot}
 if(part==='merge'){
   const rows=[]
   for(let i=0;i<+size;i++){
     const input=read(chunk(i))
     assert.deepEqual(input.spec,spec)
     const jobs=schedule(enemy,+b,+n,i,+size)
     assert.equal(input.rows.length,jobs.length)
     input.rows.forEach((pair,j)=>{
       assert.equal(pair.length,2)
       for(const {enemy,mode,seed,seat} of pair)assert.deepEqual({enemy,mode,seed,seat},jobs[j])
     })
     rows.push(...input.rows)
   }
   const output={spec,all:summary(rows),native:summary(rows.filter(([g])=>g.enemy===enemy)),
     variants:summary(rows.filter(([g])=>g.enemy!==enemy)),rows}
   save(chunk('merged'),output)
   console.log(output.all)
 }else{
   const jobs=schedule(enemy,+b,+n,+part,+size),rows=[]
   for(const job of jobs){
     const a=match(job,null,1500,pilot),c=match(job,config,1500,pilot)
     rows.push([brief(a),brief(c)])
     if(rows.length%32===0)save(chunk(part),{spec,rows})
   }
   save(chunk(part),{spec,rows})
   console.log(label,part,summary(rows))
 }
}
