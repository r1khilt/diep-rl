import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {createPrismArc} from './index.js'
import {Orrery as reference} from '../orrery/repair.js'
export {reference}
export const load=id=>read('models/'+id+'.json')
export const train={Sextant:load('sextantgru'),Equinox:load('equinox'),Polar:load('polar'),Orrery:reference}
const orbital=read('season7/orbitals/local.json')
export const experts={Orbit:orbital,Kite:read('season7/prismshift/tactical.json'),North:load('northstar'),
 Pin:{...orbital,breakwater:{...orbital.breakwater,gap:310,protect:4,drive:3.1,danger:14,slide:.55,turn:28}},
 Wall:{...orbital,breakwater:{...orbital.breakwater,gap:390,danger:35,hold:.3,attack:1.7,protect:5}},
 Snap:{...orbital,breakwater:{...orbital.breakwater,gap:295,drive:2,turn:36,danger:11,attack:2,slide:1.6,protect:1}}}
const make=duelWorker()
export function play({seed,seat,condition,enemy},b,p,limit=1500){
 assert.ok(seed>=1630000000&&seed<1640000000&&Number.isSafeInteger(seed))
 const {condition:format,transport}=modes[condition]
 const settings=options(seed,format)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?[a[1],a[0]]:a
 const sim=make(settings,{open:'spread',danny:'spread',arena:'arena'}[format]??'center',order([reference.build,b.build]))
 const side=sim.profile.side
 const bot=createPrismArc(p,side,createAgent(reference,side),createAgent)
 const actors=order([bot,createAgent(b,side)])
 const peers=transport&&actors.map((act,i)=>receiver(act,seed,i,transport))
 let s=sim.audit(),f=sim.observe(),ticks=0
 while(ticks<limit&&s.every(x=>x.health>0)){
   f=sim.step(actors.map((act,i)=>peers?peers[i].sample(f[i],ticks):act(f[i])))
   ticks++
   s=sim.audit()
 }
 const hp=order(s.map(x=>x.health))
 return {seed,seat,condition,enemy,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(x=>x>0),hp,...bot.sample()}
}
export const conditions=['center','open','physics','clean','short','sampled','half','burst','uneven']
export function* schedule(seed,n,enemies,keys=conditions){
 assert.ok(Number.isInteger(n)&&n>0&&seed>=1630000000&&seed+n*keys.length*Object.keys(enemies).length<=1640000000)
 for(const condition of keys)for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1])yield {seed,condition,enemy,seat}
}
