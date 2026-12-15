// Separate the duration of the mirror controller from the duration of the duel.
// No configuration is read from the match or the identity of its other player.
import {playable as helios} from '../helios/playable.js'
import {accelerate} from '../zenith/quick.js'
import {equip} from '../quasar/index.js'
import {allocate} from './build.js'

const variants={
  Overtime:{},OvertimeControl:{stop:1500},OvertimeShort:{stop:900},
  OvertimeMiddle:{stop:2250},OvertimeEarly:{warm:64},OvertimeLater:{warm:500},
  OvertimeChase:{constant:8},OvertimeFollow:{constant:3},OvertimeGuard:{constant:1},
  OvertimeAngle:{constant:5},OvertimeReverse:{constant:4},OvertimeWithdraw:{constant:7}
}
const health={OvertimeTwo:[5,3,2],OvertimeFour:[4,2,4],OvertimeSix:[3,1,6]}
export const names=Object.freeze([...Object.keys(variants),...Object.keys(health)])
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Overtime variant')
  if(Object.hasOwn(health,id))return allocate(helios('HeliosPress',read),...health[id])
  return equip(accelerate(helios('HeliosPassive',read)),{constant:6,stop:3000,...variants[id]})
}
