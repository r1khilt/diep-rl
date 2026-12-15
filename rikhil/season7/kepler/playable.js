// Rebuild only the chosen inference path. Training and matchup manifests
// stay completely outside the CLI and arena dispatchers.
import {deploy} from '../lumen/playable.js'
import {make} from '../lumen/index.js'
import {equip as wing} from '../selene/index.js'
import {equip} from './index.js'
export const names=['Kepler','KeplerFlat','KeplerAttention','KeplerMemory','Conservative','Lunar','Mixed','Extended','Solis','Shield','Selene','Layer']
export function playable(name,read){
  if(!names.includes(name))throw Error('Unknown Kepler deployment')
  if(name==='Selene')return wing(read('models/vortex.json'))
  if(name==='Layer')return wing(deploy('Lumen',read))
  const pilot=deploy('Auriga',read)
  const rule={parity:'all',until:12}
  if(name==='Lunar')return make(pilot,{...rule,motion:pilot.pilot.monsoon})
  const mixed=['Mixed','Extended','Solis','Shield'].includes(name),mode=name.startsWith('Kepler')&&name.length>6?name.slice(6).toLowerCase():'both'
  const fit=read('season7/kepler/'+(mixed?'mixed':'fit')+'.json')
  const models=fit.entries?.[mode]?.map(p=>p.state)
  if(models?.length!==2)throw Error('Expected two trained Kepler replicas')
  if(name==='Solis'||name==='Shield'){
    const base=make(pilot,{motion:pilot.pilot.monsoon})
    const cfg={rule:{...rule,narrow:true,parity:'even',from:6}}
    if(name==='Shield')cfg.risk=.8
    return equip(base,{mode,models},cfg)
  }
  if(name==='Extended')return equip(pilot,{mode,models},{rule:{...rule,narrow:true}})
  return equip(pilot,{mode,models},mixed?{rule}:name==='Conservative'?{risk:.8}:{})
}
