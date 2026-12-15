import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {focus} from '../season7/zenith/recipe.js'
import {panels} from '../season7/cinder/recipe.js'
import {names,playable} from '../season7/cinder/playable.js'
import {residual} from '../season7/cinder/adapt.js'

test('Cinder keeps speed two, rejects incompatible pilots and separates layouts',()=>{
  for(const name of names){
    const w=playable(name,read)
    assert.equal(w.build.tank,42)
    assert.deepEqual(w.build.stats,[0,7,7,7,2,6,4,0])
    assert.deepEqual(w.pilot.build,w.build)
    assert.equal(typeof createAgent(w,3000),'function')
  }
  const w=playable('CinderLearn',read)
  assert.throws(()=>playable('__proto__',read))
  for(const p of [{...w,pilot:w},{...w,build:focus.Vortex.build},{...w,pilot:null},
    {...w,cinder:'__proto__'},{...w,build:{tank:42}}])assert.throws(()=>createAgent(p,3000))
  assert.throws(()=>createAgent(w,NaN))
  const seen=new Set()
  for(const spec of Object.values(panels)){
    const jobs=plan(spec)
    for(let i=0;i<jobs.length;i+=2){
      const q=jobs[i]
      assert.equal(q.tank,32)
      assert.deepEqual(jobs[i+1],{...q,seat:1})
      assert.equal(q.seat,0)
      assert.ok(!seen.has(q.seed)&&q.seed>=2008200000&&q.seed<2008280000)
      seen.add(q.seed)
    }
  }
})

test('Residual learning requires a later visible label and keeps a bounded history',()=>{
  const fit=residual(),frame={a:320,b:100,x:60,y:-10,u:2,v:1,ux:0,uy:0,seen:true,known:true,age:0,edge:900}
  const forecast=h=>({x:320+2*h,y:100+h})
  assert.deepEqual(fit({...frame,t:0},forecast)(24),forecast(24))
  assert.equal(fit.stats().waiting,2)
  for(let t=1;t<40;t++){
    const q=fit({...frame,t,seen:false,age:t},forecast)
    assert.deepEqual(q(24),forecast(24))
    assert.equal(fit.stats().updates,0)
  }
  const next=fit({...frame,t:40,a:465,b:145},forecast)
  assert.equal(fit.stats().updates,1)
  assert.notDeepEqual(next(24),forecast(24))
  assert.deepEqual(next(0),forecast(0))
  assert.throws(()=>fit({...frame,t:40},forecast))
  assert.throws(()=>fit({...frame,t:NaN},forecast))
  for(let t=41;t<1500;t++){
    const q=fit({...frame,t},forecast)(72)
    assert.ok(Math.abs(q.x)<=900&&Math.abs(q.y)<=900)
    assert.ok(fit.stats().waiting<=24)
  }
  const hold=residual()
  hold({...frame,t:0},forecast)
  hold({...frame,t:44},forecast)
  assert.equal(hold.stats().updates,0)
})

test('Gunner recognition, camera gaps and repeated frames gate corrections in the playable build',()=>{
  const tape=streams(['GunnerTrapper','Triplet','AutoTrapper','Strand'],2008292000,focus,focus.Strand,['arena','near','burst'])
  let changed=0
  for(const {enemy,mode,side,frames} of tape){
    const player=playable('CinderLearn',read)
    const fast=createAgent(player,side),plain=createAgent(player.pilot,side)
    const reference=createAgent(panels.pilot.players.CinderLearn,side)
    const control=enemy!=='GunnerTrapper'||mode==='arena'
    for(const f of frames){
      const q=fast(f),a=plain(f),sample=fast.sample()
      assert.deepEqual(q,reference(f))
      assert.deepEqual(fast(f),q)
      assert.deepEqual(fast.sample(),sample)
      if(control||sample.first===null)assert.deepEqual(a,q)
    }
    if(control)assert.equal(fast.sample().active,0)
    changed+=fast.sample().changed
  }
  assert.ok(changed>0)
})

test('Cinder pilot and transfer panels replay changed results in both seats',()=>{
  for(const k of ['pilot','regular','shift','change']){
    const spec=panels[k],p=read('season7/cinder/'+k+'.json'),rows=check(spec,p)
    const key=k==='regular'?'CinderFull':'CinderLearn'
    const i=rows[key].findIndex((q,j)=>q.result!==rows.Zenith[j].result)
    assert.ok(i>=0)
    const live={...spec,players:{[key]:playable(key,read)}}
    for(const j of [i&~1,i|1])assert.deepEqual(match(live,rows[key][j],key),p.records[key][j])
    if(k==='shift'){
      assert.equal(rows[key].filter(g=>g.result===1).length,182)
      assert.equal(rows[key].filter(g=>g.result===-1).length,1)
    }
  }
  const cost=read('season7/cinder/cost.json')
  assert.equal(cost.frames,5097)
  for(const q of Object.values(cost.results))assert.ok(q.p99>=q.p95&&q.p95>0&&q.medianCPU>0)
})
