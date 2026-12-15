import {read} from '../../season6/common.js'
import {rivals,Summit} from '../ripple/variants.js'
const Helm=read('season7/ripple/helm.json')
export const roster={...rivals,Summit,Helm,Bolt:read('models/bolt.json'),Dance:read('models/dance.json')}
const wrap=swell=>({...Helm,swell})
const fast={gap:230,orbit:1.3,turn:33,margin:18}
export const variants={...roster,
 Swell:wrap({}),Guide:wrap({aim:1}),Sight:wrap({aim:1,move:false}),
 Chase:wrap({aim:1,gap:225,orbit:1.4,turn:35,margin:17}),
 Aim:wrap({aim:1,move:false,lead:.75}),Drift:wrap({aim:1,lead:.66,gap:385}),
 Fast:wrap(fast),Still:wrap({gap:400,orbit:1,turn:45,margin:32}),
 Ribbon:wrap({stable:{aim:1}}),
 Blind:wrap({stable:{aim:1},rate:0})
}
