import {read} from '../../season6/common.js'
import {variants as alternatives} from '../breakwater/variants.js'
import {variants,rivals} from './variants.js'
const load=name=>read('season7/'+name+'.json')
export const panel={...rivals,Safe:variants.Safe,Still:variants.Still,Shield:alternatives.Shield,Sweep:alternatives.Sweep,
 Local:load('breakwater/local'),Direct:load('flank/direct'),Stream:load('flank/wild'),
 Quay:load('quay/balanced'),Gale:load('wild/gale'),Maple:read('models/maple.json'),Orbit:read('models/orbit.json')}
