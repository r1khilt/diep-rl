// Measure the cost and benefit of changing the build and using a
// stream-gated tactical residual. No change of stats during a duel.
import {read} from '../../season6/common.js'
import {Variable} from '../sirocco/extension.js'
import {Haven2} from '../sirocco/recipe.js'
import {Sundial,Volley} from './recipe.js'
import {make} from '../ballast/cross.js'
import {protect} from '../ballast/fender.js'
import {gear} from '../gyre/cross.js'
import {modes} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {School} from '../school/independent.js'
import {opening} from '../wild/field.js'

export const equip=(base,k)=>protect(make('trim',k,base),'rapid')
export const Rapid5=equip(Variable,5),Rapid7=equip(Variable,7)
export const Stout=equip(Sundial,5),Swift=equip(Sundial,7),Six=equip(Sundial,6)
const Seven=Variable,Five=gear(Variable,5)
const go=(seed,n,bench,players,conditions=Object.keys(modes))=>({seed,n,bench,players,conditions,limit:1500})
const main=['Twin','Triplet','MachineGun','PentaShot','FlankGuard','TripleTwin','TwinFlank']
const unusual=['Annihilator','Hybrid','Rocketeer','Predator','Hunter','Sprayer']
const variants={Haven2,Seven,Five,Rapid5,Rapid7}
const combined={Haven2,Variable,Sundial,Swift,Six,Stout}
const opponents={...rivals(main,2002900000,1),Hunter:entireField.Hunter,
  Predator:entireField.Predator,Rocketeer:entireField.Rocketeer,School,Haven2}
const another=Object.fromEntries(Object.entries(entireField).map(([k,w])=>
  [k,w.build.tank===42?Volley:w.build.tank===52?School:opening(w.build.tank,0)]))
export const panels={
  speed:go(2002100000,4,opponents,variants,['center','open','physics','half','burst','jitter']),
  powered:go(2002200000,7,rivals(main,2002910000,4),variants),
  fragile:go(2002300000,6,rivals(unusual,2002920000,4),combined),
  sixbuilds:go(2002400000,4,entireField,combined),
  shuffled:go(2002500000,4,another,combined),
  strength:go(2002600000,12,{...opponents,Factory:entireField.Factory,Heavy:gear(Variable,1),
    Plain5:gear(Variable,5),Outlier:read('season7/outlier/local.json')},combined)
}
if(import.meta.main)await experiment('sundial',panels)
