// The runtime does not load the simulation, study roster or local results.
import {motion} from './motion.js'
import {build} from '../../builds.js'

const choices={
 Azimuth:[2,1,2,4,0],AzimuthFour:[1,0,4,4,0],
 AzimuthStill:[2,1,2,0,0],AzimuthLinear:[2,1,2,0,2],AzimuthRaw:[2,1,2,0,0]
}
const gear=id=>{
 if(!Object.hasOwn(choices,id))throw Error('Unknown Azimuth policy')
 const [body,hp,regen]=choices[id]
 return build(42,[0,7,7,7,7,body,hp,regen])
}
export function playable(id,read){
 const b=gear(id),v=read('models/vortex.json')
 if(!v?.arc||!v.pilot?.ballast||v.build?.tank!==42||v.build?.stats?.join()!=='0,7,7,7,5,4,3,0')
   throw Error('Expected Vortex')
 const pilot={...v,build:b,pilot:{...v.pilot,build:b,ballast:{...v.pilot.ballast,lead:0,close:0,range:265,turn:0}}}
 return id==='AzimuthRaw'?pilot:{build:b,pilot,azimuth:id}
}
export function createAzimuth({build:b,pilot,azimuth:id},side,create){
 const stats=gear(id).stats.join()
 if(id==='AzimuthRaw'||!Number.isFinite(side)||side<=0||!pilot?.arc||!pilot.pilot?.ballast||
    pilot.azimuth||pilot.pilot.azimuth||![b,pilot.build,pilot.pilot.build].every(x=>
      x?.tank===42&&Array.isArray(x.stats)&&x.stats.join()===stats&&x.stats.every(Number.isSafeInteger)))
   throw Error('Invalid Azimuth deployment')
 const [,,,gain,carry]=choices[id]
 return motion(create(pilot,side),side,{speed:7,gain,carry})
}
