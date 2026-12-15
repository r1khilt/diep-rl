import {build} from '../builds.js'
import {changeTracking} from '../plover/playable.js'

export function slower(vortex,speed,extras={}){
  if(!Number.isInteger(speed)||speed<0||speed>2||!vortex.arc||!vortex.pilot?.ballast||
     vortex.build?.tank!==42||vortex.build.stats.join()!=='0,7,7,7,5,4,3,0')
    throw Error('Expected Vortex on its own build and a Lagoon speed')
  const [body,hp]=[[7,5],[6,5],[6,4]][speed]
  const b=build(42,[0,7,7,7,speed,body,hp,0])
  const pilot={...vortex.pilot,build:b,ballast:{...vortex.pilot.ballast,...extras}}
  return {...vortex,build:b,pilot}
}
export function lagoon(vortex,local,tracking=false){
  if(local?.id!=='Two'||!local.selected)throw Error('Expected the frozen Lagoon selection')
  const actor={...slower(vortex,2),lagoonPolicy:local.selected}
  return tracking?changeTracking(actor,{cadence:false}):actor
}
