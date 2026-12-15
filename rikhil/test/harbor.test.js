import assert from 'node:assert/strict'
import test from 'node:test'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {createHarbor} from '../season7/harbor/index.js'
import {Summit,training,held,schedule,game} from '../season7/harbor/arena.js'
import {duel} from '../season6/duel.js'
import {build,legal,preset} from '../season7/builds.js'

const local=read('season7/harbor/local.json')
const red=(x,y,radius=17,sides=1)=>({x,y,radius,sides,color:15,self:false})
const body=red(420,60,31,4),unit=red(155,-55)
const frame=(tick,entities)=>({tick,gridX:25,gridY:-45,healthFraction:1,alive:true,entities})
const command=Object.freeze({dx:0,dy:1,aimX:-.5,aimY:.3,fire:true})

test('Harbor waits for a square and a round minion together, preserving the full prior command otherwise',()=>{
  const {harbor,...base}=local
  assert.deepEqual(base,Summit)
  let calls=0
  const actor=createHarbor(local,3000,()=>{calls++;return command})
  const cases=[[],[body],[unit],[unit,red(400,30,34)],[body,{...unit,color:2}],
    [body,red(180,20,14,3)],[red(100,0,31,4),unit]]
  for(const [i,objects] of cases.entries())assert.equal(actor(frame(i,objects)),command)
  const f=frame(12,[body,unit]),before=structuredClone(f),a=actor(f)
  assert.notEqual(a.aimX,command.aimX)
  assert.equal(a.dx,command.dx)
  assert.equal(a.dy,command.dy)
  assert.equal(actor(f),a)
  assert.equal(calls,cases.length+1)
  assert.deepEqual(f,before)
  assert.equal(actor(frame(13,[body])),command)
  assert.throws(()=>createHarbor({...local,build:preset(12)},3000))
  assert.throws(()=>createHarbor({...local,build:build(42,[7,6,7,7,6,0,0,0])},3000))
})

test('registry tracks the wrapped pilot, changing only aim from delivered observations',()=>{
  const a=createAgent(local,3000),b=createHarbor(local,5000,createAgent(Summit,3000)),ref=createAgent(Summit,3000)
  let changes=0
  for(const tick of [0,1,2,3,5,6,7,10,12,14,16,17,18,22,23,24,29,31,33,36]){
    const f=frame(tick,[body,red(156+tick,-55-tick*2),red(195+tick,120),red(275,40,9)])
    const old=ref(f),action=a(f)
    assert.deepEqual(action,b({...f,tick:tick+351}))
    assert.deepEqual(action,a(f))
    assert.deepEqual({...action,aimX:old.aimX,aimY:old.aimY},old)
    assert.ok(Math.abs(action.aimX)<=1&&Math.abs(action.aimY)<=1)
    if(action.aimX!==old.aimX)changes++
  }
  assert.ok(changes>0)
})

test('openings against the other legal classes keep the baseline action',()=>{
  for(const tank of legal){
    if(tank===52)continue
    const ref=createAgent(Summit,3000),rival={build:preset(tank),pilot:{}}
    game({player:local,rival,seat:0,seed:929000000+tank,condition:'standard',limit:20},(frame,action)=>{
      assert.deepEqual(action,ref(frame),'unexpected activation against tank '+tank)
    })
  }
})

test('scheduled starts and both seats reproduce the shared duel runner',()=>{
  const roster={Formation:training.Formation,Quick:held.Quick}
  const jobs=schedule(roster,['standard','lag'],929100000,1,55)
  assert.equal(jobs.length,8)
  for(const [i,job] of jobs.entries()){
    assert.equal(job.seat,i%2)
    assert.equal(job.seed,929100000+Math.floor(i/4))
    const row=game({...job,player:local})
    const shared=duel({...job,policies:[local,job.rival]})
    for(const k of ['hp','ticks','timeout','result'])assert.deepEqual(row[k],shared[k])
  }
  assert.throws(()=>schedule(roster,['standard'],929999999,2))
})

test('search is deterministic, remains a fixed legal build and rewards better outcomes',async()=>{
  const {rng}=await import('../sim/engine.js')
  const {mutate,field,grade}=await import('../season7/harbor/train.js')
  const a=rng(929200000),b=rng(929200000)
  for(const p of Object.values(field))assert.deepEqual(build(p.build.tank,p.build.stats),p.build)
  for(let i=0;i<60;i++){
    const harbor=mutate(a,[local.harbor],1)
    assert.deepEqual(harbor,mutate(b,[local.harbor],1))
    const pilot=createAgent({...Summit,harbor},3000)
    for(let t=0;t<9;t++){
      const act=pilot(frame(t,[body,unit,red(215-19*t,5,9),red(130,91)]))
      assert.ok(Math.abs(act.aimX)<=1&&Math.abs(act.aimY)<=1)
    }
  }
  const row={enemy:'Formation',ticks:120,timeout:false,hp:[20,0]}
  assert.ok(grade([{...row,result:1}]).fitness>grade([{...row,result:-1}]).fitness)
})

test('the optional fallback hands irregular observations back to Summit',()=>{
  const steady=read('season7/harbor/steady.json')
  const base=createAgent(Summit,3000),actor=createAgent(steady,3000),normal=createAgent(local,3000)
  for(const tick of [0,2,4,6,9,10,11,12,13,14,15,16]){
    const f=frame(tick,[body,unit,red(120+tick,100),red(190-tick*6,80,9)])
    const command=base(f),ordinary=normal(f)
    assert.deepEqual(actor(f),tick<9?ordinary:command)
  }
})

test('strict control requires an on-time observed center and continuous sampling',()=>{
  const strict=read('season7/harbor/strict.json')
  const start=()=>createHarbor(strict,3000,()=>command)
  for(const arrival of [2,4,6]){
    const actor=start()
    for(const t of [0,1,2,3,4,5,6,7,9,10]){
      const objects=[body,unit]
      if(t===arrival)objects.push({...red(65,0,14),color:2})
      const a=actor(frame(70+t,objects))
      if(arrival===2&&t>=2&&t<9)assert.notEqual(a.aimX,command.aimX)
      else assert.equal(a,command)
    }
  }
  const skip=start()
  skip(frame(0,[body,unit]))
  assert.equal(skip(frame(2,[body,unit,{...red(64,0,14),color:2}])),command)
})
