import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {legal,preset} from '../season7/builds.js'
import {createNettle} from '../season7/nettle/index.js'
import {Rook,Kestrel,Nettle,challenge,field,grids} from '../season7/nettle/recipe.js'
import {job} from '../season7/league.js'
import {duel} from '../season6/duel.js'

const body={sides:1,radius:34,color:15,x:240,y:-30}
const trap={sides:3,radius:12,color:15,x:190,y:35}
const pellet={sides:1,radius:10,color:15,x:140,y:45}
const frame=(tick,...items)=>({alive:true,tick,gridX:0,gridY:0,entities:[body,...items],healthFraction:1})
const base={dx:-1,dy:-1,fire:false,aimX:-.1,aimY:-.1}
test('Nettle demands corroborating evidence and can distinguish the two barriers',()=>{
  const a=createNettle(Kestrel,3000,()=>base)
  assert.equal(a(frame(15)),base)
  assert.equal(a(frame(16,trap)),base)
  assert.equal(a(frame(16,trap,pellet)),base)
  assert.ok(a(frame(17,trap)).fire)
  assert.equal(a(frame(101)),base)
  assert.ok(a(frame(102,pellet,trap)).fire)
  const b=createNettle(Kestrel,3000,()=>base)
  for(let t=0;t<10;t++)assert.equal(b(frame(200+t,...(t===1?[trap]:[]))),base)
  assert.throws(()=>createNettle({...Kestrel,build:preset(12)},3000,()=>base))
})
test('No intervention against non-trap classes on matched camera sequences',()=>{
  const make=duelWorker()
  for(const id of legal.filter(id=>![31,33,35,44].includes(id))){
    const enemy={build:preset(id),pilot:{}}
    const env=make({seed:69300000+id,side:3000},'center',[Rook.build,enemy.build])
    const a=createAgent(Nettle,3000),b=createAgent(Rook,3000),c=createAgent(enemy,3000)
    let f=env.observe()
    for(let t=0;t<155&&f.every(g=>g.alive);t++){
      const act=a(f[0])
      assert.deepEqual(act,b(f[0]),'unexpected change for class '+id+' at '+t)
      f=env.step([act,c(f[1])])
    }
  }
})
test('Kestrel and the 48-class challenge reproduce from the league inputs',()=>{
  assert.deepEqual(Kestrel,read('models/kestrel.json'))
  const batch=Object.values(field())
  assert.equal(batch.length,228)
  assert.deepEqual([...new Set(batch.map(p=>p.build.tank))].sort((a,b)=>a-b),legal)
  assert.equal(Object.keys(challenge()).length,22)
  assert.deepEqual(Object.values(grids()).map(v=>Object.keys(v.players).length),[55,7,8])
})
test('All five nominal modes accept Kestrel against the counter to the old champion',()=>{
  const enemy=read('season7/exploiters/snare.json')
  for(const [i,mode] of ['standard','open','physics','arena','lag'].entries()){
    const g=duel(job(Kestrel,enemy,69410010+i,i%2,mode))
    assert.ok(g.hp.every(Number.isFinite)&&g.ticks>0)
    assert.equal(g.decisions,undefined)
  }
})
