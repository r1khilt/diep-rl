import {read} from '../../season6/common.js'
import {names} from './index.js'
const model=name=>read('models/'+name+'.json')
const Summit=model('summit')
const {duelist}=read('season7/duelist/local.json'),{ripple}=read('season7/ripple/helm.json')
export const teachers=[Summit,{...Summit,duelist},{...Summit,duelist:{...duelist,shadow:true}},
  {...Summit,ripple},{...Summit,duelist:{constant:5}}]
export const student=(network,collect=false)=>({...Summit,chorus:{network,duelist,ripple,...(collect?{collect}:{})}})
export const train={Kestrel:model('kestrel'),Cover:read('season7/phase/cover.json'),
  Sparrow:read('season7/recipes/elite.json').bench.Sparrow,Duelist:read('season7/duelist/local.json'),
  Helm:teachers[names.indexOf('Helm')],Echo:model('echo')}
export const held={Breach:model('breach'),Pulse:model('pulse'),Surge:read('season7/duelist/surge.json')}
export const modes=['standard','arena','open']
export function schedule(seed,n,evaluation=false,independent=false){
  const keys=Object.keys(train),all=[...keys,...Object.keys(held)],rows=[]
  if(!Number.isInteger(n)||!Number.isInteger(seed)||n<1||seed<930000000||seed+n*(independent?all.length:1)>940000000||
      independent&&!evaluation)
    throw Error('Invalid Chorus schedule')
  for(let i=0;i<n;i++){
    const condition=modes[(i+Math.floor(i/keys.length))%modes.length]
    for(const [j,enemy] of (evaluation?all:[keys[i%keys.length]]).entries())
      for(const seat of [0,1])rows.push({condition,enemy,seed:seed+(independent?i*all.length+j:i),seat})
  }
  return rows
}
