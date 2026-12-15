// Separate stat allocation from policy in two Penta Shot opponents on
// which the native sibling simulator gave opposite responses to Rapid 5.
import assert from 'node:assert/strict'
import {cases} from './away.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {gear} from '../gyre/cross.js'
import {Rapid5,Rapid7} from './speed.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../gust/recipe.js'

const {PentaShotV0:a,PentaShotV1:b}=cases.crossed.bench
assert.deepEqual(a.build.stats,[6,6,7,7,6,1,0,0])
assert.deepEqual(b.build.stats,[5,7,7,7,6,1,0,0])
const bench={Pilot0Build0:a,Pilot0Build1:{...a,build:b.build},Pilot1Build0:{...b,build:a.build},Pilot1Build1:b}
const players={Haven2,Variable,Five:gear(Variable,5),Rapid5,Rapid7}
export const panels={
  exchange:{seed:2006100000,n:10,conditions:['clean','half','sampled','burst'],bench,players,limit:1500},
  fans:{seed:2006200000,n:8,conditions:['center','open','clean','half','sampled','near','burst','jitter'],
    bench:rivals(['PentaShot'],2006900000,12),players,limit:1500}
}
if(import.meta.main)await experiment('sundial',panels)
