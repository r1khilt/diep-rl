import {bastion} from './pool.js'
import {guards} from './guards.js'

// Independent of the fitted branch. The clear rule never calls that tree.
export const clearModel={...bastion,bulwark:guards(null).Clear}
if(import.meta.main)console.log(JSON.stringify(clearModel))
