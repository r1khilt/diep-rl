import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {duelWorker} from '../sim/episode.js'
import {loadNet,createBooster,boosterBuild,BOOSTER,PENTA} from '../versus/booster.js'

const net=loadNet(),tempo=read('models/tempo.json'),danny={booster:'models/danny-fix3-2650'}

test("the JS actor matches Danny's torch model on recorded observations",()=>{
 const {length,cases}=read('test/versus-logits.json')
 for(const {obs,torch} of cases){
  const x=new Float32Array(length)
  for(const [i,v] of obs) x[i]=v
  const js=net.logits(x).flatMap(v=>Array.from(v))
  js.forEach((v,i)=>assert.ok(Math.abs(v-torch[i])<1e-3,`logit ${i}: ${v} vs ${torch[i]}`))
  const argmax=(a,s,e)=>a.slice(s,e).indexOf(Math.max(...a.slice(s,e)))
  for(const [s,e] of [[0,9],[9,33],[33,35]]) assert.equal(argmax(js,s,e),argmax(torch,s,e))
 }
})

test("Danny's Booster spawns with his build and writes his inputs directly",()=>{
 assert.deepEqual(boosterBuild(net),{tank:BOOSTER,stats:[7,7,7,7,0,3,2,0]})
 const sim=duelWorker()({seed:17000000,side:3000},'center',[boosterBuild(net)])
 const {e,clients}=sim.server()
 const [me,it]=clients.map(c=>c.camera.cameraData.values)
 assert.deepEqual([me.level,me.player.currentTank,Array.from(me.statLevels.values)],[45,BOOSTER,[7,7,7,7,0,3,2,0]])
 assert.equal(it.player.currentTank,PENTA)
 const agent=createBooster(net,{e,game:e.game,client:clients[0],limit:1500})
 assert.equal(agent(),null)
 const {move,aim,fire}=agent.last(),inputs=clients[0].inputs,{x,y}=me.player.positionData.values
 const angle=aim/24*2*Math.PI
 assert.ok(Math.abs(inputs.mouse.x-x-400*Math.cos(angle))<1e-6&&Math.abs(inputs.mouse.y-y-400*Math.sin(angle))<1e-6)
 assert.equal(Math.round(Math.hypot(inputs.movement.x,inputs.movement.y)),move?1:0)
 assert.equal(inputs.flags,fire?e.InputFlags.leftclick:0)
 // Penta Shot is his held-out class: identity hidden, class descriptor shown.
 const row=agent.last().obs.subarray(95,95+83)
 assert.equal(row[0],1)
 assert.equal(row[17+PENTA],0)
 assert.ok(row[17+56]>0)
})

test('Danny against Tempo is reproducible in both formats',()=>{
 for(const condition of ['standard','danny']){
  const a=duel({seed:17000005,condition,seat:1,policies:[danny,tempo],limit:150})
  const b=duel({seed:17000005,condition,seat:1,policies:[danny,tempo],limit:150})
  assert.deepEqual([a.result,a.ticks,a.hp,a.hurt],[b.result,b.ticks,b.hp,b.hurt])
 }
})

test('Class masks are local to one observation even when different checkpoints share an engine',()=>{
 const make=duelWorker(),spec={seed:17000000,side:3000}
 const {e,clients}=make(spec,'center',[boosterBuild(net)]).server()
 const player=m=>createBooster(m,{e,game:e.game,client:clients[0]})
 const masked=player(net),shown=player({...net,meta:{...net.meta,mask_class_ids:[]}})
 masked()
 assert.equal(masked.last().obs[95+17+PENTA],0)
 assert.equal(e.maskedClassIds.size,0)
 shown()
 assert.equal(shown.last().obs[95+17+PENTA],1)
 assert.equal(make(spec).server().e.maskedClassIds.size,0)
})
