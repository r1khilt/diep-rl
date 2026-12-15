import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {createTransfer} from '../season7/transfer/index.js'

const Dance=read('models/dance.json')
const Rook={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush}
const transfer=read('season7/transfer/local.json')
const body={x:465,y:0,radius:34,sides:1,color:15}
const frame=(tick,entities=[])=>({tick,alive:true,healthFraction:1,gridX:0,gridY:0,entities})
const straight={dx:1,dy:0,aimX:0,aimY:1,fire:true}
const wrapper=()=>createTransfer({...Dance,transfer},3000,()=>straight)

test('Small triangles observed in a group shift aim to the source',()=>{
  const act=wrapper(),q={x:0,y:80,sides:3,radius:7,color:15}
  assert.equal(act(frame(0,[body,q])),straight)
  const input=act(frame(1,[body,q,{...q,x:18}]))
  assert.ok(input.aimX>0)
  assert.equal(input.aimY,0)
  assert.equal(input.dx,1)
  assert.equal(input.dy,0)
})

test('Only an approaching tracked large round changes the base movement',()=>{
  const shot=x=>({x,y:20,sides:1,radius:18,color:15})
  const act=wrapper()
  assert.equal(act(frame(0,[body,shot(360)])),straight)
  const input=act(frame(2,[body,shot(326)]))
  assert.equal(input.dy,-1)
  assert.equal(input.aimX,straight.aimX)
  assert.equal(input.aimY,straight.aimY)
  const away=wrapper()
  away(frame(0,[body,shot(326)]))
  assert.equal(away(frame(2,[body,shot(360)])),straight)
})

test('Common projectiles, large drones and friendly shots leave both pilots unchanged',()=>{
  for(const policy of [Dance,Rook]){
    const act=createAgent({...policy,transfer},3000),ref=createAgent(policy,3000)
    assert.deepEqual(act(null),{})
    for(let t=0;t<60;t+=2){
      const f=frame(t,[body,
        {x:340-t,y:-8,sides:1,radius:24,color:15},
        {x:300-t,y:0,sides:3,radius:14,color:15},
        {x:300-t,y:30,sides:1,radius:10,color:15},
        {x:310-t,y:80,sides:1,radius:14,color:15},
        {x:18+t,y:30,sides:1,radius:18,color:2}])
      assert.deepEqual(act(f),ref(f))
    }
  }
})

test('Decisions need only the public camera and hold on repeated deliveries',()=>{
  const a=createAgent({...Rook,transfer},6000),b=createAgent({...Rook,transfer},6000)
  for(const tick of [0,1,3,5,6,9,10,11,13]){
    const f=frame(tick,[body,...[90,115,170].map(y=>({x:345-tick*12,y,sides:3,radius:7,color:15}))])
    const copy=structuredClone(f),input=a(f)
    assert.deepEqual(f,copy)
    assert.deepEqual(input,a(f))
    assert.deepEqual(input,b({...f,tick:tick+53}))
    assert.ok(Math.max(Math.abs(input.aimX),Math.abs(input.aimY))<=1)
  }
})

test('After losing contact, recovery follows incoming fire and yields immediately on reacquisition',()=>{
  const pilot=createTransfer({...Dance,transfer:{...transfer,after:420}},3000,()=>straight)
  const shot=y=>({x:24,y,sides:1,radius:14,color:15})
  assert.equal(pilot(frame(100)),straight)
  assert.equal(pilot(frame(518,[shot(-500)])),straight)
  const seek=pilot(frame(520,[shot(-468)]))
  assert.equal(seek.dy,-1)
  assert.ok(seek.aimY<0)
  assert.equal(pilot(frame(522,[body])),straight)
  assert.equal(pilot(frame(524,[shot(-420)])),straight)
})
