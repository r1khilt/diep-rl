import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {chart,calibrate} from '../season7/refraction/index.js'
import {measure} from '../season7/refraction/probe.js'
import {panels,equip} from '../season7/refraction/recipe.js'
import {Rapid5} from '../season7/sundial/speed.js'
import {gear} from '../season7/gyre/cross.js'
import {Variable} from '../season7/sirocco/extension.js'
import {geometry} from '../season7/intercept/index.js'
import {estimate} from '../season7/knot/gauge.js'

test('All eight simulator curves invert the measured speed stat and one-step drag',()=>{
  for(let i=0;i<8;i++)for(const carry of [0,.9]){
    const v=chart(i,carry)
    assert.ok(Math.abs(.9*v.initial+.1*v.cruise-v.arc[1])<1e-10)
    for(const h of [1,3,7,12,36,48])assert.ok(Math.abs(estimate(v.arc[h],h,carry)-i)<1e-10)
  }
  const s={rx:620,ry:0,ux:0,uy:0,vx:0,vy:0,d:620,nx:1,ny:0}
  const h=l=>geometry(s,0,{aimX:1,aimY:0},chart(l).arc).h
  assert.ok(h(0)>h(5)&&h(5)>h(7))
  assert.throws(()=>chart(-1))
  assert.throws(()=>chart(1,.4))
  assert.throws(()=>calibrate({own:false,other:false,level:5}))
})
test('The public camera reproduces each calibrated short flight at both seats',()=>{
  const stats=measure()
  for(const {points,both,speed} of stats){
    assert.equal(points,256)
    assert.ok(both.mean<1&&both.max<3.1&&both.mean<speed.mean)
  }
  assert.ok(stats[5].original.mean>14)
})
test('The rival chart stays unknown until the camera provides consistent fan observations',()=>{
  const sim=duelWorker()({seed:2090000188,side:3000},'center',[Rapid5.build,gear(Variable,2).build])
  let f=sim.observe()
  const a=createAgent(Rapid5,3000),b=createAgent(gear(Variable,2),3000)
  const lens=calibrate({level:5,own:true,other:true})
  const self=calibrate({level:5,own:true,other:false})
  let picked
  assert.equal(lens.home.level,5)
  assert.equal(lens.see(f[0]),undefined)
  for(let t=0;t<112;t++){
    picked=lens.see(f[0])
    assert.equal(lens.see(f[0]),picked)
    assert.equal(self.see(f[0]),undefined)
    f=sim.step([a(f[0]),b(f[1])])
  }
  assert.equal(picked?.level,2)
})
test('Refraction uses the actual equipped speed and retains the frozen controller on other cadences',()=>{
  const original=digest(Rapid5)
  const w=equip(Rapid5),arc=w.ballast.pilot.prismarc
  assert.equal(arc.experts.Orbit.breakwater.refraction.level,5)
  assert.equal(digest(Rapid5),original)
  assert.deepEqual(w.trim,Rapid5.trim)
  assert.throws(()=>equip(w))
  const c=panels.gated
  for(const task of plan(c).filter((_,i)=>i===1||i===64)){
    assert.deepEqual(match(c,task,'Pilot'),match(c,task,'Both'))
  }
})
test('Two archived screens replay changed outcomes on independent schedules',()=>{
  const starts=new Set()
  for(const spec of Object.values(panels))for(const q of plan(spec))if(!q.seat){
    assert.ok(!starts.has(q.seed))
    starts.add(q.seed)
  }
  for(const [id,points] of [['first',[24,21.5,20.5,22.5,23.5]],['second',[25,22.5,24,26.5,25]]]){
    const c=panels[id],q=read('season7/refraction/'+id+'.json'),g=check(c,q)
    assert.deepEqual(Object.values(g).map(v=>v.reduce((s,r)=>s+(1+r.result)/2,0)),points)
    const i=g.Both.findIndex((r,j)=>r.result!==g.Pilot[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g.Both[i],'Both'),q.records.Both[i])
  }
})
