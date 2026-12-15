import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {mutate} from '../wild/shards.js'
import {opening} from '../wild/field.js'
import {legal} from '../builds.js'
import {rng} from '../../sim/engine.js'
import {createStarling} from './index.js'

export const pilot=read('models/sextantgru.json')
export const field={...read('season7/wild/first-wave.json').roster,42:read('models/equinox.json')}
for(const id of [3,4,7,20])field[id]=opening(id)
assert.deepEqual(Object.keys(field).map(Number),legal.slice().sort((a,b)=>a-b))
export const names=['Hunter','Predator']
export const rivals={Hunter:field[19],Predator:field[28]}
for(const id of names)for(let i=0;i<8;i++)
 rivals[id+i]=mutate(rivals[id],'chase',rng(1659900000+100*rivals[id].build.tank+i),i<3?.65:1.15)
export const modes8=['center','open','physics','short','sampled','half','burst','uneven']
export const pair=(seed,enemy,mode)=>[0,1].map(seat=>({seed,seat,enemy,mode}))
let make
export function game({seed,seat,enemy,mode},config,limit=1500){
 assert.ok(Number.isInteger(seed)&&seed>=1650000000&&seed<1660000000)
 const {condition,transport}=modes[mode]
 const env=options(seed,condition)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(env,{inputTicks,viewTicks,jitterTicks})
 }
 const opponent=rivals[enemy]??field[enemy],order=a=>seat?a.reverse():a
 const layout=condition==='arena'?'arena':['open','danny'].includes(condition)?'spread':'center'
 const sim=(make??=duelWorker())(env,layout,order([pilot.build,opponent.build]))
 const base=createAgent(pilot,env.side)
 const agent=config?createStarling(config,env.side,base):base
 const bots=order([agent,createAgent(opponent,env.side)])
 const peers=transport&&bots.map((bot,i)=>receiver(bot,seed,i,transport))
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(a=>a.health>0)){
   frames=sim.step(peers?peers.map((p,i)=>p.sample(frames[i],ticks)):[bots[0](frames[0]),bots[1](frames[1])])
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(s=>s.health))
 return {seed,seat,enemy,mode,ticks,hp,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(v=>v>0),...agent.record?.()}
}
if(import.meta.main){
 const rows=[]
 for(const enemy of names)for(const [i,mode] of modes8.entries()){
   const games=Array.from({length:3},(_,j)=>pair(1650001000+i*10+j,enemy,mode)).flat().map(q=>game(q,null))
   console.log(enemy,mode,count(games))
   rows.push(...games)
   save('runs/s7/starling-base.json',rows)
 }
}
