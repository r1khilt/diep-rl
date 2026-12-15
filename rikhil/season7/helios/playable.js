import {playable as aster} from '../aster/playable.js'
import {playable as quasar} from '../quasar/playable.js'
import {equip} from './index.js'

const settings={
  Helios:['AsterAim',{}],
  HeliosMonte:['AsterAim',{mirror:'monte'}],
  HeliosPress:['AsterAim',{mirror:'press'}],
  HeliosMap:['AsterMap',{}],
  HeliosFive:['AsterAimFive',{mirror:'both'}],
  HeliosMapFive:['AsterMapFive',{mirror:'both'}],
  HeliosAlways:['AsterAim',{gaps:false}],
  HeliosAlwaysFive:['AsterAimFive',{mirror:'both',gaps:false}],
  HeliosTree:['AsterAim',{aim:'Tree'}],
  HeliosWatch:['AsterAim',{aim:'Watch'}],
  HeliosWatchFive:['AsterAimFive',{mirror:'both',aim:'Watch'}],
  HeliosWatchTree:['AsterAim',{aim:'WatchTree'}],
  HeliosFlat:['AsterAim',{rim:false}],
  HeliosPassive:['AsterAim',{mirror:'none'}],
  HeliosSilent:['AsterAim',{aim:'Keep'}],
  HeliosPassiveFive:['AsterAimFive',{mirror:'none'}],
  HeliosSilentFive:['AsterAimFive',{mirror:'both',aim:'Keep'}]
}
export const names=Object.freeze(Object.keys(settings))
export function playable(id,read){
  if(!Object.hasOwn(settings,id))throw Error('Unknown Helios deployment')
  const [base,config]=settings[id]
  const net=config.mirror==='monte'?quasar('Quasar',read).quasar.nets:null
  return equip(aster(base,read),{...config,net})
}
