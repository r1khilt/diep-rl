import assert from 'node:assert/strict'
import {schedule} from './games.js'
import {rank} from './search.js'
import {record,pool} from './select.js'
import {analyze} from './verify.js'

export function replay(partial=false){
 const seeds=new Set()
 let games=0,ticks=0
 const count=data=>{
   const {config,rows,usage}=data
   const slots=schedule(config)
   for(const q of slots)if(q.seat===0){
     assert.ok(q.seed>=1770000000&&q.seed<1780000000&&!seeds.has(q.seed))
     seeds.add(q.seed)
   }
   let sum=0,total=0
   for(const group of Object.values(rows)){
     assert.equal(group.length,slots.length)
     for(const [out,t,own,other,n] of group){
       assert.equal(out,Number(own>0)-Number(other>0))
       assert.ok(t>0&&t<=config.limit&&n>=0&&n<=t)
       sum+=t;total++
     }
   }
   assert.equal(sum,usage.ticks);assert.equal(total,usage.jobs)
   games+=total;ticks+=sum
 }
 for(const k of ['scout','probe','pace','sensitivity','negative','pilot'])count(record(k))
 const search=[record('search-0')]
 if(!partial)search.push(...record('first'),...record('second'))
 for(const shard of search)for(const {data,ranking} of shard.rounds){
   count(data);assert.deepEqual(rank(data),ranking)
 }
 if(!partial){
   const shortlist=record('select'),confirm=record('confirm')
   count(shortlist);count(confirm)
   assert.deepEqual(pool(search,record('sensitivity')),shortlist.players)
   const winner=rank(confirm).find(q=>q.id!=='Windrose')
   assert.deepEqual(record('local'),confirm.players[winner.id])
   for(const k of ['fixed','general','side']){
     const q=record(k)
     count(q)
     assert.deepEqual(q.players.Sextile,record('local'))
     assert.deepEqual(q.report,analyze(q))
   }
 }
 return {games,ticks,starts:seeds.size}
}
if(import.meta.main)console.log(replay(process.argv.includes('--partial')))
