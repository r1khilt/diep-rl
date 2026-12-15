import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Windrose,panels} from '../windrose/recipe.js'
import {sweep} from '../ballast/recipe.js'
import {modes} from '../polar/bench.js'
import {run,verify,schedule} from './collect.js'
import {names} from './index.js'
import {bundle} from './pack.js'
const get=k=>read('season7/'+k+'.json')
const {prismarc,...Plain}=Windrose
export const router={warm:72,experts:{
  Plain,Orbit:prismarc.experts.Orbit,Current:get('current/local'),Flip:get('adapt/flip'),
  Duelist:get('duelist/local'),Flow:get('undertow/flow'),Still:get('breakwater/safe-still')
}}
const {Orrery,Equinox,Solstice,Sextant,Facets,Squall,Orbitals,Aurora,Intercept}=panels.mirror.bench
const {Plain0,Plain3,Plain6}=sweep
export const training={Windrose,Orrery,Orbitals,Solstice,Equinox,Plain0,Plain3,Plain6}
export const test={Facets,Intercept,Squall,Aurora,Sextant}
export const stages={
  smoke:{seed:1920010000,bench:{Windrose,Plain3},conditions:['center','burst'],n:1,limit:240,parts:1},
  pilot:{seed:1920100000,bench:{Windrose,Orrery,Orbitals,Plain3},
    conditions:['center','physics','open','half','near','burst','jitter','loss'],n:4,limit:1000,parts:1},
  dev:{seed:1920200000,bench:{Windrose,Orrery,Orbitals,Plain3},
    conditions:['center','physics','open','half','near','burst','jitter','loss'],n:4,limit:1000,parts:1},
  transfer:{seed:1920300000,bench:test,
    conditions:['arena','short','half','clean','near','burst','jitter','loss'],n:5,limit:1200,parts:1},
  train:{seed:1921000000,bench:training,conditions:Object.keys(modes),n:64,limit:1350,parts:16},
  scale:{seed:1923000000,bench:training,conditions:Object.keys(modes),n:144,limit:1500,parts:48}
}
export function config(stage,i=0){
  assert.ok(Object.hasOwn(stages,stage))
  const c={family:'tandem',stage,pilot:Windrose,router,part:i,...stages[stage]}
  assert.ok(Number.isInteger(i)&&i>=0&&i<c.parts)
  return c
}
export const tag=(stage,i)=>'breakwater-tandem-'+stage+'-'+i
export function pack(stage,id,first,n){
  assert.ok(['smoke','pilot','train','scale'].includes(stage))
  return bundle(stage,id,first,n,config,tag)
}
if(import.meta.main){
  const [op,stage,first='0',count='1',id]=process.argv.slice(2)
  assert.ok(['show','run','check','pack'].includes(op))
  if(op==='pack')pack(stage,+id,+first,+count)
  else for(let i=+first;i<+first+(+count);i++){
    const c=config(stage,i),path='runs/s7/'+tag(stage,i)+'.json'
    const total=schedule(c).length*names.length
    console.log(tag(stage,i),total,digest(c))
    if(op==='show')continue
    const p=op==='run'?await run(c,path):read(path)
    console.log(verify(c,p))
  }
}
