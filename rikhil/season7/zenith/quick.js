import {shared} from '../kepler/index.js'
import {createHelios} from '../helios/index.js'
import {create as createBriar} from '../briar/index.js'

// A single camera stream feeds the three forecast consumers. The
// even-offset and irregular branches use the same frozen parameters.
export function quick(w,side,create){
  const provider=shared(side)
  function main(q,size){
    if(!q?.helios||size!==side)throw Error('Expected a Helios timing controller')
    return createHelios(q,size,create,provider)
  }
  const act=w.briar?createBriar(w,side,main):main(w,side)
  act.forecasts=provider.stats
  return act
}

export const accelerate=pilot=>({build:pilot.build,fastZenith:pilot})
export function createQuick({build,fastZenith:p},side,create){
  if(build?.tank!==42||p?.build?.tank!==42||!Array.isArray(build.stats)||
    build.stats.join()!==p.build.stats?.join()||p.fastZenith||
    !(p.briar?p.pilot?.helios:p.helios))throw Error('Invalid Zenith pilot')
  return quick(p,side,create)
}
