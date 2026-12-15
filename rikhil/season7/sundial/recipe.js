// Assemble only the qualified movement correction and narrow sensors.
// Neither starting seat, rival name, camera mode nor future timing is passed
// to the actor. The equipped build remains identical across this comparison.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Gyre,gear,gearset} from '../gyre/cross.js'
import {rivals} from '../gust/recipe.js'
import {School} from '../school/independent.js'
import {entireField} from '../sextant/panel.js'
import {opening} from '../wild/field.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'

const guard={...read('season7/auk/local.json'),volley:true}
export const Volley={...Variable,auk:guard}
export const Sundial={...Gyre,auk:guard}
export const players={Haven2,Variable,Volley,Gyre,Sundial}
for(const w of Object.values(players))assert.deepEqual(w.build,Haven2.build)
const {Hunter,Predator,Rocketeer,Sprayer}=entireField
const targets=['Hunter','Predator','Rocketeer']
const design=(seed,n,bench,players,conditions=Object.keys(modes),limit=1500)=>
  ({seed,n,bench,players,conditions,limit})
const opening2=Object.fromEntries(Object.entries(entireField).map(([k,w])=>
  [k,w.build.tank===42?Haven2:w.build.tank===52?School:opening(w.build.tank,2)]))
const three={Haven2,Variable,Sundial}
const direct={Haven2,Variable,Volley}
const pilots={Hunter,Predator,Rocketeer,Sprayer,School,Haven2,Slow:gear(Variable,3),
  Moving:gear(Haven2,6,1)}
const quick=['center','open','physics','near','burst','loss']
export const panels={
  short:design(2001100000,3,pilots,players,quick),
  sensors:design(2001200000,8,rivals([...targets,'Sprayer'],2001800000,6),direct),
  classic:design(2001300000,8,entireField,three),
  other:design(2001400000,8,opening2,three),
  mirror:design(2001500000,16,gearset,{Haven2,Gyre,Sundial}),
  rematch:design(2001600000,16,{Haven2,Variable,Volley,Gyre,Sundial},{Haven2,Sundial}),
  isolation:design(2001700000,3,Object.fromEntries(Object.entries(entireField)
    .filter(([k])=>![...targets,'SpreadShot'].includes(k))),{Haven2,Sundial})
}
if(import.meta.main)await experiment('sundial',panels)
