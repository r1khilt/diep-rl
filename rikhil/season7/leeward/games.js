import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {createLeeward} from './index.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'

export const equinox=read('models/equinox.json'),gru=read('models/sextantgru.json')
export const wild=read('season7/wild/first-wave.json').roster
export const classes=['Rocketeer','Hybrid']
export const enemies={Rocketeer:wild[55],Hybrid:wild[25]}
for(const [id,w] of Object.entries({...enemies})){
 for(let j=0;j<8;j++)enemies[id+j]=mutate(w,'payload',rng(1609900000+100*w.build.tank+j),j<3?.85:1.15)
}
export const channels=['center','open','physics','short','sampled','burst','uneven','half']
export const pair=(seed,enemy,mode)=>[0,1].map(seat=>({seed,enemy,mode,seat}))
let make
export function play({seed,seat,mode,enemy},policy,limit=1500){
 assert.ok(Number.isInteger(seed)&&seed>=1600000000&&seed<1610000000)
 const {condition,transport}=modes[mode]
 const settings=options(seed,condition)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?a.reverse():a
 const foe=enemies[enemy]??wild[enemy]
 const layout=condition==='arena'?'arena':['open','danny'].includes(condition)?'spread':'center'
 const sim=(make??=duelWorker())(settings,layout,order([gru.build,foe.build]))
 const pilot=createAgent(policy==='Equinox'?equinox:gru,settings.side)
 const act=typeof policy==='object'?createLeeward(policy,settings.side,pilot):pilot
 const bots=order([act,createAgent(foe,settings.side)])
 const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(s=>s.health>0)){
   frames=sim.step(peers?peers.map((p,i)=>p.sample(frames[i],ticks)):[bots[0](frames[0]),bots[1](frames[1])])
   state=sim.audit();ticks++
 }
 const hp=order(state.map(s=>s.health)),result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,mode,enemy,result,ticks,hp,timeout:hp.every(v=>v>0),...act.leeward?.()}
}
if(import.meta.main){
 const rows=[]
 for(const id of classes)for(const [i,mode] of channels.entries()){
   const jobs=Array.from({length:4},(_,j)=>pair(1600000100+10*i+j,id,mode)).flat()
   const runs=['Equinox','GRU'].map(p=>jobs.map(q=>play(q,p)))
   console.log(id,mode,...runs.map(g=>{const {w,l,d,ticks}=count(g);return [w,l,d,ticks]}))
   rows.push(...runs);save('runs/s7/leeward-base.json',rows)
 }
}
