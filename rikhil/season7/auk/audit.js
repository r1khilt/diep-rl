import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {file,schedule,targets,baseline} from './games.js'
import {digest} from '../matched.js'
import {rank,variant,bench,nextPool,environments} from './search.js'
import {players as initial} from './hypotheses.js'
import {selectPool,qualify} from './choose.js'
import {draw,rivals,summarize} from './verify.js'

const record=k=>read('season7/auk/'+k+'.json')
const canonical=v=>JSON.parse(JSON.stringify(v))
export function reconstruct(packet){
 const {rounds,seed,shard}=packet
 assert.equal(rounds.length,11)
 assert.equal(seed,1941000000+100000*shard)
 const r=rng(seed)
 let elites=Object.values(initial).filter(Boolean)
 for(const [g,{data,ranking}] of rounds.entries()){
   assert.deepEqual(data.config,{seed:seed+g*1000,n:1,limit:1250,enemies:['Hunter','Predator','Arc','Kite'],conditions:environments(g,shard)})
   const players=nextPool(elites,g,r,20)
   assert.deepEqual(canonical(players),data.players)
   assert.deepEqual(rank(data),ranking)
   elites=ranking.slice(0,5).map(q=>players[q.id])
 }
}
export function audit(){
 assert.equal(digest(baseline),'f39ea3abc125b33591181d8ef07e284245b851351549baca0a405ae25a5d0cbf')
 const seen=new Set(),stages={}
 const total={games:0,ticks:0,ms:0}
 function count(k,data){
  const {rows,config,usage}=data
  assert.deepEqual(Object.keys(rows),Object.keys(data.players))
  const slots=schedule(config)
  for(const q of slots)if(!q.seat){
   assert.ok(q.seed>=1940000000&&q.seed<1950000000&&!seen.has(q.seed))
   seen.add(q.seed)
  }
  let games=0,ticks=0
  for(const group of Object.values(rows)){
    assert.equal(slots.length,group.length)
    for(const [v,t,own,other,n] of group){
      assert.equal(v,Number(own>0)-Number(other>0))
      assert.ok(n>=0&&n<=t&&t<=config.limit&&t>0)
      games++;ticks+=t
    }
  }
  assert.equal(usage.jobs,games);assert.equal(usage.ticks,ticks)
  total.games+=games;total.ticks+=ticks;total.ms+=usage.ms
  stages[k]=usage
 }
 const search=record('search-0')
 reconstruct(search)
 for(const [i,q] of search.rounds.entries())count('generation'+i,q.data)
 for(const k of ['scout','probe','hypotheses','short','qualify','screen','fixed','hard','other'])count(k,record(k))
 const short=record('short'),final=record('qualify')
 assert.deepEqual(selectPool([search]),short.players)
 assert.deepEqual(qualify(short),final.players)
 const choice=rank(final).find(q=>q.id!=='Haven2')
 assert.deepEqual(record('local'),final.players[choice.id])
 const training=new Set()
 function add(bench){for(const q of Object.values(bench))training.add(digest(q))}
 add(targets)
 for(let i=0;i<11;i++)add(bench(search.seed+50000+2*i))
 add(bench(1945010000));add(bench(1945020000))
 add({Flare:variant('Hunter',1945020002,1.55),Wing:variant('Predator',1945020003,1.55)})
 const panel=draw(record('screen'),rivals(1946050000))
 const ids=new Set(Object.values(panel).map(digest))
 assert.equal(ids.size,8)
 for(const hash of ids)assert.ok(!training.has(hash))
 assert.deepEqual(Object.keys(panel),record('hard').config.enemies)
 for(const k of ['fixed','hard','other']){
   const data=record(k)
   assert.deepEqual(data.players.Auk,record('local'))
   assert.deepEqual(data.report,summarize(data))
 }
 const cost=record('cost')
 for(const item of Object.values(cost.groups))for(const name of ['Haven2','Auk']){
    assert.equal(item[name].length,7)
    assert.equal(item.median[name],item[name].toSorted((a,b)=>a-b)[3])
 }
 const original={...total,starts:seen.size}
 const extra={}
 for(const [tag,seed,guard] of [['guard-',1946700000,'fastLaunch'],['pair-',1947300000,'confirmed']]){
   const screen=record(tag+'screen')
   count(tag+'screen',screen)
   const hard=draw(screen,rivals(seed))
   for(const w of Object.values(hard))assert.ok(!training.has(digest(w)))
   assert.deepEqual(Object.keys(hard),record(tag+'hard').config.enemies)
   const before=total.games
   for(const name of ['other','fixed','hard']){
     const data=record(tag+name)
     count(tag+name,data)
     assert.equal(data.guard,guard)
     assert.deepEqual(data.players.Auk,record('local'))
     assert.deepEqual(data.report,summarize(data))
     data.rows.Auk.forEach((row,i)=>{
       if(!row[4])assert.deepEqual(row,data.rows.Haven2[i])
     })
   }
   for(const item of Object.values(record(tag+'cost').groups))for(const name of ['Haven2','Auk']){
     assert.equal(item[name].length,7)
     assert.equal(item.median[name],item[name].toSorted((a,b)=>a-b)[3])
   }
   extra[guard]=total.games-before+screen.usage.jobs
 }
 return {total,starts:seen.size,original,extra,choice:choice.id,training:training.size,heldOut:ids.size,stages}
}
if(import.meta.main){
 const report=audit()
 save(file('audit'),report)
 console.log(report)
}
