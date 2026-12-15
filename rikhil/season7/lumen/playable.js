// The runtime only needs these frozen checkpoints. No evaluation, league
// or simulator input enters the policy builder.
import {prepare,auriga} from '../auriga/playable.js'
import {compose} from '../auriga/index.js'
import {install} from '../swash/playable.js'
import {make} from './index.js'
import {monsoon} from '../monsoon/playable.js'

export const names=['Auriga','Simple','Lumen','Motion','Wide','Swash','Undertow2','Spindrift']
export function deploy(name,read){
  if(!names.includes(name))throw Error('Unknown Lumen deployment')
  const v=read('models/vortex.json')
  if(name==='Simple')return compose(prepare(v),'linear')
  if(name==='Wide')return make(prepare(v))
  if(name==='Undertow2')return {build:v.build,pilot:v,undertow2:{aim:true}}
  if(name==='Spindrift')return compose(v,'none')
  const motion=name==='Swash'?null:read('season7/monsoon/fit.json')
  if(name==='Motion'){
    const q=monsoon(v,motion)
    return make(q,{motion:q.monsoon})
  }
  const fit=read('season7/swash/fit.json')
  const selector={risk:.12,margin:.03,nets:fit.variants.both.nets.map(({weights})=>({weights}))}
  if(name==='Swash')return install(v,selector)
  const actor=auriga(v,selector,motion)
  return name==='Lumen'?make(actor,{motion:actor.pilot.monsoon}):actor
}
