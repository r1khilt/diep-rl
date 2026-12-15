// Each setting constructs a fixed policy before the duel. There are no
// roster lookups or opponent-specific build changes during a game.
import {playable as aster} from '../aster/playable.js'
import {playable as quasar} from '../quasar/playable.js'
import {equip as helios} from '../helios/index.js'
import {equip as briar,actions} from '../briar/index.js'

const variants={
  Zenith:{},
  ZenithFive:{five:true},
  ZenithPlain:{track:false},
  ZenithAim:{map:false},
  ZenithMonte:{mirror:'monte'},
  ZenithGuard:{mirror:'guard'},
  ZenithBlend:{aim:'Watch'},
  ZenithAlways:{gaps:false},
  ZenithAlwaysFive:{five:true,gaps:false},
  ZenithBare:{aim:'Keep',mirror:'none'},
  ZenithNoFan:{mirror:'none'},
  ZenithFiveStraight:{five:true,mirror:'bearing'}
}
export const names=Object.freeze(Object.keys(variants))
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Zenith controller')
  const {five=false,aim='WatchTree',track=true,map=true,gaps=true,mirror=five?'both':'press'}=variants[id]
  const base=aster((map?'AsterMap':'AsterAim')+(five?'Five':''),read)
  const net=mirror==='monte'?quasar('Quasar',read).quasar.nets:null
  const main=helios(base,{aim,mirror,net,gaps})
  return track?briar(main,{constant:actions.indexOf('Track')}):main
}
