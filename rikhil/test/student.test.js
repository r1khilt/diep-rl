import {test} from 'node:test'
import assert from 'node:assert/strict'
import {duel} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {rng} from '../sim/engine.js'
import {setup} from '../season7/student/config.js'
import {columns,createStudent,choose} from '../season7/student/index.js'
import {fit} from '../season7/student/learn.js'
import {opponents} from '../season7/league.js'

const {policy,bench}=setup()
const fixed=code=>({...policy,student:{...policy.student,model:[{values:[0,1,2,3].map(j=>Number(j===code))}]}})
test('Student recombines only visible-frame actions, independently of absolute ticks',()=>{
  const actors=[0,1,2,3].map(i=>createStudent(fixed(i),3000))
  const shifted=createStudent(fixed(2),3000)
  const frame={gridX:0,gridY:0,tick:81,healthFraction:1,alive:true,entities:[
    {x:340,y:0,radius:34,sides:1,color:15},
    ...[200,240,290].map(y=>({x:660,y,radius:10,sides:1,color:15}))
  ]}
  const clone=structuredClone(frame)
  const [a,b,c,d]=actors.map(actor=>actor(frame))
  assert.notDeepEqual(a,b)
  assert.deepEqual(c,{...a,dx:b.dx,dy:b.dy})
  assert.deepEqual(d,{...b,dx:a.dx,dy:a.dy})
  assert.deepEqual(shifted({...frame,tick:943}),c)
  assert.deepEqual(actors[2](frame),c)
  assert.deepEqual(frame,clone)
  assert.equal(actors[2].pull,undefined)
  assert.deepEqual(actors[2](null),{})
})
test('Sample probabilities correspond to the exploration draw and never ship HP labels',()=>{
  const model=fixed(1)
  const actor=createStudent({...model,student:{...model.student,lottery:[.08,.56],epsilon:.5}},3000)
  const frame={alive:true,gridX:0,gridY:0,tick:0,healthFraction:1,entities:[
    {color:15,sides:1,radius:34,x:540,y:0},
    ...[120,150,180].map(y=>({color:15,sides:1,radius:10,x:580,y}))
  ]}
  actor(frame)
  const d=actor.pull()
  assert.equal(d.code,0)
  assert.equal(d.prob,.125)
  assert.deepEqual(Object.keys(d).sort(),['code','prob','x'])
  assert.equal(d.x.length,columns.length)
  assert.ok(d.x.every(Number.isFinite))
  actor(frame)
  assert.equal(actor.pull(),undefined)
  actor({...frame,tick:80})
  assert.equal(actor.pull().prob,.625)
})
test('When the enemy lacks a fan the core policy is preserved',()=>{
  const core={build:policy.build,striker:policy.student.core}
  for(const [i,rival] of [read('models/pioneer.json'),opponents.Factory,opponents.Tempo,opponents.Annihilator].entries()){
    const run=w=>duel({policies:[w,rival],seed:309810000+i,seat:i%2,limit:160,stride:20})
    assert.deepEqual(run(fixed(1)),run(core))
  }
})
test('Training on randomized arms recovers a known conditional expert preference',()=>{
  const groups=Array.from({length:120},(_,j)=>Array.from({length:8},(_,k)=>{
    const x=columns.map(()=>j%2),code=k%4
    return {x,code,prob:.25,reward:code===j%2?1:0}
  }))
  const a=fit(groups,rng(309810220)),b=fit(groups,rng(309810220))
  assert.deepEqual(a,b)
  for(const j of [0,1])assert.equal(choose(a.model,columns.map(()=>j)),j)
})
test('A fresh matched simulation produces complete and reproducible trial records',()=>{
  const actor={...policy,student:{...policy.student,lottery:[.05,.36,.58,.9]}}
  const run=()=>duel({policies:[actor,bench.Sieve],seed:309810230,seat:1,limit:280})
  const game=run()
  assert.ok(game.decisions?.length>1)
  assert.deepEqual(game,run())
})
test('The saved student is self-contained and reproducible without a training lottery',()=>{
  const saved=read('season7/student/local.json')
  assert.equal(saved.student.model.length,20)
  assert.equal(saved.student.lottery,undefined)
  const run=()=>duel({seed:309810250,policies:[saved,bench.Prism],limit:205,stride:30})
  const game=run()
  assert.equal(game.decisions,undefined)
  assert.deepEqual(run(),game)
})
