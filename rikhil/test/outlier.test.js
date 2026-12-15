import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from '../season7/builds.js'
import {createWild} from '../season7/wild/index.js'
import {rng} from '../sim/engine.js'
import {train} from '../season7/outlier/screen.js'
import {schedule,objective,generation,original} from '../season7/outlier/train.js'

test('Outlier reserves balanced starts and rejects seed overflow',()=>{
 const starts=schedule(1520200000,3,train)
 assert.equal(new Set(starts.map(x=>x.seed)).size,24)
 const cells=Object.groupBy(starts,x=>x.mode+x.enemy)
 assert.equal(Object.keys(cells).length,8)
 for(const cell of Object.values(cells))assert.equal(cell.length,3)
 assert.throws(()=>schedule(1529999999,3,train))
})
test('Outlier mutates legal Auto Gunner stats deterministically',()=>{
 const gen=()=>generation([original],rng(1520100000),1.3,64)
 const players=gen()
 assert.deepEqual(players,gen())
 assert.equal(players.length,64)
 assert.equal(players[0],original)
 for(const w of players){
   assert.deepEqual(w.build,build(39,w.build.stats))
   const act=createWild(w,3000)
   const f={alive:true,tick:12,gridX:0,gridY:0,healthFraction:1,entities:[]}
   const a=act(f)
   assert.equal(act(f),a)
   for(const k of ['dx','dy','aimX','aimY'])assert.ok(Math.abs(a[k])<=1)
 }
})
test('Outlier prefers knockouts and rewards faster wins',()=>{
 const value=(result,ticks)=>objective([{result,ticks,hp:[0,0]}],original)
 assert.ok(value(1,1499)>value(0,1500))
 assert.ok(value(1,200)>value(1,400))
 assert.ok(value(-1,200)<value(-1,400))
})
