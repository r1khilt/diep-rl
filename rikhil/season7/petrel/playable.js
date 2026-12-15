import model from './model.json' with {type:'json'}
import {createPetrel} from './index.js'
export function createPlayable(vortex,side,createAgent){
 return createPetrel(vortex,side,createAgent,model)
}
