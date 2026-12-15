import {lagoon} from '../strand/playable.js'
import {stride} from '../briar/index.js'
import {equip} from './index.js'

const models={RolloutFlat:['Flat','mlp','paired'],RolloutState:['State','gru','paired'],
  RolloutJoint:['Joint','both','paired'],RolloutLayers:['Layers','depth','paired'],
  RolloutGreedy:['Greedy','both','policy'],RolloutFinish:['Finish','both','shaped'],
  RolloutEye:['Eye','attention','paired']}
export const names=Object.keys(models)
export function playable(id,read){
  if(!Object.hasOwn(models,id))throw Error('Unknown rollout pilot')
  const [key,variant,method]=models[id]
  const {fits}=read('season7/rollout/rollpilot-fit.json')
  const rows=fits?.[key]
  if(!Array.isArray(rows)||rows.length!==2||rows.some((q,i)=>
    q.seed!==2007775000+i||q.variant!==variant||q.method!==method||q.stage!=='rollpilot'||
    q.net?.hidden!==32||q.net.stride!==stride||q.net.depth!==(variant==='depth')||
    q.net.attention!==['attention','both','depth'].includes(variant)||
    q.net.recurrent!==['gru','both','depth'].includes(variant)||
    !q.net.weights||Object.values(q.net.weights).some(w=>!Array.isArray(w)||!w.every(Number.isFinite))))
    throw Error('Invalid rollout checkpoint')
  const pilot=lagoon(read('models/vortex.json'),read('season7/lagoon/local.json'),true)
  return equip(pilot,'repeat',{nets:rows.map(q=>q.net),stride,margin:method==='policy'?.04:.06})
}
