// Analyze disjoint match blocks. Condition-specific comparisons preserve
// the opponent mix, and pair both seats of the same start.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {expand} from '../ripple/report.js'
import {interval} from '../stats.js'

export function analyze(data){
 const groups=['all',...new Set(data.tasks.map(t=>t.condition))]
 const ids=Object.keys(data.games)
 assert.ok(ids.includes('Flip')&&ids.includes('Tidal'))
 const records=Object.fromEntries(ids.map(k=>[k,expand(data,k)]))
 assert.equal(data.usage.jobs,ids.length*data.tasks.length*2*data.n)
 const key=r=>r.enemy+'/'+r.condition
 const table={}
 for(const k of [...groups,...data.tasks.map(key)]){
   const rows=Object.fromEntries(ids.map(id=>[id,records[id]
     .filter(r=>k==='all'||k===r.condition||k===key(r))
     .map(r=>({...r,condition:key(r)}))]))
   const scores={},delta={},seed=data.tasks[0].seed
   for(const id of ids){
     const r=rows[id]
     scores[id]=[1,-1,0].map(v=>r.filter(g=>g.result===v).length)
     if(id!=='Flip')delta[id]=interval(rows.Flip,r,4000,seed)
   }
   table[k]={scores,points:interval(rows.Flip,null,4000,seed),delta}
 }
 return table
}

export function validate(data){
 const starts=new Set()
 for(const q of Object.values(data)){
   for(const block of q.tasks)for(let i=0;i<q.n;i++){
     const seed=block.seed+i
     assert.ok(seed>=1190060000&&seed<1200000000&&!starts.has(seed))
     starts.add(seed)
   }
 }
 const {stream,breakwater}=data
 assert.deepEqual(stream.games.Flip,stream.games.Tidal)
 assert.ok(stream.repeats.Flip.every(v=>v===2*stream.n))
 const standard=id=>expand(breakwater,id).filter(r=>r.condition==='standard')
 assert.deepEqual(standard('Still'),standard('Flip'))
 return starts.size
}
if(import.meta.main){
 const archive=process.argv[2]==='archive'
 const data=archive?Object.fromEntries(['breakwater','stream'].map(k=>[k,read('runs/s7/adapt-'+k+'.json')])):read('season7/adapt/robustness.json')
 console.log('Independent starts',validate(data))
 for(const [name,q] of Object.entries(data)){
   const report=analyze(q)
   for(const [key,r] of Object.entries(report)){
     console.log(name,key,r.scores)
     if(!key.includes('/'))console.log(r.points,r.delta)
   }
 }
 if(archive)save('season7/adapt/robustness.json',data)
}
