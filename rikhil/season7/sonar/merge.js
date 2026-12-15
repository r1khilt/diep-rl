import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {expand} from '../ripple/report.js'
import {digest,packet} from './packet.js'
import {compare} from '../drift/report.js'

export function merge(shards){
 assert.equal(shards.length,4)
 const names=Object.keys(packet(0).actors)
 const games=Object.fromEntries(names.map(k=>[k,[]]))
 const usage={jobs:0,ticks:0},tasks=[],sources=[]
 for(const [i,s] of shards.entries()){
   const expected=packet(i)
   assert.equal(s.sha256,digest(expected))
   assert.deepEqual(s.tasks,expected.tasks)
   assert.equal(s.n,8)
   assert.equal(s.limit,1500)
   assert.equal(s.usage.jobs,6144)
   assert.ok(Number.isSafeInteger(s.usage.ticks)&&s.usage.ticks>=6144&&s.usage.ticks<=6144*1500)
   assert.deepEqual(Object.keys(s.games),names)
   for(const k of names){
     expand(s,k)
     games[k].push(...s.games[k])
   }
   usage.jobs+=s.usage.jobs
   usage.ticks+=s.usage.ticks
   tasks.push(...s.tasks)
   sources.push({sha256:s.sha256,usage:s.usage})
 }
 return {n:8,limit:1500,games,tasks,usage,sources}
}
if(import.meta.main){
 const tags=process.argv.length>2?process.argv.slice(2):[0,1,2,3].map(i=>'sonar-scale-'+i)
 for(const tag of tags)assert.match(tag,/^[a-z0-9_-]+$/)
 const merged=merge(tags.map(tag=>read('runs/s7/'+tag+'.json')))
 save('runs/s7/sonar-scale-panel.json',merged)
 console.log(merged.usage)
 const {scores,deltas}=compare(merged,'Sonar').all
 console.log(scores)
 for(const [name,d] of Object.entries(deltas))console.log(name,d.points)
}
