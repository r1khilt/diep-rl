import {accelerate} from '../zenith/quick.js'
import {playable as helios} from '../helios/playable.js'
import {equip,checkNetwork} from './index.js'

export const methods={Flat:['mlp','categorical'],Eye:['attention','categorical'],Memory:['gru','categorical'],
  Joint:['both','categorical'],Layers:['depth','categorical'],Contrast:['both','contrast'],Mean:['both','mean']}
export const names=Object.keys(methods).map(k=>'Eclipse'+k)
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Eclipse deployment')
  const key=id.slice(7),[variant,method]=methods[key]
  const {fits}=read('season7/eclipse/eclipsepilot-fit.json')
  const rows=fits?.[key]
  if(!Array.isArray(rows)||rows.length!==2)throw Error('Invalid Eclipse checkpoint')
  const pairs=rows.map((q,i)=>{
    if(q.seed!==2009845000+i||q.variant!==variant||q.method!==method||q.stage!=='eclipsepilot'||
      q.epochs!==20||!Array.isArray(q.heads)||q.heads.length!==(method==='mean'?1:2))throw Error('Invalid Eclipse fit')
    return q.heads.map(({net})=>{
      if(net.depth!==(variant==='depth')||net.attention!==['attention','both','depth'].includes(variant)||
        net.recurrent!==['gru','both','depth'].includes(variant))throw Error('Invalid Eclipse architecture')
      return checkNetwork(net)
    })
  })
  const pilot=accelerate(helios('HeliosPress',read))
  return equip(pilot,method==='mean'?{nets:pairs.flat(),margin:.04}:{pairs,margin:.04})
}
