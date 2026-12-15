import {control,names} from './tactics.js'

export function createTowline({pilot,build,towline},side,create){
  if(pilot?.towline||build?.tank!==42||pilot?.build?.tank!==42||
    build.stats.join()!==pilot.build.stats.join())throw Error('Invalid Towline pilot')
  const {span,fixed}=towline
  if(!Array.isArray(fixed)||fixed.length!==2||!fixed.every(n=>Number.isInteger(n)&&names[n]))
    throw Error('Expected two Towline choices')
  return control(create(pilot,side),side,build.stats[4],(_,stage)=>fixed[stage],span)
}
