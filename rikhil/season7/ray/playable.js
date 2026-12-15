import local from './local.json' with {type:'json'}
import {createRay} from './index.js'
export function createRayAgent(pilot,side,create){
 if(pilot?.build?.tank!==42||pilot.build.stats?.join()!=='0,7,7,7,2,6,4,0'||
    !Number.isFinite(side)||side<=0)throw Error('Expected the speed-two Strand build')
 const base=create(pilot,side)
 return side<local.minSide?base:createRay(local.steer,side,base)
}
