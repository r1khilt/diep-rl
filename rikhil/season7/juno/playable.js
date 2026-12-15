// One build for the whole duel. The response modules see the same stream
// as the frozen pilot and make their own recognition decisions.
import {playable as helios} from '../helios/playable.js'
import {accelerate} from '../zenith/quick.js'
import {equip as cinder} from '../cinder/index.js'
import {equip as rollout} from '../rollout/index.js'
import {equip as briar,actions} from '../briar/index.js'

const variants={
  Juno:['balance','CinderLearn'],
  JunoTrack:['track','CinderLearn'],
  JunoLate:['late','CinderLearn'],
  JunoSafe:['safe','CinderLearn'],
  JunoHidden:['balance','CinderHidden'],
  JunoFull:['balance','CinderFull'],
  JunoLinear:['balance','CinderLinear'],
  JunoTraps:['balance',null],
  JunoAim:[null,'CinderLearn']
}
export const names=Object.freeze(Object.keys(variants))
export function playable(name,read){
  if(!names.includes(name))throw Error('Invalid Juno variant')
  const [response,forecast]=variants[name]
  const pilot=accelerate(helios('HeliosPress',read))
  const controller=response==='track'?briar(pilot,{constant:actions.indexOf('Track')}):
    response?rollout(pilot,response):pilot
  return forecast?cinder(controller,forecast):controller
}
