// Compare forecast policies on the same unseen starts and both seats.
// Targets share a fixed build, movement policy and simulation budget.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {recipe} from '../intercept/config.js'
import {packet} from '../intercept/evaluate.js'
const local=k=>read('season7/'+k+'.json')
export const Intercept=local('intercept/local'),Orbitals=local('orbitals/local')
export const NoAction={...Orbitals,orbitals:{...Orbitals.orbitals,blind:true}}
const {orbitals,...pilot}=Orbitals
assert.deepEqual(pilot,Intercept)
const {held,modes}=recipe('full')
export const bench={Intercept,Orbitals,NoAction,Response:local('response/local'),...held}
export const spec={seed:1350000000,n:24,limit:1500,bench,modes}
export function study(fit){
  packet(recipe('full'),fit,1188500000,1)
  assert.equal(fit.usage.games??fit.usage.jobs,3072)
  return {players:{Intercept,Medium:fit.model,Orbitals,NoAction},bench,modes,detail:true}
}
if(import.meta.main){
  const input=study(read('runs/s7/intercept-medium-fit.json'))
  save('runs/s7/focus-medium-in.json',input)
}
