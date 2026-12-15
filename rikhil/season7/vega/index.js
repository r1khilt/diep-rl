import {build as validate} from '../builds.js'
import {service} from '../kepler/index.js'
import {retime} from '../lumen/index.js'

// One build for the whole game. The two clocks infer the current offset
// from visible launches. An offset can activate at most one correction.
export const tune=(pilot,odd,even,choice='both')=>({
  build:pilot.build,pilot,vega:{odd,even,choice}
})
export function createVega({build,pilot,vega},side,create,self,forecasts=service){
  if(!vega||Object.keys(vega).sort().join()!=='choice,even,odd'||!pilot||pilot.vega||pilot.kepler||pilot.lumen||
     build?.tank!==42||pilot.build?.tank!==42||build.stats?.join()!==pilot.build.stats?.join()||
     !Number.isFinite(side)||side<=0)throw Error('Invalid Vega configuration')
  const {stats}=validate(42,build.stats)
  const {odd,even,choice}=vega
  if(stats.slice(1,4).join()!=='7,7,7'||!['both','linear','full','reserve','wide','constant'].includes(choice))
    throw Error('Unexpected Vega variant')
  const linear=choice==='linear'
  function motion(model,risk){
    if(linear){
      if(model!==null)throw Error('Linear Vega should have no network')
      return
    }
    if(!model||Object.keys(model).sort().join()!=='mode,models'||model.mode!=='both'||model.models?.length!==2)
      throw Error('Vega expects two recurrent forecasts per phase')
    return forecasts({...model,risk},side)
  }
  const narrow=choice==='full'||choice==='wide'
  const level=choice==='constant'?5:stats[4]
  const base=create(pilot,side)
  // Both stages see the same delivered frame. A shared self forecaster
  // caches its result by source tick, before either correction is applied.
  const first=retime(base,side,{narrow},motion(odd,choice==='reserve'?.8:0),level,self)
  const second=retime(first,side,{parity:'even',from:choice==='full'?2:6,until:12,narrow:true},motion(even,.8),level,self)
  const last=second.report
  second.report=()=>({odd:first.report(),even:last()})
  return second
}
