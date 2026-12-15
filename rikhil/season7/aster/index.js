import {z} from '../builds.js'
import {createVega} from '../vega/index.js'
import {trajectory} from './trajectory.js'

export const equip=(pilot,mode='learned')=>({build:pilot.build,pilot,aster:{mode}})
export function createAster({build,pilot,aster},side,create,forecasts){
  if(!pilot?.vega||pilot.aster||pilot.build?.tank!==42||build?.tank!==42||
    build.stats?.join()!==pilot.build.stats?.join()||!aster||Object.keys(aster).join()!=='mode'||
    typeof aster.mode!=='string'||!Number.isFinite(side)||side<=0)
    throw Error('Expected one frozen Vega policy')
  const model=trajectory(side*z/2,aster.mode)
  const act=createVega(pilot,side,create,model,forecasts)
  act.metrics=model.metrics
  return act
}
