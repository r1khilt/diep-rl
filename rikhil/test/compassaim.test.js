import test from 'node:test'
import assert from 'node:assert/strict'
import {ridge,decision,disjoint,digest} from '../season7/compassaim/fit.js'
import {observe,choose} from '../season7/compassaim/index.js'
import {collect,jobs,opponent,play,polar,solstice,ids} from '../season7/compassaim/roll.js'

test('CompassAim partitions starts and keeps seats together',()=>{
 const all=jobs('train',0,2,0,1)
 const pieces=Array.from({length:7},(_,i)=>jobs('train',0,2,i,7)).flat()
 pieces.sort((a,b)=>a.seed-b.seed||a.seat-b.seat)
 assert.deepEqual(pieces,all)
 assert.equal(new Set(all.map(q=>q.seed)).size,240)
 assert.throws(()=>jobs('test',9,1,0,1))
 const policies=phase=>({policies:ids.flatMap(id=>Array.from({length:phase==='train'?6:1},(_,i)=>digest(opponent(id,phase,i,0))))})
 disjoint(policies('train'),policies('dev'))
 disjoint(policies('train'),policies('test'))
 disjoint(policies('dev'),policies('test'))
 assert.throws(()=>disjoint(policies('test'),policies('test')))
})

test('CompassAim paired regression learns both sides and defaults to Solstice on ties',()=>{
 const vector=v=>[1,v,...Array(36).fill(0)]
 const rows=[0,1].flatMap(v=>Array.from({length:12},()=>({x:vector(v),rows:[[0,50,10,10],[v?1:-1,50,0,0],[v?-1:1,50,0,0]]})))
 const fit=ridge(rows,{core:false,lambda:.01,hp:0,margin:0})
 assert.equal(choose(fit,vector(0)),2)
 assert.equal(choose(fit,vector(1)),1)
 assert.equal(choose({...fit,margin:1},vector(1)),0)
 assert.equal(decision({x:null,rows:[[1,50,30,0]]},2).row[0],1)
})

test('CompassAim features depend only on camera prefix, side and the action candidates',()=>{
 const f={gridX:0,gridY:100,tick:2,entities:[{color:15,sides:1,radius:14,x:225,y:240}]}
 const actions=[0,1,2].map(i=>({aimX:i/2,aimY:.7}))
 const a=observe(3000)(f,actions)
 assert.equal(a.length,38)
 assert.ok(a.every(Number.isFinite))
 assert.deepEqual(a,observe(3000)({...f,mode:'other',seed:999,seat:1},actions))
})

test('CompassAim reproduces exact independent arms and identical predecision contexts',()=>{
 const {glint,...base}=solstice
 assert.deepEqual(base,polar)
 let active=0
 for(const [i,mode] of ['center','short','burst','half'].entries()){
   const q={id:22,mode,seed:1499920000+i,seat:i%2,i:0}
   const w=opponent(q.id,'train',0,0)
   const data=collect(q,w,230)
   if(data.x)active++
   for(const arm of [0,1,2]){
     const real=play(q,w,230,arm,true)
     const shadow=play(q,w,230,arm)
     assert.deepEqual(shadow.x,data.x)
     assert.deepEqual([shadow.result,shadow.ticks,...shadow.hp],[real.result,real.ticks,...real.hp])
     assert.deepEqual(decision(data,arm).row,[real.result,real.ticks,...real.hp])
   }
 }
 assert.ok(active>=2)
})

import {config} from '../season7/compassaim/cloud.js'
import {run,key} from '../season7/compassaim/shard.js'
test('CompassAim standalone shard uses the exact precomputed opponent and tallies actual games',async()=>{
 const c=config('train',8,1,7,120,120)
 const plan=jobs(c.phase,c.rep,c.n,c.part,c.parts)
 const value=await run(c)
 assert.equal(value.done,true)
 assert.deepEqual(value.chunk.rows,plan.map(q=>collect(q,c.policies[key(q,c.phase)],c.limit)))
 const games=value.chunk.rows.flatMap(q=>q.rows)
 assert.equal(value.usage.jobs,games.length)
 assert.equal(value.usage.ticks,games.reduce((a,q)=>a+q[1],0))
})

test('CompassAim full replication reconstructs all paired choices from the archive',async()=>{
 const {verify}=await import('../season7/compassaim/archive.js')
 const {read}=await import('../season6/common.js')
 const q=read('season7/compassaim/replication.json')
 assert.deepEqual(verify(q),{games:110880,ticks:56065056})
 assert.equal(q.all.games,7680)
 assert.equal(q.scores[3].w,6918)
 for(const d of q.all.deltas)assert.ok(d.lo>0)
 q.matched[0][0]=99
 assert.throws(()=>verify(q))
})
