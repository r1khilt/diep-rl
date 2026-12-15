import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {citadel,createCitadel} from '../season7/citadel/index.js'
import {loadLeague} from '../season7/citadel/league.js'

const frame=(tick,others)=>({
  tick,alive:true,gridX:0,gridY:0,
  entities:[{color:15,x:330,y:0,radius:31,sides:1},...others]
})
const minion={color:2,x:175,y:0,radius:16,sides:1}

test('Citadel sends the cursor beyond a near target to request a direct advance',()=>{
  const act=createCitadel(citadel(undefined,{pressure:1}),3000)
  const result=act(frame(0,[minion]))
  assert.ok(result.aimX*960>minion.x+320)
  assert.equal(result.aimY,0)
  assert.equal(result.fire,true)
})

test('Citadel distinguishes hostile spawn objects from its own battery by visible color',()=>{
  const act=createCitadel(citadel(),3000)
  const result=act(frame(0,[{...minion,color:15,x:45}]))
  assert.equal(result.aimX,330/960)
  assert.equal(result.aimY,0)
})

test('Factory and shooter matches accept repeated and delayed rounded cameras',()=>{
  const league=loadLeague(),make=duelWorker()
  const profile=citadel(undefined,{weave:true})
  for(const [i,name] of ['Flock','Sieve','Bolt','Lake'].entries()){
    const enemy=league[name],sim=make({seed:290400000+i,side:3000,viewTicks:1,jitterTicks:1},
      i%2?'arena':'arrival',[profile.build,enemy.build])
    const a=createAgent(profile,3000),b=createCitadel(profile,3000),other=createAgent(enemy,3000)
    assert.deepEqual(a(null),{})
    let f=sim.observe()
    for(let j=0;j<90;j++){
      const view=structuredClone(f[0]),input=a(f[0])
      assert.deepEqual(view,f[0])
      assert.deepEqual(input,a(f[0]))
      if(view?.alive){
        const {tick,gridX,gridY,entities}=view
        assert.deepEqual(input,b({tick:tick+317,gridX,gridY,entities,alive:true}))
        assert.ok(Math.max(Math.abs(input.aimX),Math.abs(input.aimY))<=1)
      }
      f=sim.step([input,other(f[1])])
      if(f.some(g=>g&&!g.alive))break
    }
    assert.deepEqual(a({alive:false}),{})
  }
})

test('Escort can reverse to reform, then aim the synchronized volley at the body',async()=>{
  const {read}=await import('../season6/common.js')
  const act=createCitadel(read('season7/citadel/escort.json'),3000)
  const sample=tick=>({tick,gridX:0,gridY:0,alive:true,entities:[
    {sides:1,radius:31,color:15,x:475,y:20},
    {sides:1,radius:16,color:2,x:150,y:35},
    {sides:3,radius:13,color:15,x:190,y:0}
  ]})
  const first=act(sample(0))
  assert.ok(first.alternate&&!first.fire)
  for(let i=1;i<7;i++)act(sample(i))
  const volley=act(sample(7))
  assert.equal(volley.fire,true)
  assert.ok(!volley.alternate)
  assert.ok(Math.abs(volley.aimX*960-475)<1)
  assert.ok(Math.abs(volley.aimY*540-20)<1)
})

test('The adaptive formation returns to ordinary control after a gap in visible ticks',async()=>{
  const {read}=await import('../season6/common.js')
  const ordinary=createCitadel(read('season7/citadel/local.json'),3000)
  const adaptive=createCitadel(read('season7/citadel/adaptive.json'),3000)
  for(const t of [50,52,53,54,57,58,59,60]){
    const f=frame(t,t===50?[]:[minion,{sides:3,color:15,radius:13,x:185,y:0}])
    assert.deepEqual(adaptive(f),ordinary(f))
  }
})
