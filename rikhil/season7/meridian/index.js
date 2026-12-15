// The adaptive pilot already supplies the Breakwater path planner. Running
// a second copy below it would change both the actions and inference cost.
import {createAdapt} from '../adapt/index.js'
import {createIntercept} from '../intercept/index.js'

export function createMeridian({build,meridian},side,pilot){
  const {intercept,adapt}=meridian
  const steer=createAdapt({build,adapt},side,pilot)
  if(!intercept)return steer
  if(intercept.mode!=='learned')throw Error('Expected frozen Intercept model')
  return createIntercept({build,breakwater:{protect:2.6,gap:370,future:0},intercept},side,steer)
}
