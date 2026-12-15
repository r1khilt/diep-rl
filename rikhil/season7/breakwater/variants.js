import {read} from '../../season6/common.js'
export const Tidal=read('models/tidal.json'),Cover=read('season7/phase/cover.json')
export const rivals={Tidal,Cover,Duelist:read('season7/duelist/local.json'),
 Kestrel:read('models/kestrel.json'),Flow:read('season7/undertow/flow.json'),Echo:read('models/echo.json')}
const wrap=breakwater=>({...Tidal,breakwater})
export const variants={...rivals,Breakwater:wrap({}),Aim:wrap({move:0}),Move:wrap({aim:0}),
 Rush:wrap({gap:235,attack:1.8,margin:14}),Static:wrap({future:0}),Safe:wrap({protect:2.6,gap:370}),
 Sweep:wrap({slide:2.4,turn:33}),Gate:wrap({move:0,protect:2.5}),Lead:wrap({move:0,drift:1.15,avoid:4}),
 Arc:wrap({move:0,drift:.25,avoid:0,protect:0})}
for(const name of ['Safe','Sweep','Gate'])variants[name+'Still']=wrap({...variants[name].breakwater,future:0})
Object.assign(variants,{
 Shield:wrap({protect:3.3,gap:370,couple:.7,intercept:1}),
 Slip:wrap({slide:2.4,turn:33,couple:.8,intercept:.95,protect:2.6}),
 Probe:wrap({move:0,protect:3.3,intercept:1,momentum:2.7}),
 Chase:wrap({gap:330,attack:1.6,protect:1.7,intercept:.75,momentum:2.4}),
 Twist:wrap({slide:2.4,turn:33,momentum:2.4}),
 Flare:wrap({gap:375,slide:1.7,turn:35,momentum:-1.5,protect:2.5,couple:.65,intercept:.9})
})
