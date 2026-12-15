import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {marlin} from '../season7/marlin/index.js'
import {design,pilot,test as novel,train} from '../season7/marlin/run.js'
import {contrast} from '../season7/marlin/report.js'
import {game} from '../season7/marlin/game.js'

const p=read('season7/marlin/local.json')
const base=Object.freeze({fire:true,dx:-1,dy:0,aimX:-.55,aimY:0})
const frame=(tick,...entities)=>({alive:true,tick,gridX:0,gridY:0,entities})
const item=(radius,x,sides=1)=>({color:15,sides,radius,x,y:0})
const body=item(31,420,4),unit=item(17,240),pellet=item(9,210)

test('Marlin only acts on camera signatures and caches repeated frames',()=>{
  let calls=0
  const actor=marlin(()=>{calls++;return base},3000,p)
  assert.equal(actor(frame(0,body)),base)
  const f=frame(1,body,unit),a=actor(f)
  assert.equal(actor(f),a)
  assert.equal(calls,2)
  assert.equal(a.dx,1)
  assert.equal(a.aimX,base.aimX)
  const other=marlin(()=>base,3000,p)
  for(let i=0;i<10;i++)assert.equal(other(frame(i,item(34,420),unit,pellet)),base)
})
test('Marlin requires several slow tracks before firing without a body',()=>{
  const actor=marlin(()=>base,3000,p)
  for(let i=0;i<3;i++)assert.equal(actor(frame(i,unit,pellet)),base)
  assert.equal(actor(frame(3,unit)),base)
  const a=actor(frame(4,unit,pellet))
  assert.notEqual(a,base)
  assert.equal(a.dx,base.dx)
  assert.ok(Number.isFinite(a.aimX+a.aimY))
})
test('Marlin intervals use paired seats within starting layouts',()=>{
  const rows=[0,1,2,3].map(i=>[{seed:1740000000+(i>>1),seat:i%2},[[0,12],[i<2?1:-1,17]]])
  const result=contrast(rows,1)
  assert.equal(result.delta,0)
  assert.deepEqual(result.ci95,[-.98,.98])
  rows[1][0].seed++
  assert.throws(()=>contrast(rows,1))
})
test('Marlin evidence binds the frozen pilot and disjoint rosters, layouts and weights',()=>{
  const report=read('season7/marlin/report.json')
  assert.equal(report.windrose,digest(pilot))
  assert.equal(report.fit.trials,8400)
  assert.equal(new Set([...Object.values(train),...Object.values(novel)].map(digest)).size,12)
  const seen=new Set()
  for(const key of ['fresh','novel','kite']){
    const {tasks,arms,spec}=design(key)
    assert.deepEqual(arms,[null,p])
    assert.deepEqual(arms,report[key].arms)
    assert.equal(tasks.length*2,report[key].trials)
    assert.ok(Object.values(spec.bench).every(q=>q.build.tank===52))
    for(const q of tasks)if(!q.seat){
      assert.ok(q.seed>=1740000000&&q.seed<1750000000&&!seen.has(q.seed))
      seen.add(q.seed)
    }
  }
})
test('Both seats reproduce the first independent Marlin start',()=>{
  const {tasks,arms,spec}=design('novel')
  assert.deepEqual(tasks.slice(0,2).map(task=>arms.map(p=>game(spec,task,p))),[
    [[1,134],[-1,229]],[[1,143],[1,89]]
  ])
})

import {verify} from '../season7/marlin/archive.js'
test('The three frozen Marlin panels reproduce their row digests, seat clusters and scores',()=>{
  const rows=read('season7/marlin/outcomes.json')
  assert.deepEqual(verify(rows),{jobs:42576,ticks:8823362})
  rows.kite[0][1]++
  assert.throws(()=>verify(rows))
})
