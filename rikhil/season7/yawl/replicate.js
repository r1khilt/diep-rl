// Freeze the learned Auto 5 correction before testing it on different
// controllers. No Streamliner movement change in this comparison.
import {read} from '../../season6/common.js'
import {rivals} from '../gust/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {entireField} from '../sextant/panel.js'

const {weights}=read('season7/yawl/local.json')
export const attach=pilot=>({...pilot,yawl:{weights,only:'Auto5'}})
export const Forecast=attach(Variable)
const players={Variable,Forecast}
const check=(seed,bench,n)=>({players,bench,n,seed,limit:1500,conditions:Object.keys(modes)})
const {Auto5,...rest}=entireField
export const panels={
  repeat:check(1991100000,rivals(['Auto5'],1991800000,10),7),
  field:check(1991200000,rest,2)
}
if(import.meta.main)await experiment('yawl',panels)
