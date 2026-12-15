import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {receiver} from '../transfer/stress.js'
import {digest} from '../matched.js'
import {createSolent} from './index.js'
export const path=k=>'season7/solent/'+k+'.json'
export const vortex=read('models/vortex.json')
assert.equal(digest(vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
const load=k=>read('season7/'+k+'/local.json')
export const training={Osprey:load('osprey'),Pincer:load('pincer'),Formation:load('formation'),Quay:load('quay')}
export const held={School:load('school'),Kitehawk:load('kitehawk'),Citadel:load('citadel')}
assert.equal(new Set(Object.values({...training,...held}).map(digest)).size,7)
export const feeds=['half','near','sampled','far']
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
 assert.ok(seed>=2146500000&&seed<2147000000)
 const {condition:mode,transport={}}=modes[condition]
 const {inputTicks=0,viewTicks=0,jitterTicks=0}=transport
 const opts={...options(seed,mode),inputTicks,viewTicks,jitterTicks}
 const foe=roster[enemy],order=a=>seat?a.reverse():a
 const sim=(make??=duelWorker())(opts,{danny:'spread',arena:'arena',open:'spread'}[mode]??'center',order([vortex.build,foe.build]))
 const base=createAgent(vortex,opts.side),bot=model===null?base:createSolent(model,opts.side,base)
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
export function train(extend=false){
 const rows=extend?read(path("train")):[],start=performance.now()
 if(extend)assert.equal(rows.length,192)
 for(const job of schedule(training,2146500000,16).slice(rows.length)){
   const games=[0,1,2,3].map(arm=>play(job,training,arm))
   const x=games[0].x
   for(const g of games)assert.deepEqual(g.x,x)
   rows.push({...job,x,at:games[0].at,games:games.map(g=>[g.result,g.ticks,...g.hp,g.changes])})
   if(rows.length%16===0){
     save(path('train'),rows)
     console.log(rows.length*4,'games',rows.filter(r=>r.x).length,'active',Math.round((performance.now()-start)/1000),'seconds')
   }
 }
}
if(import.meta.main)train(process.argv[2]==='extend')
