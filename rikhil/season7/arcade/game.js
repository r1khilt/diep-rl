import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {createArcade} from './index.js'
import {createPrismArc} from '../prismarc/index.js'
import {Orrery as reference} from '../orrery/repair.js'
export {reference}
export const load=id=>read('models/'+id+'.json')
export const train={Sextant:load('sextantgru'),Equinox:load('equinox'),Polar:load('polar'),Orrery:reference}
const arc=read('season7/prismarc/local.json')
const make=duelWorker()
export function competing(w,side){
 const pilot=createAgent(w,side)
 if(!w.arcadeVariant)return pilot
 const p=w.arcadeVariant
 return f=>{
   const a=pilot(f)
   if(!a.fire)return a
   const theta=Math.atan2(a.aimY*540,a.aimX*960)+p.bias+p.amplitude*(Math.floor(f.tick/p.period)%2?1:-1)
   return {...a,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
 }
}
export function play({seed,seat,condition,enemy},b,p,limit=1500){
 assert.ok(seed>=1690000000&&seed<1700000000&&Number.isSafeInteger(seed))
 const {condition:format,transport}=modes[condition]
 const settings=options(seed,format)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?[a[1],a[0]]:a
 const sim=make(settings,{open:'spread',danny:'spread',arena:'arena'}[format]??'center',order([reference.build,b.build]))
 const side=sim.profile.side
 const base=createAgent(reference,side)
 const prism=createPrismArc(arc,side,base,createAgent)
 const bot=createArcade(p,side,p.orrery?base:prism)
 const actors=order([bot,competing(b,side)])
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
 assert.ok(Number.isInteger(n)&&n>0&&seed>=1690000000&&seed+n*keys.length*Object.keys(enemies).length<=1700000000)
 for(const condition of keys)for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1])yield {seed,condition,enemy,seat}
}
