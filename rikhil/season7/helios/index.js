// A single fixed build. Each specialist acts only on evidence from the
// same stream of camera frames. Nothing in this file reads a match plan.
import {createAster} from '../aster/index.js'
import {padding} from '../aster/trajectory.js'
import {createAim,menu} from '../lyra/aim.js'
import {createTernion} from '../ternion/index.js'
import {createSelene} from '../selene/index.js'
import {createPressure,parse} from '../pulsar/index.js'
import {createQuasar,interval} from '../quasar/index.js'
import {caution} from './caution.js'

export const equip=(pilot,{aim='Blend',mirror='guard',gaps=true,rim=true,net=null}={})=>
  ({build:pilot.build,pilot,helios:{aim,mirror,gaps,rim,net}})

export function createHelios({build,pilot,helios:h},side,create,forecasts){
  const level=build?.stats?.[4]
  if(!h||Object.keys(h).sort().join()!=='aim,gaps,mirror,net,rim'||
     build?.tank!==42||!pilot?.aster||pilot.helios||pilot.build?.tank!==42||
     build.stats?.join()!==pilot.build.stats?.join()||
     !['Keep','Blend','Net','Tree','Watch','WatchTree'].includes(h.aim)||
     ![h.gaps,h.rim].every(k=>typeof k==='boolean')||
     ![2,5].includes(level)||!(level===5?['none','selene','bearing','both']:['none','guard','press','monte']).includes(h.mirror))
    throw Error('Invalid Helios configuration')
  if(h.mirror==='monte'){
    if(!Array.isArray(h.net)||h.net.length!==2||h.net.some(w=>w.stride!==interval||!w.attention||!w.recurrent||w.depth))
      throw Error('Invalid Helios tactical ensemble')
  }else if(h.net!==null)throw Error('Unexpected Helios ensemble')

  const prior=createAster(pilot,side,create,forecasts)
  const forecast=pilot.pilot.vega.even
  // Blend is eligible only on streams with a gap unless the full-rate
  // ablation is selected. Its own detector rejects mirror and Factory cues.
  const cautious=h.aim.startsWith('Watch')
  const rule=h.aim==='Watch'?'Blend':h.aim==='WatchTree'?'Tree':h.aim
  const aim=createAim(prior,side,menu[rule],forecast,null,{
    level,pad:h.rim?padding:0,gaps:h.gaps,caution:cautious?caution():null,forecasts
  })
  let out=aim,odd,irregular,close
  if(level===5){
    if(['both','selene'].includes(h.mirror)){
      // One interval other than two permanently rules out this specialist.
      // Skip its tracking work from that frame on.
      odd=createSelene({},side,aim)
      let t,possible=true
      out=f=>{
        if(!f?.alive)return aim(f)
        if(t!==undefined&&f.tick!==t&&f.tick-t!==2)possible=false
        t=f.tick
        return possible?odd(f):aim(f)
      }
    }
    if(['both','bearing'].includes(h.mirror))
      out=irregular=createTernion({fixed:8},side,out)
  }else if(h.mirror==='guard'){
    out=close=createPressure(aim,side,parse({}))
  }else if(h.mirror==='press'||h.mirror==='monte'){
    const cfg=h.mirror==='press'?{constant:6}:{nets:h.net,stride:interval,margin:.045}
    out=close=createQuasar(cfg,side,aim,build.stats)
  }
  const act=f=>out(f)
  act.trace=()=>({
    base:prior.report(),corrections:aim===prior?0:aim.usage(),
    odd:odd?.stats.changed??0,irregular:irregular?.usage()??0,
    pressure:close?.usage?.()??close?.sample?.().changes??0
  })
  return act
}
