import test from 'node:test'
import assert from 'node:assert/strict'
import {risks,apply,actions,createTrim} from '../season7/trim/index.js'
import {config,speeds,validate} from '../season7/trim/data.js'
import {schedule} from '../season7/gust/shard.js'
import {collect,play} from '../season7/gust/game.js'
import {panels,spec,trained,report} from '../season7/trim/study.js'
import {read} from '../season6/common.js'
import {audit} from '../season7/gust/archive.js'
import {plan as scheduleTest} from '../season7/gust/evaluate.js'
import {plan,check} from '../season7/polar/bench.js'
import {panels as cross} from '../season7/ballast/cross.js'
import {table} from '../season7/polar/paired.js'
import {match} from '../season7/polar/bench.js'

test('Trim keeps speed coverage balanced in each training cell, away from control and validation starts',()=>{
  const used=new Set()
  for(const k of ['trimcheck','trim','trimlarge']){
    const c=config(k),counts=validate(k)
    if(k==='trimlarge')assert.equal(counts.max,110592)
    let n=0
    for(let i=0;i<c.parts;i++){
      const shard=config(k,i)
      assert.equal(shard.pilot.build.stats[4],speeds[i%speeds.length])
      const rows=schedule(shard)
      n+=rows.length
      for(const t of rows)if(!t.seat){
        assert.ok(!used.has(t.seed))
        used.add(t.seed)
      }
    }
    assert.equal(n,counts.seats)
  }
  for(const seed of [1720100000,1786500000,1839999999,105000000])
    assert.throws(()=>schedule({...config('trim'),seed}))
  assert.throws(()=>schedule({...config('trim'),adapter:undefined}))
  assert.ok(!speeds.includes(panels.transfer.level))
  assert.ok(!speeds.includes(panels.unseen.level))
})

test('Trim exposes only public motion to the controller and leaves the command unchanged after a hit',()=>{
  const a=Object.freeze({fire:true,dx:0,dy:1,aimX:.55,aimY:0})
  const s={x:0,y:0,d:420,nx:1,ny:0,vx:3,vy:6,ux:0,uy:0,t:100,age:0,
    shots:[{r:14,x:280,y:20,u:-18,v:0,steps:1}],edge:800}
  const l={c:{half:true}}
  const r=risks(s,2)
  assert.ok(r[4]>0&&r[1]<r[4])
  assert.ok(risks({...s,shots:[{...s.shots[0],u:18}]},2).every(v=>v===0))
  assert.equal(apply(0,s,l,a,0,0),a)
  assert.equal(apply(9,s,l,a,0,.4),a)
  assert.ok(apply(9,s,l,a,0,0).aimY>apply(9,s,l,a,6,0).aimY)
  for(const i of actions.keys()){
    const q=apply(i,s,l,a,3,0)
    assert.ok([q.dx,q.dy].every(v=>[0,1,-1].includes(v)))
    assert.ok(Number.isFinite(q.aimX+q.aimY))
    assert.equal(q.fire,a.fire)
  }
  assert.throws(()=>createTrim({},3000,()=>a,8))
  assert.throws(()=>createTrim({stride:4},3000,()=>a,5))
})

test('Paired collection uses the actual equipped speed in the common decision state',()=>{
  for(const i of [0,2]){
    const c=config('trim',i),t=schedule(c)[0]
    const group=collect(c,t,'silent')
    assert.deepEqual(group,collect(c,t,'stock'))
    assert.equal(group.length,c.group)
    const first=group[0].rows[0]
    assert.equal(Buffer.from(first[3],'base64').readInt8(24),Math.round(c.pilot.build.stats[4]*60/7))
    const held=play(c,t,{policy:{constant:0,stride:c.stride}})
    assert.deepEqual([held.result,held.ticks,held.hp],[group[0].result,group[0].ticks,group[0].hp])
    const row=match({...c,players:{Main:c.pilot}},t,'Main')
    assert.deepEqual(row,[held.result,held.ticks,+held.timeout,...held.hp])
  }
})

test('Trim replays the learned corrections in the registry at training and unseen speeds',()=>{
  const p=trained('trim')
  const {arms,counts,summary}=audit('trim',p,'both',config)
  assert.deepEqual(counts,{jobs:3063,ticks:1665789,decisions:14283,active:765,informative:397})
  assert.equal(summary.count,264)
  assert.ok(summary.worst<1.2e-7)
  for(const k of ['dev','transfer']){
    const c=spec(k,arms),q=read('season7/trim/trim-'+k+'.json')
    const results=report(c,q)
    assert.ok(results.DoubleQ.delta.lo>0)
    assert.ok(results.DoubleQ.after.l>results.DoubleQ.base.l)
    const jobs=scheduleTest(c)
    const weights={...c.pilot,trim:arms.DoubleQ}
    const game={...c,players:{DoubleQ:weights}}
    const i=q.records.DoubleQ.findIndex(([v],j)=>v!==q.records.Pilot[j][0])
    assert.ok(i>=0)
    for(const j of [i,i^1])assert.deepEqual(match(game,jobs[j],'DoubleQ'),q.records.DoubleQ[j].slice(0,5))
  }
  p.manifest.shards[2].hash='stale'
  assert.throws(()=>audit('trim',p,'both',config))
})

test('Trim and Haven combinations keep the correct build and separate start blocks',()=>{
  const c=cross.crossover,packet=read('season7/ballast/crossover.json')
  const games=check(c,packet)
  for(const id of ['Windrose','Haven2','Hybrid7'])assert.equal(c.players[id].build.stats[4],7)
  for(const id of ['Plain5','Haven5','Trim5','Hybrid5'])assert.equal(c.players[id].build.stats[4],5)
  const t=table(games.Hybrid5,games.Haven2,c.seed)
  assert.ok(t.delta.lo<0&&t.delta.hi>0)
  assert.deepEqual([t.after.w,t.after.l,t.after.d],[457,23,0])
  const used=new Set()
  for(const spec of Object.values(cross))for(const r of plan(spec))if(!r.seat){
    assert.ok(!used.has(r.seed))
    used.add(r.seed)
  }
  assert.ok(used.size===240+1920)
})
