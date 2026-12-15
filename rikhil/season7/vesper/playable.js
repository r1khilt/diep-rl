import {playable as juno} from '../juno/playable.js'
import {equip} from './index.js'
import {validateForest} from './policy.js'

export const names=Object.freeze(['Vesper','VesperCamera','VesperRisk','VesperCautious'])
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Vesper policy')
  const pilot=juno('JunoLinear',read)
  if(id==='VesperCamera')return equip(pilot,{rule:'camera'})
  if(id==='VesperRisk')return equip(pilot,{rule:'risk'})
  const model=validateForest(read('season7/vesper/vesperpilot-policy.json'))
  if(model.trees.length!==48)throw Error('Expected a full Vesper ensemble')
  return equip(pilot,id==='VesperCautious'?{model,risk:.45,penalty:1,budget:.03}:{model})
}
