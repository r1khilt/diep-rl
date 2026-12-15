import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {createLee,releaseClock} from '../season7/lee/index.js'
import {Lee} from '../season7/lee/lock.js'
import {Tidal,schedule,report,training} from '../season7/lee/panel.js'
import {build} from '../season7/builds.js'
const own={color:2,sides:1,x:62,y:0,radius:14}
const body={color:15,sides:1,x:490,y:50,radius:34}
const drone={color:15,sides:3,x:220,y:65,radius:14}
const large={color:15,sides:1,x:276,y:45,radius:33}
const frame=(t,extra=[],when=6)=>({alive:true,tick:t,gridX:t,gridY:37,healthFraction:.76,
  entities:[body,...extra,...(t===when?[own]:[])]})
const command=Object.freeze({aimX:-.4,aimY:.35,fire:true,dx:1,dy:0})

test('Lee requires direct evidence of longer delay, distinguishing short coalescing from longer gaps',()=>{
  for(const first of [2,4,6]){
    const clock=releaseClock()
    for(let t=0;t<25;t++){
      const state=clock(t,t===first?[own]:[])
      if(t<14||first<5)assert.equal(state,undefined)
      else assert.deepEqual(state,{offset:6,variable:false})
    }
  }
  const clock=releaseClock()
  for(const t of [0,2,5,6,9,10,13,14,17,19,22])assert.equal(clock(t,t===6?[own]:[]),undefined)
  assert.deepEqual(clock(26,[]),{offset:6,variable:true})
  const empty=releaseClock()
  for(const t of [0,6,10,11,20])assert.equal(empty(t,[]),undefined)
})

test('separate triangle and large-round gates retain the original command for the other type and Skimmer',()=>{
  for(const type of ['swarm','heavy']){
    const opts={...Lee,lee:{[type]:Lee.lee[type]}}
    for(const target of [drone,large,{...large,radius:24},{...drone,radius:7},{...large,color:2}]){
      const a=createLee(opts,3000,()=>command)
      let changed=0
      for(let t=0;t<31;t++){
        const cmd=a(frame(t,[target]))
        if(cmd!==command)changed++
        assert.equal(cmd.dx,1)
        assert.equal(cmd.dy,0)
        assert.equal(cmd.fire,true)
      }
      assert.equal(changed>0,type==='swarm'?target===drone:target===large)
    }
  }
  assert.throws(()=>createLee({...Lee,build:build(14)},3000,()=>command))
})

test('locked model and dispatcher agree with the direct wrapper on clean, sampled and delayed frames',()=>{
  assert.deepEqual(read('season7/lee/local.json'),Lee)
  const {lee,...base}=Lee
  assert.deepEqual(base,Tidal)
  const times=Array.from({length:45},(_,i)=>i)
  for(const when of [2,4,6]){
    for(const ticks of [times,[0,1,2,4,6,7,8,9,10,11,12,18,20,26,28,29,31,33,34,35,38,42]]){
      const a=createAgent(Lee,3000),b=createLee(Lee,3000,createAgent(base,3000)),ref=createAgent(base,3000)
      let changed=0
      for(const tick of ticks){
        const f=frame(tick,[{...drone,x:250-3*tick}],when)
        const before=structuredClone(f)
        const cmd=a(f),ordinary=ref(f)
        assert.deepEqual(cmd,b({...f,tick:tick+517,score:9999}))
        assert.equal(cmd,a(f))
        assert.deepEqual(f,before)
        assert.ok(Math.abs(cmd.aimX)<=1&&Math.abs(cmd.aimY)<=1)
        assert.ok([-1,0,1].includes(cmd.dx)&&[-1,0,1].includes(cmd.dy))
        assert.ok(cmd.fire&&!cmd.alternate&&!('tank' in cmd)&&!('stat' in cmd))
        if(ordinary.aimX!==cmd.aimX)changed++
      }
      if(when===6||ticks!==times)assert.ok(changed>0)
      else assert.equal(changed,0)
    }
  }
})

test('paired transport schedule balances seats and reports modified terminal states',()=>{
  const jobs=schedule(982980000,3,training,['fixed','combined'])
  assert.equal(jobs.length,48)
  assert.equal(new Set(jobs.map(g=>g.seed)).size,12)
  for(const [i,g] of jobs.entries()){
    assert.equal(g.seat,i%2)
    assert.equal(g.seed,982980000+Math.floor(i/4))
  }
  const rows=jobs.map(g=>({...g,condition:g.mode+'/'+g.map,ticks:1500,result:0,hp:[20,40],timeout:true}))
  assert.equal(report(rows,rows).All.changed,0)
  const changed=rows.map((r,i)=>i===2?{...r,hp:[30,40]}:r)
  assert.equal(report(changed,rows).All.changed,1)
  assert.throws(()=>schedule(982999999,5))
})

test('Advance changes only the variable swarm profile and checks nearby drones before pursuing',async()=>{
  const {candidate}=await import('../season7/lee/noisy/freeze.js')
  assert.deepEqual(read('season7/lee/noisy/candidate.json'),candidate)
  const original=structuredClone(candidate)
  original.lee.swarm.variable=Lee.lee.swarm.variable
  assert.deepEqual(original,Lee)
  const retreat={...command,dx:-1}
  for(const [target,expected] of [[drone,-1],[{...drone,x:430},1],[large,-1]]){
    const pilot=createLee(candidate,3000,()=>retreat)
    for(const t of [0,1,2,3,4,5,6])assert.equal(pilot(frame(t,[target])).dx,-1)
    assert.equal(pilot(frame(10,[target])).dx,expected)
  }
  const regular=createLee(candidate,3000,()=>retreat)
  for(let t=0;t<24;t++)assert.equal(regular(frame(t,[{...drone,x:430}])).dx,-1)
})
