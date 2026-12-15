// All components use the same fixed speed-two build. Each controller
// continues to see the pilot's entire observation history.
import {playable as juno} from '../juno/playable.js'
import {playable as helios} from '../helios/playable.js'
import {playable as zenith} from '../zenith/playable.js'
import {playable as vesper} from '../vesper/playable.js'
import {playable as briar} from '../briar/playable.js'
import {equip} from '../eddyline/playable.js'

export const names=Object.freeze(['Eddyline','EddylinePress','EddylineJuno','Caldera',
  'CalderaRisk','CalderaRank','CalderaMemory','CalderaLearn','CalderaLinear'])
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Caldera strategy')
  if(id==='Eddyline')return equip(zenith('Zenith',read))
  if(id==='EddylinePress')return equip(helios('HeliosPress',read))
  if(id==='EddylineJuno')return equip(juno('Juno',read))
  if(id==='CalderaLinear')return equip(juno('JunoLinear',read))
  if(id==='CalderaRank'||id==='CalderaMemory'){
    const pilot=juno('JunoLinear',read)
    const {briar:cfg}=briar(id==='CalderaRank'?'BriarScale':'BriarMemoryScale',read)
    return equip({build:pilot.build,pilot,briar:cfg})
  }
  const rule={Caldera:'VesperCamera',CalderaRisk:'VesperRisk',CalderaLearn:'Vesper'}[id]
  return equip(vesper(rule,read))
}
