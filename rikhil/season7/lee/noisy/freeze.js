import {Lee} from '../lock.js'
import {read} from '../../../season6/common.js'
const best=read('season7/lee/noisy/selection.json').results[0]
export const candidate=structuredClone(Lee)
candidate.lee.swarm.variable={...Lee.lee.swarm.variable,...best.params}
if(import.meta.main)console.log(JSON.stringify(candidate))
