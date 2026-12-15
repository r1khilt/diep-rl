import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {hard} from '../beacon/recipe.js'
import {rival as factories} from '../bastion/roster.js'
import {variants} from '../squint/challenge.js'
import {plan} from './bench.js'
const s7=id=>read('season7/'+id+'.json')
const {roster}=s7('wild/first-wave')
export const Aurora=read('models/aurora.json')
const {bastion,...base}=s7('bastion/local')
assert.deepEqual(base,Aurora)
const {net}=s7('squint/scaled')
const lens={mode:'learned',net:s7('lens/network')}
const squint={mode:'learned',net}
export const Polar={...Aurora,squint,lens,bastion}
const {Direct,Maple,Snare,Orbit,Current}=hard
const {Quay,Scaled,Pincer}=factories
const {Rush,Retreat}=variants(read('models/northstar.json'))
export const Full={Intercept:s7('intercept/local'),Orbitals:s7('orbitals/local'),Current,Rush,Retreat,
  Quay,Scaled,Pincer,Direct,Wide:roster[43],Maple,Snare,Orbit,Skimmer:roster[54],Ranger:roster[22],
  Octo:roster[5],Assassin:roster[15],Predator:roster[28],AutoGunner:roster[39],AutoFive:roster[40]}
export const modes=['center','arena','open','physics','short','sampled','burst','uneven']
export const main={players:{Aurora,Polar},bench:Full,seed:1340000000,n:32,conditions:modes,limit:1500}
export const small={...main,seed:1340100000,n:1,limit:150}
export function parts(spec,each=2){
  assert.equal(spec.conditions.length%each,0)
  const out=[]
  let seed=spec.seed
  for(let i=0;i<spec.conditions.length;i+=each){
    const item={...spec,seed,conditions:spec.conditions.slice(i,i+each)}
    seed+=plan(item).length/2
    out.push(item)
  }
  assert.deepEqual(out.flatMap(plan),plan(spec))
  return out
}
export const subset=(keys,source=Full)=>Object.fromEntries(keys.map(k=>[k,source[k]]))
export const portable=subset(['Intercept','Rush','Retreat','Quay','Pincer','Direct','Wide','Maple',
  'Skimmer','Octo','Ranger','AutoFive'])
if(import.meta.main){
  save('models/polar.json',Polar)
  save('runs/s7/polar-smoke-in.json',small)
  for(const [i,part] of parts(main).entries()){
    save('runs/s7/polar-wave-'+i+'-in.json',part)
    console.log('wave',i,part.conditions,plan(part).length*2,digest(part))
  }
  console.log('model',digest(Polar),'design',digest(main))
}
