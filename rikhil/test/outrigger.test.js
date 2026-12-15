import test from 'node:test'
import assert from 'node:assert/strict'
import {contacts,discount,dualPlan} from '../season7/outrigger/wings.js'
import {muzzle,rad} from '../season7/breakwater/fan.js'
import {bins,mid} from '../season7/intercept/network.js'
import {plan} from '../season7/orbitals/index.js'

const s={ux:0,uy:0},p={rate:1,protect:1,block:.7,tie:.02}
const geo={h:2,g:2,r:300,line:0,base:0,tilt:2*rad,scale:5}
const shot=(angle,mass=.6,r=10)=>({
  x:[0,0,muzzle[2]*Math.cos(angle)],y:[0,0,muzzle[2]*Math.sin(angle)],
  start:2,bank:[0,0,mass],r,power:1,threat:1,risks:new Float64Array(9).fill(2)
})

test('Outrigger counts both simultaneous rays with independent energy',()=>{
  const rivals=[shot(0),shot(4*rad)],paid=new Float64Array(2)
  const one=contacts(s,geo,0,rivals,p,false,paid)
  assert.equal(one.save,.6)
  assert.deepEqual([...paid],[.6,0])
  const two=contacts(s,geo,0,rivals,p,true,paid)
  assert.equal(two.save,1.2)
  assert.deepEqual([...paid],[.6,.6])
  const mirrored=contacts(s,{...geo,tilt:-geo.tilt},0,[shot(0),shot(-4*rad)],p,true,paid)
  assert.deepEqual(mirrored,two)
})

test('Outrigger shares a single target budget and discounts only paid risk',()=>{
  const foes=[shot(2*rad,.8,40),shot(-4*rad)],paid=new Float64Array(2)
  const q=contacts(s,geo,0,foes,p,true,paid)
  assert.equal(q.save,.8)
  assert.deepEqual([...paid],[.8,0])
  const near={pressure:1,scores:Array(9).fill(2)}
  discount(near,foes,paid,.5)
  assert.equal(near.pressure,.6)
  assert.deepEqual(near.scores,Array(9).fill(1.2))
  foes[0].start=3
  assert.equal(contacts(s,geo,0,foes,p,true,paid).save,0)
})

test('Outrigger never duplicates the center release',()=>{
  const center={...geo,g:0,tilt:0}
  const prior=()=>Float64Array.from({length:bins},(_,i)=>+(i===mid+2))
  const paid=new Float64Array(2),foes=[shot(0,1),shot(0,1)]
  const q=contacts(s,center,0,foes,p,true,paid)
  assert.equal(q.second,0)
  assert.equal(q.save,1)
  assert.equal(dualPlan(s,center,prior,foes,p),plan(s,center,prior,foes,p))
})

test('Opposite-wing defense can change the preferred launch angle',()=>{
  const priors=()=>Float64Array.from({length:bins},(_,i)=>+(i===mid))
  const angle=2*geo.tilt+.47
  const threats=[shot(angle)]
  const params={...p,protect:3}
  assert.equal(plan(s,geo,priors,threats,params),0)
  assert.ok(dualPlan(s,geo,priors,threats,params)>0)
})

test('Outrigger records are complete, correctly paired and routed',async()=>{
  const {report}=await import('../season7/outrigger/run.js')
  const full=report('regular')
  for(const [name,a] of Object.entries(full)){
    assert.equal(a.w+a.l+a.d,120)
    assert.equal(a.delta.starts,60)
    if(name==='Vortex')continue
    assert.ok(a.stats[0]>0&&a.stats[1]>0&&a.stats[2]>0)
    assert.equal(a.stats[3]>0,name!=='None')
    assert.equal(a.stats[4],0)
  }
  for(const id of ['transfer','timing'])for(const a of Object.values(report(id))){
    assert.equal(a.w+a.l+a.d,8)
    assert.equal(a.changed,0)
    assert.equal(a.stats[0],0)
  }
})
