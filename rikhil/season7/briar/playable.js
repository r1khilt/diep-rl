// Deployment has no access to the lists of opponents or experiment layouts.
import {lagoon} from '../strand/playable.js'
import {actions,equip,stride} from './index.js'

const policies={Briar:['Rank','both','rank'],BriarMonte:['Monte','both','mc'],
  BriarRetrace:['Retrace','both','retrace'],BriarFlat:['Flat','mlp','mc'],
  BriarPlain:['PlainRank','mlp','rank'],BriarMemory:['MemoryRank','gru','rank'],
  BriarScale:['Rank','both','rank','briar'],BriarMemoryScale:['MemoryRank','gru','rank','briar']}
const fixed={BriarTrack:'Track',BriarRange:'Range'}
export const names=Object.freeze([...Object.keys(policies),...Object.keys(fixed)])

export function playable(id,read){
  if(!names.includes(id))throw Error('Unknown Briar variant')
  const pilot=lagoon(read('models/vortex.json'),read('season7/lagoon/local.json'),true)
  if(Object.hasOwn(fixed,id))return equip(pilot,{constant:actions.indexOf(fixed[id])})
  const [key,variant,method,stage='briarpilot']=policies[id]
  const fits=read('season7/briar/'+stage+'-fit.json').fits?.[key]
  if(!Array.isArray(fits)||fits.length!==(stage==='briar'?3:2)||fits.some((f,i)=>
    f.stage!==stage||f.method!==method||f.variant!==variant||f.seed!==2007790000+i||
    f.net?.stride!==stride||f.net.hidden!==32||f.net.attention!==(variant==='both')||
    f.net.recurrent!==(variant!=='mlp')||f.net.depth!==false||!f.net.weights||
    !Object.values(f.net.weights).every(a=>Array.isArray(a)&&a.every(Number.isFinite))))
    throw Error('Incompatible Briar export')
  return equip(pilot,{nets:fits.map(q=>q.net),margin:.045})
}
