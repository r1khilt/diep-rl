import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {panels as tactics} from '../season7/sundial/recipe.js'
import {panels} from '../season7/sundial/speed.js'
import {challenge,identity} from '../season7/sundial/challenger.js'
import {summary,unpack,ids} from '../season7/sundial/transport.js'
import {arm,path,pair} from '../season7/sundial/away.js'

test('Rapid 5 is a separate export that matches the two-seat development controller',()=>{
  const player=read('models/rapid5.json')
  assert.equal(digest(player),identity)
  assert.deepEqual(player,challenge())
  assert.deepEqual(player,arm('sibling','Rapid5').players.Rapid5)
  const spec={...panels.speed,players:{Rapid5:player}}
  const q=read('season7/sundial/speed.json'),rows=check(panels.speed,q)
  for(const seat of [0,1]){
    const i=rows.Rapid5.findIndex((g,j)=>g.seat===seat&&g.result!==rows.Five[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(spec,plan(spec)[i],'Rapid5'),q.records.Rapid5[i])
  }
})
test('Native and settled cameras use verified common starts and remain separate',()=>{
  for(const mode of ['native','settled']){
    for(const id of ['demo','sibling']){
      const {spec,games}=unpack(id,mode)
      assert.equal(games.Rapid5.length,id==='demo'?6:224)
      assert.deepEqual(Object.keys(spec.players),ids)
    }
    const out=summary('sibling',mode)
    for(const name of ['Rapid5','Rapid7']){
      const ref=pair('sibling',name)[mode].classes
      assert.deepEqual(out[name].delta,ref.delta)
      assert.equal(out[name].after.mean,ref.candidate.mean)
    }
  }
  const {Rapid5:r}=summary('sibling','native')
  assert.deepEqual([r.after.w,r.after.l,r.after.d],[188,32,4])
  assert.equal(r.starts,112)
  assert.throws(()=>unpack('sibling','native',k=>{
    const q=read(path('sibling',k))
    if(k==='Rapid5')for(const row of q.records[k].slice(0,4))row[3]='0123456789abcdef'
    return q
  }))
})
test('Matched timing streams and off-class intervention counts remain explicit',()=>{
  const q=read('season7/sundial/cost.json')
  assert.equal(q.streams.length,24)
  assert.equal(q.frames,q.streams.reduce((s,g)=>s+g.n,0))
  for(const k of ids){
    const t=q.results[k]
    assert.equal(t.cpu.length,q.rounds)
    assert.equal(t.medianCPU,t.cpu.toSorted((a,b)=>a-b)[2])
    assert.ok(t.p99>=t.p95&&t.p95>=t.medianWall)
  }
  const p=read('season7/sundial/isolation.json')
  const {Haven2,Sundial}=check(tactics.isolation,p)
  const changed=Sundial.filter((r,i)=>r.ticks!==Haven2[i].ticks)
  assert.deepEqual(changed.map(q=>q.enemy),['Triplet','Sprayer'])
  assert.equal(Haven2.length,3696)
  assert.ok(Sundial.every((r,i)=>r.result===Haven2[i].result))
})

test('Larger sibling comparison distinguishes opponent and class averages',()=>{
  for(const mode of ['native','settled']){
    const {spec,games}=unpack('crossed',mode)
    assert.equal(Object.keys(spec.bench).length,26)
    assert.equal(new Set(games.Haven2.map(g=>g.tank)).size,14)
    const {Rapid5:q}=summary('crossed',mode)
    assert.equal(q.starts,468)
    assert.equal(q.base.w,798)
    assert.equal(q.after.w,mode==='native'?804:801)
    assert.equal(q.after.d,8)
    assert.ok(q.delta.lo<0&&q.delta.hi>0)
    assert.notEqual((q.after.w+q.after.d/2)/936,q.after.mean)
    for(const name of ids){
      const r=games[name].filter(g=>g.enemy==='PentaShotV1')
      assert.equal(r.filter(g=>g.result<0).length,name==='Haven2'?0:10)
    }
  }
  const data=read('season7/sundial/rematch.json')
  const {Sundial,Haven2}=check(tactics.rematch,data)
  assert.equal(Sundial.length,2240)
  assert.equal(Sundial.filter(q=>q.result>0).length,891)
  assert.equal(Haven2.filter(q=>q.result>0).length,854)
})
