import assert from 'node:assert/strict'
import {room,snapshot} from './headless.js'
import {capture,packets,duelWorker} from '../../sim/episode.js'
import {view} from './pair.js'

// The real arena has no artificial queue. Model a delayed human by
// delivering already encoded input packets at the scheduled tick. Compare
// that path with the episode's two independently delayed channels.
export function delayed(seed,weights,inputTicks,viewTicks,steps=40){
  const a=room(seed,weights,()=>()=>({}))
  a.step()
  const b=duelWorker()({seed,side:3000,inputTicks,viewTicks},'arena',[undefined,weights.build])
  const c=a.clients[0],client=b.server().clients[0],x=snapshot(c).x
  const frames=[],queue=[],record={}
  for(let t=0;t<steps;t++){
    const current=capture(c,t,a.e)
    frames.push({camera:current.camera,observation:view(a.e,c,t)})
    const frame=frames[t-viewTicks]
    assert.deepEqual(b.observe()[0],frame?.observation??null)
    const action=frame&&frame.observation.tick%5!==4?
      {dx:t<18?1:-1,dy:t<13?0:1,aimX:t<20?.34:-.28,aimY:.13}:null
    if(action){
      record.firstDecision??=t
      queue[t+inputTicks]=packets(a.e,action,frame)
    }
    for(const bytes of queue[t]??[])c.onMessage(bytes.buffer,true)
    a.step()
    b.step([action,{}])
    const state=snapshot(c)
    assert.deepEqual(state,snapshot(client))
    if(state.flags)record.flags??=t+1
    if(state.x!==x)record.moved??=t+1
  }
  return record
}
