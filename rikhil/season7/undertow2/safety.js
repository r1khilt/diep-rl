// Evaluate intervention rates on matched baseline cameras. If all commands
// are identical, no counterfactual trajectory needs to be approximated.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {digest} from '../matched.js'
import {path,held,schedule,play,vortex} from './game.js'
import {createUndertow2} from './index.js'
import {Linear,Echo,Joint,Pursue,Weave} from './scale.js'
const bank=read('season7/wild/first-wave.json').roster
const guard=Object.fromEntries([31,33,34,35,39,40,44,29,43,52,54,55].map(k=>['Class'+k,bank[k]]))
const plans=[
 [guard,schedule(guard,1795550000,1,['burst','sampled','uneven'])],
 [{Gunner:held.Gunner},schedule({Gunner:held.Gunner},1795551000,3,['center','arena','open','clean'])]
]
export const configs={Linear,Echo,Joint,Pursue,Weave}
export function replay(){
 const rows=[]
 for(const [roster,jobs] of plans)for(const job of jobs){
   const tape={frames:[]},game=play(job,roster,null,tape)
   const expected=createAgent(vortex,tape.side)
   const actions=tape.frames.map(f=>expected(f))
   const stats={}
   for(const [id,w] of Object.entries(configs)){
     const bot=createUndertow2(w,tape.side,createAgent)
     let changed=0
     for(const [i,f] of tape.frames.entries()){
       const a=bot(f),b=actions[i]
       if(a.dx!==b.dx||a.dy!==b.dy||a.aimX!==b.aimX||a.aimY!==b.aimY||a.fire!==b.fire)changed++
     }
     stats[id]=changed
   }
   rows.push({...job,...game,frames:tape.frames.length,hash:digest(actions),stats})
 }
 save(path('safety'),rows)
 assert.ok(rows.every(q=>Object.values(q.stats).every(n=>n===0)))
 console.log(rows.length,'guard games',rows.reduce((v,r)=>v+r.frames,0),'frames')
}
if(import.meta.main)replay()
