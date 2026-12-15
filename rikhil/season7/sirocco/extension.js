import {read} from '../../season6/common.js'
import {modes} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Haven2} from './recipe.js'
export const Haven3={...Haven2,sextile:read('season7/sextile/local.json')}
export const Variable={...Haven2,sextile:{...Haven3.sextile,variable:true}}
const players={Haven2,Haven3}
const match=(seed,n,bench,conditions=Object.keys(modes))=>({seed,n,bench,conditions,limit:1500,players})
const {Rocketeer,...others}=entireField
export const panels={
  selective:{...match(1791700000,9,rivals(['Rocketeer'],1798750000,7,false,entireField)),
    players:{...players,Variable}},
  exhaust:match(1791500000,10,rivals(['Rocketeer'],1798700000,6,true,entireField)),
  offclass:match(1791600000,2,others,['center','open','half','jitter','burst'])
}
if(import.meta.main)await experiment('sirocco',panels)
