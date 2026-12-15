import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {build} from '../season7/builds.js'
import {duel} from '../season6/duel.js'
import {opponents} from '../season7/league.js'
const saved=read('dashboard/s7-development.json')
const {bench,players}=read('season7/recipes/elite.json')
const roster={...bench,...players,Dance:players.dance}
test('Development table reconciles every pairing, class count and draw',()=>{
 const {reports,enemies,modes,n}=saved
 for(const [key,row] of Object.entries(reports)){
   assert.deepEqual(build(roster[key].build.tank,row.build.toReversed()),roster[key].build)
   const schedule=new Set(),total=[0,0,0]
   for(const [enemy,mode,...record] of row.records){
     assert.ok(enemies.includes(enemy)&&modes.includes(mode))
     assert.equal(record.reduce((a,b)=>a+b),2*n)
     schedule.add(enemy+'/'+mode)
     record.forEach((v,i)=>total[i]+=v)
   }
   assert.equal(schedule.size,enemies.length*modes.length)
   assert.deepEqual(total,[row.w,row.l,row.d])
   assert.equal(row.score.mean,(row.w+.5*row.d)/(row.w+row.l+row.d))
   assert.equal(row.away.total.games,1298)
   assert.equal(row.away.head.games,100)
 }
})
test('Development replays match saved game outcomes, duration and health',()=>{
 for(const {a,b,seed,seat,ticks,condition,result,trace} of saved.clips){
   const policies=[a,b].map(id=>typeof roster[id]==='string'?opponents[roster[id]]:roster[id])
   const game=duel({policies,seed,seat,condition,limit:saved.limit})
   assert.equal(game.ticks,ticks)
   assert.equal(game.result,result)
   assert.deepEqual(game.hp.map(Math.round),trace.at(-1).slice(1,3).map(p=>p[2]))
 }
})
