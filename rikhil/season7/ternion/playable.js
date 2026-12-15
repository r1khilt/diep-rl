import {createTernion} from './index.js'
export function createTernionAgent({build,pilot,ternion},side,create){
  if(!Number.isFinite(side)||side<=0||build?.tank!==42||build.stats?.join()!=='0,7,7,7,5,4,3,0'||
    !pilot?.lumen||pilot.ternion||pilot.build?.tank!==42||pilot.build.stats?.join()!==build.stats.join()||
    !ternion||ternion.fixed!==8||Object.keys(ternion).length!==1)
    throw Error('Invalid fixed Ternion deployment')
  return createTernion(ternion,side,create(pilot,side))
}
