import {read,save,count} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {receiver,profile} from '../transfer/stress.js'
import {opening} from '../wild/field.js'
import {createBreach} from './breach.js'
import assert from 'node:assert/strict'

const polar=read('models/polar.json')
const wave=read('season7/wild/first-wave.json').roster
export const enemies={Auto:wave[44],Gunner:wave[32]}
for(const [name,w] of Object.entries({...enemies})){
 enemies[name+'Vary']={build:w.build,wild:{...w.wild,drive:1.85,gap:w.wild.gap*.8,turn:40}}
 enemies[name+'Rush']=opening(w.build.tank,0)
 enemies[name+'Fast']=opening(w.build.tank,1)
 enemies[name+'Wide']={build:w.build,wild:{...w.wild,orbit:-w.wild.orbit*1.5,gap:w.wild.gap+45,turn:34,lead:.7,vertical:w.wild.vertical*.8}}
}
let make
export function match({seed,seat,enemy,mode},p,limit=1500,pilot=polar){
 assert.ok(seed>=1468000000&&seed<1470000000&&[0,1].includes(seat))
 const order=xs=>seat?xs.reverse():xs
 const {condition,transport}=modes[mode]??{condition:mode}
 const rival=enemies[enemy],settings=options(seed,condition)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const sim=(make??=duelWorker())(settings,condition==='arena'?'arena':['open','danny'].includes(condition)?'spread':'center',order([pilot.build,rival.build]))
 const base=createAgent(pilot,settings.side)
 const act=p?createBreach(p,settings.side,base):base
 const bots=order([act,createAgent(rival,settings.side)])
 const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(q=>q.health>0)){
   frames=sim.step(peers?peers.map((p,i)=>p.sample(frames[i],ticks)):[bots[0](frames[0]),bots[1](frames[1])])
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(q=>q.health))
 const result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,enemy,mode,ticks,result,hp,timeout:hp.every(x=>x>0),...act.usage?.()}
}
export function plan(seed,n,enemy,mode){
 return Array.from({length:n*2},(_,i)=>({seed:seed+(i>>1),seat:i%2,enemy,mode}))
}
if(import.meta.main){
 const [enemy]=process.argv.slice(2)
 const rows=[]
 for(const mode of ['standard','lag','arena','open']){
   const games=plan(1468000200+rows.length,10,enemy,mode).map(q=>match(q,null))
   console.log(enemy,mode,count(games))
   rows.push(...games)
   save('runs/s7/surge-baseline-'+enemy+'.json',rows)
 }
}
