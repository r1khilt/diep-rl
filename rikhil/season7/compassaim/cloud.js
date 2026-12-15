import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {jobs,opponent,path} from './roll.js'
import {key,hash} from './shard.js'
export function config(phase,rep,n,part,parts,limit){
 const policies={}
 for(const q of jobs(phase,rep,n,part,parts))
   policies[key(q,phase)]??=opponent(q.id,phase,q.i,rep)
 return {version:1,phase,rep,n,part,parts,limit,policies}
}
export function unpack(c,data){
 const {phase,rep,n,part,parts,limit}=c
 const {chunk,usage}=data
 assert.equal(data.done,true)
 assert.equal(data.signature,hash(c))
 assert.deepEqual([chunk.phase,chunk.rep,chunk.part,chunk.parts,chunk.n,chunk.limit],[phase,rep,part,parts,n,limit])
 assert.equal(chunk.rows.length,jobs(phase,rep,n,part,parts).length)
 assert.equal(usage.jobs,chunk.games)
 assert.equal(usage.ticks,chunk.ticks)
 save(path(phase,rep,part),chunk)
}
if(import.meta.main){
 const [mode,phase,r,n,p,l='1500']=process.argv.slice(2)
 assert.ok(['prepare','unpack'].includes(mode)&&Number.isInteger(+p)&&+p>0)
 for(let part=0;part<+p;part++){
   const c=config(phase,+r,+n,part,+p,+l)
   const name='compassaim-cloud-'+phase+'-'+r+'-'+part
   if(mode==='prepare')save('runs/s7/'+name+'-in.json',c)
   else unpack(c,read('runs/s7/'+name+'.json'))
   console.log(name)
 }
}
