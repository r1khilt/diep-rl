import factories from './factories.json' with {type:'json'}
import Citadel from '../citadel/local.json' with {type:'json'}
import Adaptive from '../citadel/adaptive.json' with {type:'json'}
import Dance from '../../models/dance.json' with {type:'json'}
import {make} from '../league.js'
export const field={...factories,Citadel,Adaptive,Factory:make(52)}
export const crush=(options={})=>({...Dance,crush:options})
export {Dance}
