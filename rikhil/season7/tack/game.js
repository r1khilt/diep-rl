import assert from 'node:assert/strict'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {Rapid5} from '../sundial/speed.js'
import {gear} from '../gyre/cross.js'
import {Variable} from '../sirocco/extension.js'
import {entireField} from '../sextant/panel.js'
import {rivals} from '../orrery/recipe.js'
import {save,read} from '../../season6/common.js'
export const {trim,...Five}=Rapid5
assert.deepEqual(Five,gear(Variable,5))
export {Rapid5,entireField}
export const all=Object.keys(modes)
export const penta=(seed,n,include=true)=>rivals(['PentaShot'],seed,n,include,entireField)
export const file=k=>'season7/tack/'+k+'.json'
export function* schedule(seed,n,enemies,keys=all){
 assert.ok(Number.isInteger(n)&&n>0&&seed>=2110000000&&seed+n*keys.length*Object.keys(enemies).length<=2120000000)
 for(const condition of keys)for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1])yield {seed,condition,enemy,seat}
}
const make=duelWorker()
export function play(q,b,create,limit=1500){
 const {seed,seat,condition}=q
 assert.ok(seed>=2110000000&&seed<2120000000&&Number.isSafeInteger(seed))
 const {condition:format,transport}=modes[condition]
 const settings=options(seed,format)
 if(transport){
  const {inputTicks,viewTicks,jitterTicks}=profile(transport)
  Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?[a[1],a[0]]:a
 const sim=make(settings,{open:'spread',danny:'spread',arena:'arena'}[format]??'center',order([Five.build,b.build]))
 const side=sim.profile.side
 const bot=create(side,createAgent(Five,side))
 const actors=order([bot,createAgent(b,side)])
 const peers=transport&&actors.map((act,i)=>receiver(act,seed,i,transport))
 let state=sim.audit(),f=sim.observe(),ticks=0
 while(ticks<limit&&state.every(x=>x.health>0)){
   f=sim.step(actors.map((act,i)=>peers?peers[i].sample(f[i],ticks):act(f[i])))
   ticks++
   state=sim.audit()
 }
 const hp=order(state.map(x=>x.health))
 return {...q,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(x=>x>0),hp,...bot.report?.()}
}
