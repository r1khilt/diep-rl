import {build} from '../../builds.js'
import {playable as azimuth} from '../azimuth/playable.js'
import {motion} from '../azimuth/motion.js'
import {tracker} from './tracker.js'
import {retime} from './timing.js'
import {applyOrbit,tactics} from './orbit.js'
import {evade} from './evade.js'

export const names=Object.freeze(['Equinox7','Equinox7Lean','Equinox7Aim'])
export function playable(id,read){
 if(!names.includes(id))throw Error('Unknown Equinox7 policy')
 const raw=azimuth('AzimuthRaw',read)
 const b=build(42,[1,7,7,7,7,2,2,0]),pilot={...raw,build:b,pilot:{...raw.pilot,build:b}}
 const pair=k=>({mode:'both',models:read('season7/kepler/'+k+'.json').entries.both.map(w=>w.state)})
 const model=id==='Equinox7Lean'?null:{odd:pair('fit'),even:pair('mixed'),choice:'wide'}
 return {build:b,pilot,equinox7:{id,model}}
}
export function createEquinox7({build:b,pilot,equinox7:p},side,create){
 const id=p?.id,m=p?.model
 if(!names.includes(id)||!Number.isFinite(side)||side<=0||!pilot?.arc||!pilot.pilot?.ballast||
    pilot.equinox7||pilot.azimuth||pilot.pilot.equinox7||
    ![b,pilot.build,pilot.pilot.build].every(x=>x?.tank===42&&Array.isArray(x.stats)&&
      x.stats.every(Number.isSafeInteger)&&x.stats.join()==='1,7,7,7,7,2,2,0')||
    (id==='Equinox7Lean'?m!==null:m?.choice!=='wide'||![m.odd,m.even].every(q=>
      q?.mode==='both'&&Array.isArray(q.models)&&q.models.length===2)))
   throw Error('Invalid Equinox7 deployment')
 const base=motion(create(pilot,side),side,{speed:7,gain:0,carry:2})
 if(id==='Equinox7Lean')return base
 const aim=retime(base,side,b,m)
 if(id==='Equinox7Aim')return aim
 const route=evade(aim,side,{large:'Block',gun:'Block',swarm:'Surge'})
 const steer=applyOrbit(route,side,tracker(true),tactics.Sweep)
 const act=f=>steer(f)
 act.usage=()=>route.usage()+steer.usage()
 return act
}
