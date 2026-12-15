import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {targets,file,run} from './games.js'
import {rank,bench,variant} from './search.js'
import {players as concepts} from './hypotheses.js'

export const firstModes=['center','physics','sampled','far','burst','uneven','jitter']
export const secondModes=['half','open','clean','sampled','physics','burst','jitter','loss']
export function selectPool(collection,local){
 const players={Haven2:null,Momentum:concepts.Momentum,Fan:concepts.Fan,Memory:concepts.Memory}
 const seen=new Set(Object.values(players).map(q=>JSON.stringify(q)))
 const add=(id,q)=>{
   const key=JSON.stringify(q)
   if(seen.has(key))return false
   players[id]=q;seen.add(key);return true
 }
 for(const {rounds,shard} of collection){
   assert.equal(rounds.length,11)
   const table=new Map()
   for(const [g,{data,ranking}] of rounds.entries()){
     assert.equal(data.config.seed,1941000000+100000*shard+1000*g)
     assert.deepEqual(rank(data),ranking)
     for(const [i,{id}] of ranking.slice(0,6).entries()){
       const p=data.players[id],key=JSON.stringify(p)
       const q=table.get(key)??{p,id:'S'+shard+'G'+g+id,score:0}
       q.score+=6-i;table.set(key,q)
     }
   }
   let selected=0
   const limit=collection.length===1?6:1
   for(const row of [...table.values()].sort((a,b)=>b.score-a.score)){
     if(add(row.id,row.p))selected++
     if(selected>=limit)break
   }
 }
 if(local)add('Earlier',local)
 return players
}
export function qualify(data){
 const players={Haven2:null}
 const seen=new Set()
 for(const q of rank(data).filter(q=>q.id!=='Haven2').slice(0,3)){
   const p=data.players[q.id]
   for(const [tag,settings] of [['',p],['Gaps',{...p,onlyGaps:true}],['Full',{...p,skipHalf:true}]]){
    const key=JSON.stringify(settings)
    if(seen.has(key))continue
    seen.add(key)
    players[q.id+tag]=settings
   }
 }
 return players
}
// The local result and the 14 completed islands are published separately.
// Use their stored order, independent of which remote worker finished first.
export function published(){
 const first=read('season7/auk/search-0.json'),bundle=read('season7/auk/islands.json')
 assert.equal(first.shard,0)
 assert.ok(bundle.done&&Object.keys(bundle.shards).length===14)
 const collection=[first,...Array.from({length:14},(_,i)=>bundle.shards[i+1])]
 collection.forEach((item,id)=>assert.equal(item.shard,id))
 return collection
}
export function choose(extended=false){
 const seed=extended?1948000000:1945000000,tag=extended?'merge-':''
 const collection=extended?published():[read(file('search-0'))]
 const initial=selectPool(collection,extended?read('season7/auk/local.json'):null)
 const data=run(tag+'short',initial,bench(seed+10000),seed,firstModes,3)
 const players=qualify(data)
 const rivals={...bench(seed+20000),Flare:variant('Hunter',seed+20002,1.55),Wing:variant('Predator',seed+20003,1.55)}
 const second=run(tag+'qualify',players,rivals,seed+30000,secondModes,3)
 const ranking=rank(second)
 const best=ranking.find(q=>q.id!=='Haven2')
 save(file(tag+'local'),players[best.id])
 console.log('Rankings',ranking.map(q=>[q.id,q.score,q.fitness]))
}
if(import.meta.main)choose(process.argv.includes('--merge'))
