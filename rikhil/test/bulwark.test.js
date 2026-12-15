import assert from 'node:assert/strict'
import test from 'node:test'
import {vision} from '../season7/bulwark/vision.js'
import {accept,createBulwark} from '../season7/bulwark/index.js'
import {load,unpack,select,fit} from '../season7/bulwark/fit.js'
import {plan,spec} from '../season7/bulwark/pool.js'
import {settings} from '../season7/bulwark/confirm.js'
import {replay} from '../season7/bulwark/replay.js'

const square={color:15,radius:31,sides:4,x:600,y:0}
const shape=(x,y=0)=>({color:8,radius:17,sides:4,x,y})
const frame=(tick,entities)=>({tick,entities,alive:true,gridX:0,gridY:0,healthFraction:1})
test('Bulwark uses only opening shape and sightline evidence',()=>{
  const {Clear,Guarded,Learned}=load('guards')
  const examples=[
    [[square],[true,true,false]],
    [[square,shape(40),shape(-60),shape(650),shape(330,250)],[false,false,false]],
    [[square,shape(30),shape(90),shape(150),shape(200)],[false,true,true]],
    [[shape(30),shape(90),shape(150),shape(200)],[false,false,false]]
  ]
  for(const [entities,expected] of examples){
    const f=frame(0,entities),x=vision(f)
    assert.deepEqual(x,vision({...f,tick:400,gridX:901,gridY:600,entities:entities.toReversed()}))
    assert.deepEqual([Clear,Guarded,Learned].map(g=>accept(g,x)),expected)
  }
  const q=load('local')
  const a={aimX:0,aimY:1,dx:0,dy:-1,fire:true}
  const bot=createBulwark({...q,bulwark:Clear},4000,()=>a)
  assert.equal(bot(frame(0,[shape(200),square])),a)
  const unit={color:15,radius:17,sides:1,x:100,y:45}
  for(const t of [2,4,6,8])assert.equal(bot(frame(t,[square,unit])),a)
})
test('Bulwark learns the sign of the paired change and preserves ties',()=>{
  const rows=Array.from({length:8},(_,i)=>({x:[i],y:i<4?-1:1}))
  const options={features:[0],depth:1,min:2}
  assert.deepEqual(fit(rows,options),{feature:0,cut:3,low:{keep:false},high:{keep:true}})
  assert.deepEqual(fit(rows.map(r=>({...r,y:0})),options),{keep:true})
  assert.deepEqual(select(load('train')),load('selection'))
})
test('Bulwark cross-validation and confirmation use disjoint starts and complete pairs',()=>{
  const train=load('train')
  assert.equal(unpack(train,spec).length,768)
  const used=new Set(plan(spec).map(j=>j.seed))
  assert.equal(used.size,96)
  const check=plan(settings)
  assert.ok(check.every(j=>!used.has(j.seed)))
  assert.equal(new Set(check.map(j=>j.seed)).size,128)
  assert.throws(()=>plan({...spec,seed:1400000000}))
  train.records.pop()
  assert.throws(()=>unpack(train,spec))
})
test('Bulwark verifies direct dispatch against paired parent outcomes',()=>{
  const q=replay()
  assert.equal(q.usage.jobs,3584)
  assert.equal(q.results.All.vsBastion.starts,128)
  assert.ok(Object.values(q.checked).every(records=>records.length>=8))
  assert.equal(q.alternatives.Clear.open.vsBastion.mean,0)
})

test('Clear export preserves Bastion only on shape-free openings',async()=>{
  const {clearModel}=await import('../season7/bulwark/clear.js')
  assert.deepEqual(load('clear'),clearModel)
  for(const [features] of load('train').records)
    assert.equal(accept(clearModel.bulwark,features),features[0]===0)
})

test('Clear matches the Bastion parent on every clear validation opening',()=>{
  const check=load('confirm')
  const rows=unpack(check,settings)
  const clear=load('clear').bulwark
  const open=rows.filter(r=>r.a.condition==='open')
  assert.equal(open.length,settings.n*4)
  assert.ok(open.every(r=>r.x[0]===0&&accept(clear,r.x)))
  assert.ok(rows.some(r=>r.a.condition==='danny'&&!accept(clear,r.x)))
  const bad=structuredClone(check)
  bad.records[settings.n*2][0][0]++
  assert.throws(()=>unpack(bad,settings))
})
