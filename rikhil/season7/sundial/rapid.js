// Pure Rapid 5 and Rapid 7 comparisons, apart from the Sundial experts.
// Same equipped build for the new hybrid and its control at each speed.
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {gear} from '../gyre/cross.js'
import {Rapid5,Rapid7} from './speed.js'
import {modes} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {entireField} from '../sextant/panel.js'
import {opening} from '../wild/field.js'
import {School} from '../school/independent.js'
import {rivals} from '../gust/recipe.js'

const absolute={Haven2,Rapid5,Rapid7}
const sameBuild={Variable,Five:gear(Variable,5),Rapid5,Rapid7}
const alternate=Object.fromEntries(Object.entries(entireField).map(([k,p])=>
  [k,p.build.tank===42?Haven2:p.build.tank===52?School:opening(p.build.tank,1)]))
const make=(seed,n,bench,players=absolute,conditions=Object.keys(modes))=>({seed,n,bench,players,conditions,limit:1500})
const heavy=['GunnerTrapper','PentaShot','Triplet','Auto5','Predator','Rocketeer','Annihilator','Hybrid','Overlord',
  'AutoGunner','Twin','Sprayer','Battleship','Skimmer','Streamliner','Hunter']
export const panels={
  regular:make(2005100000,8,entireField,absolute,['center','open','arena','physics','clean']),
  uneven:make(2005200000,8,entireField,absolute,['short','jitter','burst','uneven','loss']),
  two:make(2005300000,8,entireField,absolute,['half','sampled','near','far']),
  changed:make(2005400000,7,alternate),
  intense:make(2005500000,5,rivals(heavy,2005900000,3),sameBuild),
  head:make(2005600000,18,{Haven2,Rapid5,Rapid7,Variable,School,Fast:gear(Variable,6,1)})
}
if(import.meta.main)await experiment('sundial',panels)
