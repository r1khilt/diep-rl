import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {createCompass} from './index.js'

export const polar=read('models/polar.json'),solstice=read('models/solstice.json')
export const coast={...polar,glint:{mode:'coast',steer:false}}
export const ids=[22,15,21,6,5,14,2,23,18,1,13,0,8,9,24]
export const conditions=['center','open','physics','short','sampled','burst','uneven','half']
export const phases={train:0,dev:1,test:2}
export function jobs(phase,rep,n,part,parts){
 assert.ok(Object.hasOwn(phases,phase)&&Number.isInteger(rep)&&rep>=0&&rep<9)
 assert.ok(Number.isInteger(n)&&n>0&&n<=2000&&Number.isInteger(part)&&Number.isInteger(parts)&&part>=0&&part<parts&&parts<=120)
 const seed=1490000000+rep*1000000+phases[phase]*300000
 const rows=[]
 for(let i=0;i<n;i++)for(const [k,id] of ids.entries())for(const [m,mode] of conditions.entries()){
   const index=i*120+k*8+m
   if(index%parts!==part)continue
   for(const seat of [0,1])rows.push({seed:seed+index,id,mode,seat,i})
 }
 return rows
}
let make
export function play(q,w,limit,model,plain=false){
 const {seed,mode,seat}=q,{condition,transport}=modes[mode]
 const settings=options(seed,condition)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?a.reverse():a
 const layout=condition==='arena'?'arena':['open','danny'].includes(condition)?'spread':'center'
 const sim=(make??=duelWorker())(settings,layout,order([polar.build,w.build]))
 const actor=plain?createAgent([solstice,coast,polar][model],settings.side):
   createCompass({...solstice,compassAim:model},settings.side,createAgent(polar,settings.side))
 const bots=order([actor,createAgent(w,settings.side)])
 const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(q=>q.health>0)){
   frames=sim.step(peers?peers.map((p,i)=>p.sample(frames[i],ticks)):[bots[0](frames[0]),bots[1](frames[1])])
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(s=>s.health))
 return {result:Number(hp[0]>0)-Number(hp[1]>0),ticks,hp,...actor.choice?.()}
}
export function collect(q,w,limit){
 const a=play(q,w,limit,0)
 const outcomes=[a]
 if(a.x)for(const arm of [1,2])outcomes.push(play(q,w,limit,arm,true))
 return {...q,x:a.x,tick:a.tick,rows:outcomes.map(r=>[r.result,r.ticks,...r.hp])}
}
