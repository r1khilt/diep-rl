import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {createFlock,model} from '../season7/flock/index.js'
import {preset} from '../season7/builds.js'
import {duelWorker} from '../sim/episode.js'

test('Flock holds repeated actions, tolerates delayed cameras and uses only rounded public observations',()=>{
  const make=duelWorker(),policy=model({wall:{weave:true}})
  for(const tank of [12,42,49,51]){
    const sim=make({seed:298100000+tank,side:3000,viewTicks:1,jitterTicks:1},'arena',[policy.build,preset(tank)])
    const a=createAgent(policy,3000),b=createFlock(policy,3000)
    assert.deepEqual(a(null),{})
    let [frame]=sim.observe()
    for(let i=0;i<85;i++){
      const copy=structuredClone(frame)
      const input=a(frame)
      assert.deepEqual(frame,copy)
      assert.deepEqual(input,a(frame))
      if(frame?.alive){
        const {tick,gridX,gridY,entities,alive}=copy
        assert.deepEqual(input,b({tick:tick+137,gridX,gridY,entities,alive}))
        assert.ok([-1,0,1].includes(input.dx)&&[-1,0,1].includes(input.dy))
        assert.ok(Math.max(Math.abs(input.aimX),Math.abs(input.aimY))<=1)
      }
      const next=sim.step([input,{fire:true,aimX:-.5}])
      frame=next[0]
      if(next.some(f=>f&&!f.alive))break
    }
    assert.deepEqual(a({alive:false}),{})
  }
})

test('Flock aims against observed lateral drone momentum, with no entity IDs',()=>{
  const run=dy=>{
    const act=createFlock(model(),3000)
    const frame=(tick,y)=>({tick,alive:true,gridX:0,gridY:0,entities:[
      {color:15,radius:31,sides:1,x:450,y:0},
      {color:2,radius:13,sides:3,x:300+tick*10,y}
    ]})
    act(frame(0,-dy))
    return act(frame(1,0))
  }
  assert.ok(run(6).aimY<0)
  assert.ok(run(-6).aimY>0)
  assert.equal(run(0).aimY,0)
})

test('Flock can wait for the second wave before engaging a visible shooter',()=>{
  const act=createFlock(model({wall:{gather:7,bearing:0,standoff:400}}),3000)
  const frame=(tick,n)=>({tick,alive:true,gridX:0,gridY:0,entities:[
    {color:15,radius:31,sides:1,x:540,y:0},
    {color:15,radius:9,sides:1,x:460,y:0},
    ...Array.from({length:n},(_,i)=>({color:2,radius:13,sides:3,x:180,y:i*28-98}))
  ]})
  assert.ok(act(frame(2,4)).aimX<.3)
  assert.ok(act(frame(3,8)).aimX>.5)
})

test('Bundled Flock teachers reconstruct shared controllers without access to a run folder',async()=>{
  const {roster,recipe}=await import('../season7/flock/roster.js')
  const policies=roster(recipe)
  assert.equal(policies.P.brain,policies.Pcurl19o.brain)
  assert.equal(policies.W.brain,policies.Wcliff19o.brain)
  assert.notDeepEqual(policies.P.guide,policies.Pcurl19o.guide)
  for(const id of ['P','W','talon','snow','ember','moon','Striker','Prism','Bow','Ram']){
    const act=createAgent(policies[id],3000)
    assert.deepEqual(act(null),{})
  }
})
