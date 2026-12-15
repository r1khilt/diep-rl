// Runtime loader for the command-line player. No training trajectories,
// benchmark definitions or rival lists are dependencies of this path.
import {deploy} from '../lumen/playable.js'
import {equip} from './index.js'
import {options} from './decision.js'

const map={Lyra:'both',LyraFlat:'flat',LyraAttention:'attention',LyraMemory:'memory',
  LyraActor:'actor',LyraDistribution:'distribution',LyraCautious:'both'}
const fixed={LyraBlend:'Blend',LyraTree:'Tree',LyraNet:'Net',LyraShort:'Short'}
export const names=Object.freeze([...Object.keys(map),...Object.keys(fixed)])
export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Lyra policy')
  const pilot=deploy('Lumen',read)
  const motion={mode:'both',models:read('season7/kepler/mixed.json').entries.both.map(z=>z.state)}
  if(Object.hasOwn(fixed,id))return equip(pilot,motion,{fixed:options.indexOf(fixed[id])})
  const kind=map[id],nets=read('season7/lyra/wide-fit.json').fitted[kind].map(z=>z.state)
  const rule=id==='LyraCautious'?{kind,nets,margin:.018,risk:.35}:{kind,nets}
  return equip(pilot,motion,rule)
}
