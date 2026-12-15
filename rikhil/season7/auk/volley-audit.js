import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {schedule,baseline,targets} from './games.js'
import {modes} from '../polar/bench.js'
import {summarize,draw,rivals,others,difficult} from './verify.js'
import {digest} from '../matched.js'
const record=k=>read('season7/auk/volley-'+k+'.json')
assert.equal(digest(baseline),'f39ea3abc125b33591181d8ef07e284245b851351549baca0a405ae25a5d0cbf')
const seen=new Set(),all=Object.keys(modes),pool=rivals(1947700000)
let jobs=0,ticks=0,ms=0,paired=0
for(const [key,seed,bench,conditions,n] of [
 ['other',1947500000,others,['center','sampled','burst','physics','far'],2],
 ['fixed',1947600000,targets,all,12],
 ['screen',1947710000,pool,difficult,3],
 ['hard',1947800000,draw(record('screen'),pool),all,4]
]){
 const packet=record(key),{config,rows,usage}=packet
 const screen=key==='screen'
 assert.deepEqual(config,{seed,enemies:Object.keys(bench),conditions,n,limit:screen?1400:1500})
 const slots=schedule(config)
 for(const q of slots){
  const id=q.seed+'/'+q.seat
  assert.ok(!seen.has(id));seen.add(id)
 }
 assert.deepEqual(Object.keys(rows),screen?['Haven2']:['Haven2','Auk'])
 for(const row of Object.values(rows))assert.equal(row.length,slots.length)
 const games=Object.values(rows).flat()
 assert.equal(games.length,usage.jobs)
 assert.equal(games.reduce((a,g)=>a+g[1],0),usage.ticks)
 for(const [result,t,a,b] of games){
  assert.equal(result,Number(a>0)-Number(b>0))
  assert.ok(t>0&&t<=config.limit)
 }
 if(!screen){
  assert.equal(packet.guard,'volley')
  assert.deepEqual(packet.players.Auk,read('season7/auk/local.json'))
  for(const [i,g] of rows.Auk.entries())if(!g[4])assert.deepEqual(g,rows.Haven2[i])
  assert.deepEqual(JSON.parse(JSON.stringify(summarize(packet))),packet.report)
  paired+=slots.length
 }
 jobs+=usage.jobs;ticks+=usage.ticks;ms+=usage.ms
}
const cost=record('cost')
for(const k of ['Haven2','Auk'])assert.equal(cost.median[k],cost.groups.all[k].toSorted((a,b)=>a-b)[3])
console.log({jobs,ticks,ms,paired,frames:cost.frames,median:cost.median})
