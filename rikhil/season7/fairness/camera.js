import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {legal,preset,types,z} from '../builds.js'
import {read} from '../../season6/common.js'

// Vary class and public zoom. Independently reconstruct screen coordinates
// and check self health and score against the actual delivered samples.
export function cameras(seed=840010000){
  const make=duelWorker(),Cross=read('season7/vtrace/cross.json')
  let checks=0
  for(const [i,id] of legal.entries()){
    const self=preset(id),sim=make({seed:seed+i,side:3000},'center',[self,Cross.build])
    let f=sim.observe()[0]
    const {clients}=sim.server(),me=clients[0].camera.cameraData.values
    for(let tick=0;tick<3;tick++){
      assert.equal(f.tank,id)
      assert.deepEqual(f.stats,self.stats)
      const zoom=z*types[id].fieldFactor
      assert.ok(Math.abs(me.FOV-zoom)<1e-8)
      assert.equal(f.gridX,Math.round(me.cameraX*zoom))
      assert.equal(f.gridY,Math.round(me.cameraY*zoom))
      const body=me.player,h=body.healthData.values
      assert.equal(h.maxHealth,138+20*self.stats[6])
      assert.equal(f.healthFraction,Math.round(h.health*100/h.maxHealth)/100)
      assert.equal(f.score,me.score)
      const own=f.entities.find(o=>o.self)
      assert.equal(own.radius,Math.round(body.physicsData.values.size*zoom))
      assert.equal(own.x,Math.round((body.positionData.values.x-me.cameraX)*zoom))
      assert.equal(own.y,Math.round((body.positionData.values.y-me.cameraY)*zoom))
      checks++
      f=sim.step([{dx:1,fire:true,aimX:.5},{}])[0]
    }
  }
  return checks
}

// All privileged changes happen between captures, outside a controller.
// A delayed pipeline must expose the old values until each sample arrives.
export function delay(seed=840020000){
  const pilot=read('season7/vtrace/cross.json')
  const sim=duelWorker()({seed,side:3000,viewTicks:3},'center',[pilot.build,pilot.build])
  const {clients}=sim.server(),camera=clients[0].camera
  const samples=[]
  let frame=sim.observe()[0]
  for(let tick=0;tick<12;tick++){
    const {player,score}=camera.cameraData.values
    const h=player.healthData.values
    samples.push({tick,score,healthFraction:Math.round(100*h.health/h.maxHealth)/100})
    if(tick<3)assert.equal(frame,null)
    else{
      const {tick:t,score,healthFraction}=frame
      assert.deepEqual({tick:t,score,healthFraction},samples[tick-3])
      assert.notEqual(score,samples[tick].score)
      assert.notEqual(healthFraction,samples[tick].healthFraction)
    }
    camera.addScore(11)
    h.health-=4
    frame=sim.step([{},{}])[0]
  }
}

// A score read throws before the command can be calculated. A fresh actor
// receives the same screen, with no references back to the simulator.
export function withoutScore(players,seed=840030000){
  const make=duelWorker(),opponent=players.Kestrel
  let decisions=0
  for(const [i,p] of Object.values(players).entries()){
    const sim=make({seed:seed+i,side:3000},'center',[p.build,opponent.build])
    const act=createAgent(p,3000),clean=createAgent(p,3000),enemy=createAgent(opponent,3000)
    let [f,g]=sim.observe()
    for(let tick=0;tick<90&&f.alive&&g.alive;tick++){
      const copy=structuredClone(f)
      Object.defineProperty(copy,'score',{get(){throw Error('Controller read the unrounded camera score')}})
      const command=act(f)
      assert.deepEqual(clean(copy),command)
      ;[f,g]=sim.step([command,enemy(g)])
      decisions++
    }
  }
  return decisions
}
