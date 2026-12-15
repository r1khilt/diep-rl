import assert from 'node:assert/strict'
import test from 'node:test'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {playable} from '../season7/juno/playable.js'
import {createPentaDetector} from '../season7/corvus/detect.js'

test('Corvus recognizes the Tempo opening in both seats and ignores a Spread Shot mirror',()=>{
  const start=duelWorker(), juno=playable('Juno',read), tempo=read('models/tempo.json')
  for(const opponent of [tempo,juno])for(const seat of [0,1]){
    const players=seat?[opponent,juno]:[juno,opponent]
    const sim=start({seed:1902980000,side:3000},'center',players.map(p=>p.build))
    const pilots=players.map(p=>createAgent(p,3000)), detect=createPentaDetector()
    let frames=sim.observe(), first
    for(let t=0;t<80;t++){
      const frame=frames[seat]
      if(detect(frame))first??=frame.tick
      assert.equal(detect(frame),first!==undefined)
      frames=sim.step(pilots.map((act,i)=>act(frames[i])))
    }
    if(opponent===tempo)assert.ok(first>=5&&first<=16)
    else assert.equal(first,undefined)
  }
})

test('Corvus needs fresh inward pairs and keeps its detection only for this duel',()=>{
  const body={x:400,y:0,radius:34,sides:1,color:15,self:false}
  const frame=(tick,dx,dy)=>({alive:true,tick,entities:[body,
    ...[-dy,dy].map(y=>({...body,x:body.x+dx,y,radius:14}))]})
  const detect=createPentaDetector()
  assert.equal(detect(null),false)
  assert.equal(detect(frame(5,62,26)),false) // outward
  assert.equal(detect(frame(8,-40,40)),false)
  assert.equal(detect(frame(35,-62,26)),false) // old wide pair expired
  assert.equal(detect(frame(38,-40,40)),true)
  const empty={tick:100,alive:true,entities:[]}
  assert.equal(detect(empty),true)
  assert.equal(createPentaDetector()(empty),false)
})
