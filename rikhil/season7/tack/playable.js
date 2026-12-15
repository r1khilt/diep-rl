import {createTack} from './index.js'
import directed from './directed.json' with {type:'json'}

// Supply an existing createAgent factory so importing this module never
// initializes an engine, a worker or a second copy of the policy registry.
export function createPlayable(rapid,side,createAgent){
 const {trim,...five}=rapid
 if(rapid.build.tank!==42||rapid.build.stats.join(',')!=='0,7,7,7,5,4,3,0'||trim?.gate!=='rapid')
   throw Error('Tack requires the Rapid5 pilot')
 return createTack(directed,side,createAgent(five,side),trim)
}
