import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {createBramble} from './index.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {opening} from '../wild/field.js'

export const base=read('models/equinox.json')
export const wild=read('season7/wild/first-wave.json').roster
export const enemies={Tri:wild[35],Mega:wild[34]}
for(const [name,w] of Object.entries({...enemies})){
 const {tank}=w.build
 enemies[name+'Chase']={...w,wild:{...w.wild,gap:125,orbit:1.4,turn:31,drive:2.8,lead:.78}}
 enemies[name+'Fast']=opening(tank,1)
 enemies[name+'Strafe']={...w,wild:{...w.wild,orbit:-2.1,turn:67,gap:380,shelter:1.6,lead:.5,drive:1.8}}
 enemies[name+'Mutant']=mutate(w,'lattice',rng(1559900000+tank),1.15)
}
export const modes8=['center','open','physics','short','sampled','burst','uneven','half']
export function pair(seed,enemy,mode){
 return [0,1].map(seat=>({seed,enemy,mode,seat}))
}
let make
export function play({seed,seat,mode,enemy},model,limit=1500){
 assert.ok(Number.isInteger(seed)&&seed>=1550000000&&seed<1560000000)
 const {condition,transport}=modes[mode]
 const settings=options(seed,condition)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?a.reverse():a
 const foe=enemies[enemy]??wild[enemy]
 const layout=condition==='arena'?'arena':['open','danny'].includes(condition)?'spread':'center'
 const sim=(make??=duelWorker())(settings,layout,order([base.build,foe.build]))
 const pilot=createAgent(base,settings.side)
 const act=model?createBramble(model,settings.side,pilot):pilot
 const bots=order([act,createAgent(foe,settings.side)])
 const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(s=>s.health>0)){
   frames=sim.step(peers?peers.map((p,i)=>p.sample(frames[i],ticks)):[bots[0](frames[0]),bots[1](frames[1])])
   state=sim.audit();ticks++
 }
 const hp=order(state.map(s=>s.health)),result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,mode,enemy,result,ticks,hp,timeout:hp.every(v=>v>0),...act.bramble?.()}
}
if(import.meta.main){
 const rows=[]
 for(const enemy of ['Tri','Mega'])for(const [i,mode] of modes8.entries()){
   const games=Array.from({length:4},(_,j)=>pair(1550000100+10*i+j,enemy,mode)).flat().map(q=>play(q,null))
   console.log(enemy,mode,count(games))
   rows.push(...games);save('runs/s7/bramble-base.json',rows)
 }
}
