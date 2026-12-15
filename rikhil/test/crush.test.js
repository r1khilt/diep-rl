import {test} from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {legal,preset} from '../season7/builds.js'
import {Dance,crush,field} from '../season7/crush/league.js'

const frame=(tick,entities=[])=>({tick,alive:true,gridX:0,gridY:0,entities})
const box={color:15,sides:4,radius:31,x:420,y:0}
const minion={color:15,sides:1,radius:17,x:190,y:125}
test('A square body or a round object alone never activates Crush',()=>{
  const a=createAgent(crush({sync:.45,search:true}),3000),b=createAgent(Dance,3000)
  for(const [i,entities] of [[minion],[box],[box,{...minion,color:2}],[box,{...minion,sides:4}]].entries()){
    const f=frame(i,entities)
    assert.equal(JSON.stringify(a(f)),JSON.stringify(b(f)))
  }
})

test('A side minion chooses the spare barrel without taking the main stream off target',()=>{
  const sample=y=>{
    const act=createAgent(crush({sync:.45,search:true}),3000)
    let action
    for(let i=0;i<=3;i++)action=act(frame(i,[box,{...minion,y}]))
    return Math.atan2(action.aimY*540,action.aimX*960)
  }
  assert.ok(Math.abs(sample(125)-Math.PI/12)<1e-10)
  assert.ok(Math.abs(sample(-125)+Math.PI/12)<1e-10)
})

test('Every other legal class gets byte-identical Dance inputs in sample matches',()=>{
  const make=duelWorker()
  for(const tank of legal){
    if(tank===52)continue
    const sim=make({side:3000,seed:249001000+tank},'arena',[Dance.build,preset(tank)])
    const a=createAgent(crush({sync:.45,search:true}),3000),b=createAgent(Dance,3000)
    let f=sim.observe()
    for(let t=0;t<48&&f.every(g=>g.alive);t++){
      const input=a(f[0])
      assert.equal(JSON.stringify(input),JSON.stringify(b(f[0])),'class '+tank+' tick '+t)
      f=sim.step([input,{fire:true,aimX:-.5}])
    }
  }
})

test('Crush decisions depend only on public frames and hold across duplicate ticks',()=>{
  const make=duelWorker()
  const sim=make({side:3000,seed:249002000,viewTicks:1,jitterTicks:1},'center',[Dance.build,field.Citadel.build])
  const a=createAgent(crush({sync:.45,search:true}),3000),b=createAgent(crush({sync:.45,search:true}),3000),other=createAgent(field.Citadel,3000)
  let f=sim.observe()
  for(let t=0;t<125;t++){
    const before=structuredClone(f[0])
    const act=a(f[0])
    assert.deepEqual(f[0],before)
    assert.deepEqual(act,a(f[0]))
    if(before?.alive){
      const {gridX,gridY,entities,healthFraction,tick}=before
      assert.deepEqual(act,b({gridX,gridY,entities,healthFraction,tick:tick+101,alive:true}))
    }
    f=sim.step([act,other(f[1])])
    if(f.some(view=>view&&!view.alive))break
  }
})

test('A persistent minion and its visible shot permit pursuit before the body enters view',()=>{
  const act=createAgent(crush({search:true,sync:.45}),3000)
  const first=frame(0,[{...minion,x:0,y:-510}])
  assert.deepEqual(act(first),createAgent(Dance,3000)(first))
  const second=frame(1,[{...minion,x:0,y:-501},{...minion,radius:9,x:0,y:-468}])
  const input=act(second)
  assert.equal(input.dy,-1)
  assert.equal(input.dx,0)
})
