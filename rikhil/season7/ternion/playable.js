import {createTernion} from './index.js'
import {createLearned} from './decision.js'
import {deploy} from '../lumen/playable.js'

export function playable(id,read){
  if(!['Bearing','TernionLearned'].includes(id))throw Error('Unknown Ternion policy')
  const pilot=deploy('Lumen',read)
  return {build:pilot.build,pilot,ternion:id==='Bearing'?{fixed:8}:{model:read('season7/ternion/local.json')}}
}
function valid(q,depth=0){
  if(!q||typeof q!=='object'||depth>12)return false
  if(Object.hasOwn(q,'v'))return Object.keys(q).length===1&&q.v?.length===3&&Array.isArray(q.v)&&q.v.every(Number.isFinite)
  return Number.isInteger(q.k)&&q.k>=0&&q.k<17&&Number.isFinite(q.cut)&&valid(q.left,depth+1)&&valid(q.right,depth+1)
}
export function createTernionAgent({build,pilot,ternion},side,create){
  if(!Number.isFinite(side)||side<=0||build?.tank!==42||build.stats?.join()!=='0,7,7,7,5,4,3,0'||
    !pilot?.lumen||pilot.ternion||pilot.build?.tank!==42||pilot.build.stats?.join()!==build.stats.join()||
    !ternion||Object.keys(ternion).length!==1)
    throw Error('Invalid Ternion deployment')
  if(ternion.fixed===8)return createTernion(ternion,side,create(pilot,side))
  const m=ternion.model
  if(m?.span!==276||!Number.isFinite(m.margin)||m.options?.join()!=='0,8,7,12'||!Array.isArray(m.trees)||
    m.trees.length!==72||!m.trees.every(q=>valid(q)))throw Error('Invalid Ternion selector')
  return createLearned(m,side,create(pilot,side))
}
