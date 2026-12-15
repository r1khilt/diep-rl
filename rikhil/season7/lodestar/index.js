import {createAdapt} from '../adapt/index.js'
import {createOrbitals} from '../orbitals/index.js'

// Dispatch between Drift and Meridian. The unwrapped pilot still contains
// Lookout and Lee. Adapt owns path planning so never stack Breakwater.
export function createLodestar({build,meridian,lodestar},side,pilot){
  if(!['conditional','marginal'].includes(lodestar.mode)||!lodestar.model||
    meridian?.intercept?.mode!=='learned'||meridian.adapt?.spin!==1||
    build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Invalid Lodestar policy')
  const {adapt,intercept}=meridian
  const steer=createAdapt({build,adapt},side,pilot)
  const orbitals={model:lodestar.model,blind:lodestar.mode==='marginal'}
  return createOrbitals({build,intercept,orbitals,breakwater:{protect:2.6,gap:370,future:0}},side,steer)
}
