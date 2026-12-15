import {read} from '../../season6/common.js'
import {rivals,bramble} from '../orrery/recipe.js'
export const prior=read('models/orrery.json')
const {Tri,Mega}=bramble
export const actions={Tri,Mega,
  Near:{...Tri,gap:280,slide:2.6,lead:.77,open:2},
  Fast:{...Mega,slide:3.5,bias:-.7,gap:345,lead:.48,open:1.4},
  Coast:{...Tri,aim:false},
  Track:{...Tri,still:true,open:1},
  Press:{...Mega,gap:190,slide:.75,base:.2,avoid:7.7,lead:1,drift:.35},
  Cover:{...Tri,gap:515,base:.9,avoid:7,margin:28,lead:.78,opening:0}}
export const targets=['Trapper','Overtrapper','GunnerTrapper','AutoTrapper']
export const settings=['half','sampled','uneven','burst']
export const fixed=code=>({...prior,trellis:{fixed:code,actions:{[code]:actions[code]}}})
export const screen={seed:1660100000,n:3,limit:1150,bench:rivals(targets,1668500000,1,true),
  conditions:settings,players:{Keep:prior,...Object.fromEntries(Object.keys(actions).map(k=>[k,fixed(k)]))}}
export const Fast=fixed('Fast')
// Systematic variants chosen before independent validation. Keep the pilot
// on small-shot streams where a universal override lost the screen.
export const Selective={...prior,trellis:{actions:{Press:actions.Press,Fast:actions.Fast},
  map:{'auto-regular':'Press','auto-uneven':'Press','plain-regular':'Fast','plain-uneven':'Fast'}}}
export const verify={seed:1660200000,n:6,limit:1500,bench:rivals(targets,1668600000,4,true),
  conditions:[...settings,'jitter','loss','short','near'],players:{Keep:prior,Fast,Selective}}

// The split is frozen after verify. The pilot now retains both large
// signatures. The faster response also handles the Auto evidence.
export const trellis={actions:{Fast:actions.Fast},
  map:{'auto-regular':'Fast','auto-uneven':'Fast','plain-regular':'Fast','plain-uneven':'Fast'}}
export const Hybrid={...prior,trellis}
export const confirm={seed:1660400000,n:8,limit:1500,
  bench:rivals([...targets,'TriTrapper','MegaTrapper'],1668700000,5),
  conditions:[...verify.conditions,'far','center','clean','open','arena','physics'],
  players:{Keep:prior,Hybrid}}
