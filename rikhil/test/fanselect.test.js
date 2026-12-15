import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {build} from '../season7/builds.js'
import {clock,createFanSelect,readout,correction,names} from '../season7/fanselect/index.js'
import {fit,ridge} from '../season7/fanselect/fit.js'
import {sensitivity} from '../season7/fanselect/timing.js'
import {label} from '../season7/fanselect/target.js'
import {fixed,allowed} from '../season7/fanselect/arena.js'
import {schedule,sets,report,profiles,limit} from '../season7/fanselect/confirm.js'
const get=id=>read('season7/fanselect/'+id+'.json')
const shot=(r,a)=>({color:2,radius:14,sides:1,x:r*Math.cos(a),y:r*Math.sin(a)})
const frame=t=>({alive:true,healthFraction:1,tick:t,gridX:0,gridY:0,entities:[
  {color:15,sides:1,radius:34,x:480,y:60},{color:15,sides:1,radius:14,x:326,y:70},
  {color:15,sides:1,radius:10,x:357,y:34}]})

test('FanSelect detects Penta groups from solo and symmetric releases at both rates',()=>{
  for(const [stride,delay] of [[1,2],[2,4]]){
    const timer=clock()
    for(let t=0;t<40;t+=stride){
      const phase=(t+8-delay)%8
      const entities=phase===0?[shot(77,.4)]:phase===3?[shot(66,-Math.PI/8),shot(66,Math.PI/8)]:
        phase===6?[shot(56,-Math.PI/4),shot(56,Math.PI/4)]:[]
      const q=timer({entities},t)
      if(t<delay)continue
      assert.equal(q.delay,delay)
      assert.equal(q.phase,delay)
      assert.equal(q.stride,stride)
      assert.equal(q.active,[0,3,6].some(j=>(j+8-t%8)%8<stride))
      if(q.active)assert.equal([0,3,6][q.group],(t+q.skip)%8)
    }
  }
})
test('both learned variants replay from camera fields alone and ignore repeated frames and global tick offsets',()=>{
  for(const name of ['local','aim']){
    const p=get(name)
    assert.deepEqual(build(p.build.tank,p.build.stats),p.build)
    const a=createFanSelect(p,3000),b=createAgent(p,3000)
    assert.deepEqual(a(null),{})
    for(let i=0;i<64;i++){
      const f=frame(i),q=a(f)
      assert.deepEqual(q,b({...f,tick:i+713}))
      assert.equal(a({...f,entities:[]}),q)
      assert.ok(Number.isFinite(q.aimX)&&Number.isFinite(q.aimY))
      assert.ok([-1,0,1].includes(q.dx)&&[-1,0,1].includes(q.dy))
    }
  }
  assert.throws(()=>createFanSelect({build:build(42)},3000))
  const wrong=get('aim')
  wrong.fanselect.target.weights[0].pop()
  assert.throws(()=>createFanSelect(wrong,3000),/Invalid FanSelect model/)
})
test('fork callback controls only the chosen option and captures finite camera vectors on release',()=>{
  const calls=[],trace=[]
  const a=createFanSelect(fixed.alternate,3000,(x,t)=>{calls.push({x,t});return 5},r=>trace.push(r))
  const b=createFanSelect(fixed.hook,3000)
  for(let t=0;t<50;t++)assert.deepEqual(a(frame(t)),b(frame(t)))
  assert.deepEqual(calls.map(r=>r.t),[16,32,48])
  assert.ok(calls.every(r=>r.x.length===58&&r.x.every(Number.isFinite)))
  assert.ok(trace.length>0&&trace.every(r=>r.x.length===75&&r.x.every(Number.isFinite)&&[0,3,6].includes(r.t%8)))
})
test('ridge removes common branch return and validates training records',()=>{
  const rows=[1,2,3,4,5,6].map(x=>({x:[x],branches:names.map((_,i)=>[100*x+(i===1?x:0)])}))
  const model=fit(rows,1)
  assert.equal(readout(model,[2]),1)
  assert.equal(readout(model,[6]),1)
  assert.equal(correction(ridge(rows,1,r=>[3]),[2]),3)
  rows[0].branches.pop()
  assert.throws(()=>fit(rows),/Incomplete/)
})
test('lateral labels wrap angular discontinuities and reject missing future observations',()=>{
  const m={t:0,d:200,g:0,angle:Math.PI-.01}
  const path=Array.from({length:50},()=>[{x:0,y:0},{x:-400,y:-4}])
  assert.ok(Math.abs(label(m,path)-4)<.001)
  assert.equal(label(m,path.slice(0,3)),undefined)
  assert.equal(label({...m,angle:0},path),-150)
})
test('training accounting includes incomplete prefixes and only valid intercepts',()=>{
  const {records,usage,n}=get('train')
  assert.equal(n,records.length)
  assert.equal(usage.jobs,records.reduce((s,r)=>s+r.jobs,0))
  assert.equal(usage.ticks,records.reduce((s,r)=>s+r.ticks,0))
  for(const r of records)assert.equal(r.branches?.length??0,r.jobs===1?0:names.length)
  const q=get('target')
  assert.equal(q.usage.samples,q.rows.reduce((s,r)=>s+r.n,0))
  assert.equal(q.usage.ticks,q.rows.reduce((s,r)=>s+r.ticks,0))
  assert.equal(q.usage.captured,q.rows.reduce((s,r)=>s+r.captured,0))
  assert.equal(q.usage.samples,q.base.dev.n+q.base.train.n)
  assert.throws(()=>allowed(1219999999,2))
})
test('paired confirmation records reproduce scores, bootstrap intervals and training separation',()=>{
  const data=get('confirm'),seen=new Set()
  assert.equal(data.limit,limit)
  assert.deepEqual(data.profiles,profiles)
  assert.equal(data.selected,get('blend').selected)
  assert.deepEqual(get('blend').player,get('aim'))
  assert.equal(get('blend').results.find(r=>r.id!=='control').id,data.selected)
  for(const key of ['start','fixed','train','paired','diagnose','second','target','blend']){
    const {seed,n}=get(key)
    for(let j=0;j<n;j++){
      assert.ok(!seen.has(seed+j))
      seen.add(seed+j)
    }
  }
  let jobs=0,ticks=0
  for(const [name,spec] of Object.entries(sets)){
    const panel=data.results[name],plan=schedule(spec)
    const full={}
    for(const id of ['control','learned']){
      assert.equal(panel.records[id].length,2*spec.n)
      full[id]=panel.records[id].map(([result,t,timeout],i)=>{
        assert.ok(t>0&&t<=limit&&(!timeout||t===limit&&result===0))
        assert.ok(!seen.has(plan[i].seed))
        jobs++;ticks+=t
        return {...plan[i],result,ticks:t,timeout:!!timeout}
      })
    }
    assert.deepEqual(panel,{...spec,...report(full),records:panel.records})
    full.control.pop()
    assert.throws(()=>report(full))
  }
  assert.equal(data.usage.jobs,jobs)
  assert.equal(data.usage.ticks,ticks)
})
test('timing sensitivity pairs the overlapping starts and rejects shifted starts',()=>{
  const data=get('confirm')
  assert.deepEqual(sensitivity(data),get('timing'))
  data.results.cadence.seed++
  assert.throws(()=>sensitivity(data),/Unmatched/)
})
