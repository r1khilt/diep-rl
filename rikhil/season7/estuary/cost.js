import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {dot} from '../exploiters/equilibrium.js'
import {load,file,schedule} from './run.js'
import {evaluation} from './assess.js'
const layout={standard:'center',physics:'center',arena:'arena',open:'spread',danny:'spread'}
let make
function capture({seed,seat,condition},actor,rival,expected){
 const {condition:c,transport}=modes[condition]
 const {inputTicks,viewTicks,jitterTicks}=profile(transport)
 const order=a=>seat?[a[1],a[0]]:a
 const pair=order([actor,rival])
 const sim=(make??=duelWorker())({...options(seed,c),inputTicks,viewTicks,jitterTicks},layout[c],pair.map(w=>w.build))
 const frames=[],bots=pair.map(w=>createAgent(w,sim.profile.side))
 const act=bots[seat]
 bots[seat]=f=>{if(f?.alive)frames.push(f);return act(f)}
 const links=transport?bots.map((b,i)=>receiver(b,seed,i,transport)):null
 let view=sim.observe(),state=sim.audit(),t=0
 while(t<1500&&state.every(w=>w.health>0)){
  view=sim.step(bots.map((b,i)=>links?links[i].sample(view[i],t):b(view[i])))
  state=sim.audit();t++
 }
 const hp=order(state.map(w=>w.health))
 assert.deepEqual([Number(hp[0]>0)-Number(hp[1]>0),t,Number(hp.every(x=>x>0)),...hp],expected)
 return {frames,side:sim.profile.side}
}
export function cost(){
 const {policy,panels:{peers:[players,bench]}}=evaluation()
 const data=load('peers'),slots=schedule(data.config)
 const results={}
 for(const [j,key] of policy.rows.entries()){
  const w=players[key],clips=[]
  for(const [i,q] of slots.entries()){
   // Rotate through the four opponents across eight modes. Both seats
   // and the first start for the selected opponent are always included.
   const a=data.config.conditions.indexOf(q.condition)
   if(i%32!==8*(a%4)+q.seat)continue
   clips.push(capture(q,w,bench[q.enemy],data.records[i][j]))
  }
  assert.equal(clips.length,16)
  const frames=clips.reduce((n,q)=>n+q.frames.length,0),times=[]
  for(let i=0;i<7;i++){
   let ms=0
   for(const clip of clips){
    const act=createAgent(w,clip.side),start=performance.now()
    for(const f of clip.frames)act(f)
    ms+=performance.now()-start
   }
   if(i>=2)times.push(1000*ms/frames)
  }
  results[key]={frames,times,median:times.toSorted((a,b)=>a-b)[2]}
  console.log(key,frames,results[key].median)
 }
 const means=Object.fromEntries(Object.entries(policy.rules).map(([k,w])=>[k,dot(w,policy.rows.map(id=>results[id].median))]))
 return {results,means}
}
if(import.meta.main)save(file('cost'),cost())
