import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {mutate,rank,variant} from './search.js'
import {players as anchors} from './pace.js'
import {targets,file} from './games.js'
import {record} from './select.js'
import {held} from './verify.js'
import {replay} from './replay.js'

const normalized=x=>JSON.parse(JSON.stringify(x))
export function reconstruct(shards){
 assert.equal(shards.length,15)
 const seen=new Set([digest(targets.Rocketeer)])
 let variants=0
 for(const [index,s] of shards.entries()){
   assert.equal(index,s.shard)
   assert.equal(s.seed,1771000000+100000*index)
   assert.equal(s.gens,10);assert.equal(s.rounds.length,10);assert.equal(s.size,16);assert.equal(s.n,2)
   let elites=[{lock:true,correction:0,trust:2,danger:16,gap:0,orbit:0,margin:45},...Object.values(anchors).filter(Boolean)]
   const random=rng(s.seed)
   for(const [g,{data,ranking}] of s.rounds.entries()){
     assert.deepEqual(data.config,{seed:s.seed+g*1000,n:2,limit:1200,enemies:['Rocketeer','RocketeerV0'],conditions:['jitter','loss','burst','uneven']})
     const actors={}
     for(let j=0;j<s.size;j++){
       actors['A'+j]=elites[j]??mutate(elites[Math.floor(random()*elites.length)],random,g%3===1?.24:.12)
     }
     assert.deepEqual(normalized(actors),data.players)
     assert.deepEqual(rank(data),ranking)
     elites=ranking.slice(0,4).map(q=>actors[q.id])
     seen.add(digest(variant(s.seed+50000+g)))
     variants++
   }
 }
 for(const seed of [1770555000,1770602000,1776000000,1776000001,1776000010,1776000011,1776000012])seen.add(digest(variant(seed)))
 const fresh=new Set()
 for(const [name,actor] of Object.entries(held)){
   if(name==='Rocketeer')continue
   const key=digest(actor)
   assert.ok(!seen.has(key)&&!fresh.has(key),'Encountered a repeated evaluation opponent')
   fresh.add(key)
 }
 return {variants,uniqueDevelopment:seen.size,uniqueHeldOut:fresh.size}
}
export function audit(){
 const shards=[record('search-0'),...record('first'),...record('second')]
 const identities=reconstruct(shards)
 const shortlist=record('select'),confirmation=record('confirm')
 const top=rank(shortlist).filter(q=>q.id!=='Windrose').slice(0,3)
 assert.deepEqual(Object.keys(confirmation.players),['Windrose',...top.map(q=>q.id)])
 for(const q of top)assert.deepEqual(confirmation.players[q.id],shortlist.players[q.id])
 const totals=replay()
 const timing=record('cost')
 for(const cell of Object.values(timing.groups))for(const id of ['Windrose','Sextile']){
   assert.equal(cell[id].length,7)
   assert.equal(cell[id].toSorted((a,b)=>a-b)[3],cell.median[id])
 }
 const stages={},search={}
 for(const shard of shards){
   const sum={jobs:0,ticks:0,ms:0}
   for(const q of shard.rounds)for(const key of Object.keys(sum))sum[key]+=q.data.usage[key]
   search[shard.shard]=sum
 }
 for(const k of ['scout','probe','pace','sensitivity','negative','pilot','select','confirm','fixed','general','side'])stages[k]=record(k).usage
 const sum=items=>items.reduce((a,q)=>({jobs:a.jobs+q.jobs,ticks:a.ticks+q.ticks,ms:a.ms+q.ms}),{jobs:0,ticks:0,ms:0})
 const remote=sum(Object.values(search).slice(1)),local=sum([...Object.values(stages),search[0]])
 assert.equal(totals.games,remote.jobs+local.jobs)
 assert.equal(totals.ticks,remote.ticks+local.ticks)
 return {totals,local,remote,search,stages,identities,winner:rank(confirmation).find(q=>q.id!=='Windrose').id}
}
if(import.meta.main){
 const result=audit()
 save(file('audit'),result)
 console.log(result)
}
