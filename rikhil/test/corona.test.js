import test from 'node:test'
import assert from 'node:assert/strict'
import {school,restored,createCorona} from '../season7/corona/index.js'
import {game,load,schedule} from '../season7/corona/games.js'
import {learning} from '../season7/corona/panel.js'
import {verify} from '../season7/corona/audit.js'
import {features,choose} from '../season7/corona/context.js'
import {build} from '../season7/builds.js'
import {createAgent} from '../season4/agents.js'
test('restores School aim and keeps the same legal Factory build',()=>{
 assert.deepEqual(restored.build,build(52,[5,7,7,7,7,0,0,0]))
 assert.deepEqual(restored.school.aim,school.school.aim)
 assert.notDeepEqual(restored.school.pilot,school.school.pilot)
})
test('one camera tick yields one stable action and no early branch',()=>{
 const play=createCorona(load('local'),3000)
 const f={alive:true,tick:50,healthFraction:1,gridX:0,gridY:0,entities:[]}
 assert.equal(play(f),play(f))
 assert.equal(play.branch(),undefined)
})
test('selector defaults to restored pilot if no positive advantage',()=>{
 assert.equal(choose({weights:{A:[.1]},penalty:.1},[1]),'Restored')
 assert.equal(choose({weights:{A:[.2]},penalty:.1},[1]),'A')
})
test('visible speed estimates track all five development opponents',()=>{
 const levels=load('levels')
 for(const [name,p] of Object.entries(learning)){
  const [n,median]=levels[name]
  assert.ok(n>50&&Math.abs(median-p.build.stats[4])<.25)
 }
})
test('selection, schedule separation and rollup reproduce',()=>{
 assert.ok(verify().games>21720)
})
test('selector reproduces selected trajectories on both seats',()=>{
 const {spec,rows}=load('paired'),xs=load('contexts'),p=load('local')
 const slots=schedule(spec)
 for(const seat of [0,1]){
  const i=xs.findIndex((x,i)=>i%2===seat&&x&&choose(p.policy,x)!=='Restored')
  assert.ok(i>=0)
  const q=slots[i]
  let actual
  const result=game(q,p,learning[q.enemy],{observe(s){if(!actual&&s.t>=20)actual=features(s)}})
  assert.deepEqual(actual,xs[i])
  assert.deepEqual(result,rows[choose(p.policy,actual)][i])
 }
})
import {read} from '../season6/common.js'
import {estrel} from '../season7/corona/index.js'
import {deployment,comparison} from '../season7/corona/public.js'
test('embedded references and public packet match the frozen artifacts',()=>{
 assert.deepEqual(school,read('season7/school/local.json'))
 assert.deepEqual(estrel,read('season7/estrel/local.json'))
 assert.deepEqual(deployment(),load('model'))
 assert.deepEqual(comparison(),load('summary'))
})
test('registry signature replays frozen camera actions without invoking the callback',()=>{
 const {spec,rows}=load('leaders')
 let pilot,registered
 const q=schedule(spec)[0]
 const out=game(q,load('local'),learning[q.enemy],{tap(f,a,side){
  pilot??=createCorona(deployment(),side,()=>assert.fail())
  registered??=createAgent(deployment(),side)
  assert.deepEqual(pilot(f),a)
  assert.deepEqual(registered(f),a)
 }})
 assert.deepEqual(out,rows.Corona[0])
 assert.throws(()=>createCorona({build:build(42),corona:load('local')},3000))
})
