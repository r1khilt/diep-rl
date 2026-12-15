import {playable as zenith} from '../zenith/playable.js'
import {accelerate} from '../zenith/quick.js'
import {settings,equip} from './index.js'

export const names=Object.freeze(Object.keys(settings))
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Cinder controller')
  return equip(accelerate(zenith('Zenith',read)),id)
}
