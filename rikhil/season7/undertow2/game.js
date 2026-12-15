import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {receiver} from '../transfer/stress.js'
import {digest} from '../matched.js'

export const path=k=>'season7/undertow2/'+k+'.json'
export const vortex=read('models/vortex.json')
assert.equal(digest(vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
import {mutate} from '../wild/shards.js'
import {rng} from '../../sim/engine.js'
const Gunner=read('season7/wild/first-wave.json').roster[32]
const family=(seed,n)=>Object.fromEntries(Array.from({length:n},(_,i)=>['G'+(seed+i),mutate(Gunner,'lattice',rng(seed+i),.65+.25*(i%4))]))
export const training=family(1795990000,6)
export const held={Gunner,...family(1795990100,8)}
assert.equal(new Set(Object.values({...training,...held}).map(digest)).size,15)
export const feeds=['burst','uneven','jitter','loss','short','sampled']
export function schedule(roster,seed,n,conditions=feeds){
 const rows=[]
 for(let i=0;i<n;i++)for(const condition of conditions)for(const enemy of Object.keys(roster)){
   for(const seat of [0,1])rows.push({seed,seat,condition,enemy})
   seed++
 }
 return rows
}
export const extra={
 storm:{condition:'danny',transport:{inputTicks:3,viewTicks:3,jitterTicks:3,drop:.26,burst:5}},
 drift:{condition:'open',transport:{inputTicks:3,viewTicks:2,jitterTicks:2,drop:.16,burst:4}},
 cloud:{condition:'arena',transport:{inputTicks:2,viewTicks:4,jitterTicks:2,drop:.22,burst:6}},
 chop:{condition:'danny',transport:{inputTicks:1,viewTicks:2,jitterTicks:1,drop:.24,burst:4}}
}
let make
export function play({seed,seat,condition,enemy},roster,model,tape){
 assert.ok(seed>=1795500000&&seed<1796000000)
 const {condition:mode,transport={}}=extra[condition]??modes[condition]
 const {inputTicks=0,viewTicks=0,jitterTicks=0}=transport
 const opts={...options(seed,mode),inputTicks,viewTicks,jitterTicks}
 const foe=roster[enemy],order=a=>seat?a.reverse():a
 const sim=(make??=duelWorker())(opts,{danny:'spread',arena:'arena',open:'spread'}[mode]??'center',order([vortex.build,foe.build]))
 const base=createAgent(vortex,opts.side),bot=model===null?base:model(opts.side,base)
 if(tape)tape.side=opts.side
 const record=f=>{tape.frames.push(f);return bot(f)}
 const peers=order([tape?record:bot,createAgent(foe,opts.side)]).map((b,i)=>receiver(b,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<1500&&state.every(q=>q.health>0)){
   if(tape?.labels){const q=state[1-seat];tape.labels.push([q.x,q.y])}
   frames=sim.step(peers.map((peer,i)=>peer.sample(frames[i],ticks)))
   state=sim.audit();ticks++
 }
 const hp=order(state.map(q=>q.health)),result=+(hp[0]>0)-+(hp[1]>0)
 return {result,ticks,hp,...bot.stats}
}
