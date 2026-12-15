// Freeze the regular-frame winner before combining the other frame
// families. The original five confirmation pilots remain separate.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {compose} from './genome.js'
import {choice,finalists} from './selection.js'
import {bench as training,conditions,hold} from './recipe.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {allocation,player,sweep} from '../ballast/recipe.js'
import {entireField} from '../sextant/panel.js'
import {School} from '../school/independent.js'

export const selected=choice('train','regular',read('season7/gyre/trainregular.json'))
assert.equal(selected.id,'Dynamic2')
const {Fixed2,Dynamic2,Stripped2}=finalists('train','regular')
export const Gyre=compose(Variable,[Dynamic2])
export const Static=compose(Variable,[Fixed2])
export const Stripped=compose(Variable,[Stripped2])
export const gear=(w,s,m=0,r=0)=>player(allocation(s,m,r),{},w)
const {Plain0,Plain2,Plain4,Plain6}=sweep
export const gearset={Haven2,Plain0,Plain2,Plain4,Plain6,Mobile:gear(Haven2,5,1)}
const actors=new Set([...Object.values(training),...Object.values(hold)].map(digest))
for(const w of Object.values(gearset))assert.ok(!actors.has(digest(w)))
const broader={...gearset,Move2:gear(Variable,4,2),Vital:gear(Haven2,3,0,2),
  Steady:gear(Variable,5),Dash:gear(Variable,6,1),Self:Gyre,Static}
const regular=conditions.regular
const all=Object.keys(modes)
const panelspec=(seed,n,bench,players,conditions=regular)=>({seed,n,limit:1500,players,bench,conditions})
export const panels={
  regulargear:panelspec(1767600000,8,gearset,{Variable,Gyre,Static,Stripped}),
  gearpool:panelspec(1767700000,20,broader,{Variable,Gyre,Base5:gear(Variable,5),Gyre5:gear(Gyre,5)}),
  offclass:panelspec(1767800000,4,{...entireField,Factory:School,SpreadShot:Haven2},{Variable,Gyre},all),
  interval:panelspec(1767900000,12,gearset,{Variable,Gyre},[...conditions.gaps,...conditions.half])
}
if(import.meta.main)await experiment('gyre',panels)
