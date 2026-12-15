import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {receiver} from '../transfer/stress.js'
import {digest} from '../matched.js'

export const path=k=>'season7/selene/'+k+'.json'
export const vortex=read('models/vortex.json')
assert.equal(digest(vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
import {trainingLines} from '../sundial/pressure.js'
import {delayed} from '../tern/feeds.js'
export const mirrors=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
const entries=Object.entries(mirrors)
assert.equal(entries.length,14)
export const training=Object.fromEntries(entries.filter((_,i)=>i%2===0))
export const held=Object.fromEntries(entries.filter((_,i)=>i%2===1))
export const feeds=['lag1','lag3','lag5','lag7','lag9','nearOdd','mid','thin','displaced','longView']
export function schedule(roster,seed,n,conditions=feeds){
 const rows=[]
 for(let i=0;i<n;i++)for(const condition of conditions)for(const enemy of Object.keys(roster)){
   for(const seat of [0,1])rows.push({seed,seat,condition,enemy})
   seed++
 }
 return rows
}
let make
export function play({seed,seat,condition,enemy},roster,model,tape){
 assert.ok(seed>=1799500000&&seed<1800000000)
 const {condition:mode,transport={}}=delayed[condition]??modes[condition]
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
   frames=sim.step(peers.map((peer,i)=>peer.sample(frames[i],ticks)))
   state=sim.audit();ticks++
 }
 const hp=order(state.map(q=>q.health)),result=+(hp[0]>0)-+(hp[1]>0)
 return {result,ticks,hp,...bot.stats}
}
