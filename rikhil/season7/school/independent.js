// Unchanged pursuit checkpoint. Use new layouts for training rivals, a
// different set of Spread Shot pilots and the complete 48-class field.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {modes} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {entireField} from '../sextant/panel.js'
import {panels as wind} from '../windrose/recipe.js'
import {sweep} from '../ballast/recipe.js'
import {players} from '../tiller/transfer.js'
import {Haven2} from '../sirocco/recipe.js'

export const Kitehawk=read('season7/kitehawk/local.json')
export const Pursuit=read('season7/school/pursuit.json')
export const School=read('season7/school/local.json')
assert.deepEqual(Pursuit.build,Kitehawk.build)
assert.deepEqual(Pursuit.school.pilot,Kitehawk.kitehawk)
const {Windrose,Plain0,Plain3,Plain6}=sweep
const {PPO,Group,PPOFirst,GroupFirst}=players
const rematch={Windrose,Plain0,Plain3,Plain6}
const others={...wind.mirror.bench,PPO,Group,PPOFirst,GroupFirst,Haven2}
const design=(seed,n,bench)=>({seed,n,bench,players:{Kitehawk,Pursuit},conditions:Object.keys(modes),limit:1500})
export const panels={
  rematch:design(1918100000,40,rematch),
  players:design(1918200000,28,others),
  breadth:design(1918300000,12,entireField)
}
// Store a third independent trajectory on the two earlier arms' exact
// schedules. The three models were fixed before either batch came back.
export const additions={rematch:'trained',players:'held',breadth:'wide'}
for(const [base,extra] of Object.entries(additions))
  panels[extra]={...panels[base],players:{School}}
if(import.meta.main)await experiment('school',panels)
