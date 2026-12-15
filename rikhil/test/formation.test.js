import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {formation,createFormation} from '../season7/formation/index.js'
import {cohort,genetics,grade} from '../season7/formation/evolve.js'
import {build} from '../season7/builds.js'

const red=(x,y,radius=31,sides=1)=>({x,y,radius,sides,color:15,self:false})
const own=(x,y)=>({...red(x,y,16),color:2})
const frame=(tick,entities)=>({alive:true,tick,healthFraction:.81,gridX:100,gridY:45,entities})
function valid(a){
  assert.ok([-1,0,1].includes(a.dx)&&[-1,0,1].includes(a.dy))
  assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
  assert.equal(a.fire,true)
  for(const key of ['alternate','tank','stat'])assert.ok(!(key in a))
}

test('both optional corrections disabled reproduce the Citadel baseline',()=>{
  const actor=createAgent(formation(undefined,{steer:false,cursor:false}),3000)
  const ref=createAgent(read('season7/citadel/local.json'),3000)
  for(let t=0;t<45;t++){
    const f=frame(t,[red(450-t,t),red(215,35,9),own(90+2*t,35),own(125,-55)])
    assert.deepEqual(actor(f),ref(f))
  }
})

test('primary click commands are causal and independent of frame origin',()=>{
  const params={fan:{guard:.7},swarm:{rim:.22}}
  const a=createAgent(formation(undefined,params),5000)
  const b=createFormation(formation(undefined,params),5000)
  assert.deepEqual(a(null),{})
  for(const tick of [0,2,4,6,9,11,15,22,24,30,33,34,52,54,55]){
    const f=frame(tick,[red(334-tick,52+tick),red(180,155,9),own(110+tick,115),own(-50,-80)])
    if(tick>15)f.entities.push(red(233,-5,13,3))
    const original=structuredClone(f)
    const result=a(f)
    valid(result)
    assert.deepEqual(result,b({...f,tick:2200+tick}))
    assert.deepEqual(result,a(f))
    assert.deepEqual(f,original)
  }
})

test('a red minion is not a controllable ally and no repel is requested',()=>{
  const a=createFormation(formation(undefined,{steer:false,screen:99}),5000)
  const ref=createAgent(read('season7/citadel/local.json'),5000)
  for(let t=0;t<28;t+=2){
    const f=frame(t,[red(255,45),red(70+t,60,16)])
    const result=a(f)
    assert.deepEqual(result,ref(f))
    valid(result)
  }
})

test('cohort and seeded mutations give deterministic, legal Factory builds',()=>{
  const elite=cohort(),a=genetics(880000010),b=genetics(880000010)
  for(let i=0;i<160;i++){
    const p=a(elite)
    assert.deepEqual(p,b(elite))
    assert.deepEqual(p.build,build(52,p.build.stats))
    const actor=createFormation(p,3000)
    valid(actor(frame(0,[red(380,200),own(20,140),own(10,104),red(-110,88,12,3)])))
  }
  assert.throws(()=>createFormation({build:{tank:42},formation:{}},3000))
})

test('fitness handles mixed native and camera results and rewards a better record',()=>{
  const row={result:0,enemy:'Kestrel',condition:'sampled',limit:1000,ticks:800}
  const away={...row,condition:'native',enemy:'Snow'}
  const draw=grade([row,away])
  assert.equal(draw.counter,.5)
  assert.equal(draw.home,.5)
  assert.equal(draw.away,.5)
  assert.equal(draw.field,.5)
  assert.ok(grade([row,{...away,result:1}]).fitness>draw.fitness)
})

test('local winner uses exactly the baseline controls with faster stats',()=>{
  const selected=read('season7/formation/local.json')
  const p=createAgent(selected,5000)
  const ref=createAgent({...read('season7/citadel/local.json'),build:selected.build},5000)
  for(let t=0;t<70;t+=2){
    const f=frame(t,[red(290-t,230),red(95,140,9),red(143,80,13,3),own(80,t+40),own(120,40-t)])
    assert.deepEqual(p(f),ref(f))
  }
})

test('the optional running experiment returns valid primary-only commands',()=>{
  const p=createAgent(formation(undefined,{race:{band:.87,arc:.46,drag:4,clear:340,mix:0}}),3000)
  for(let t=0;t<35;t++)valid(p(frame(t,[red(345-t,89),red(145,78,9),own(80,95)])))
})
