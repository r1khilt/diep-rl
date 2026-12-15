import {createPetrel} from '../petrel/index.js'
import {createPlayable as kittiwake} from '../kittiwake/playable.js'
import frozen from '../petrel/model.json' with {type:'json'}

export function delayedPilot(pilot,petrel){
  if(!['Petrel','Frozen','Tern','Early','Later'].includes(petrel))throw Error('Unknown delayed controller')
  return {build:pilot.build,pilot,petrel}
}

// Keep the complete pilot in a single checkpoint. Timing and tactics must
// be inferred by the inner controllers, never supplied by the match runner.
export function createDelayed({pilot,build,petrel,monsoon},side,create){
  if(!pilot?.arc||pilot.petrel||build?.tank!==42||pilot.build?.tank!==42||
      build.stats.join()!=='0,7,7,7,5,4,3,0'||build.stats.join()!==pilot.build.stats.join()||
      !Number.isFinite(side)||side<=0)throw Error('Expected a Vortex pilot on its original build')
  if(monsoon!==undefined&&(!monsoon||typeof monsoon!=='object'||petrel!=='Early'))throw Error('Expected Early for Monsoon')
  if(petrel==='Frozen')return kittiwake(side,create(pilot,side))
  if(petrel==='Petrel')return createPetrel(pilot,side,create,frozen)
  const from={Early:3,Tern:7,Later:9}
  if(!Object.hasOwn(from,petrel))throw Error('Unknown delayed controller')
  return createPetrel(pilot,side,create,{...frozen,allowLateFrom:from[petrel],monsoon})
}
