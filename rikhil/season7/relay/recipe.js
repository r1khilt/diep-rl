// Release each alternative once. A zero-offer game costs one simulation.
// Training uses only generated variants of the regular simulator roster.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {run,verify,schedule} from '../tandem/collect.js'
import {bundle} from '../tandem/pack.js'
import {panels as fan} from '../sundial/fan.js'
import {Rapid5,Rapid7} from '../sundial/speed.js'
import {rivals} from '../gust/recipe.js'
import {offers} from './index.js'

const main=['Twin','Triplet','PentaShot','MachineGun','TwinFlank','TripleTwin','FlankGuard','TripleShot']
const transferable=['Auto5','Auto3','QuadTank','Booster','Sprayer','Gunner','Streamliner','AutoGunner']
const select=(list,seed,n=1,keep=false)=>rivals(list,seed,n,keep)
const short=['center','half','burst','sampled']
const feeds=[...short,'open','physics','jitter','loss']
const changed=['arena','clean','near','far','short','uneven']
const set=(seed,n,limit,parts,level,bench,conditions=short)=>({seed,n,limit,parts,level,bench,conditions})
const practice=select(['Triplet','PentaShot','Twin','MachineGun'],2068000000,1,true)
const full=select(main,2068010000,4,true)
export const stages={
  smoke:set(2060010000,1,500,1,5,select(['Triplet','PentaShot'],2068020000),['center','sampled']),
  pilot:set(2060100000,4,1150,1,5,practice),
  dev:set(2060200000,4,1500,1,5,select(main,2068030000)),
  risk:set(2060300000,8,1500,1,5,fan.exchange.bench,['clean','half','sampled','burst']),
  train:set(2061000000,40,1500,20,5,full,feeds),
  fast:set(2062000000,40,1500,20,7,full,feeds),
  familiar:set(2063000000,8,1500,4,5,select(main,2068040000,3),feeds),
  transfer:set(2064000000,10,1500,5,5,select(transferable,2068050000,3),changed),
  shift:set(2065000000,10,1500,5,7,select(main,2068060000,4),changed)
}
export const tag=(stage,i)=>'breakwater-relay-'+stage+'-'+i
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  const {seed,bench,conditions,n,limit,parts,level}=stages[stage]
  assert.ok(Number.isSafeInteger(part)&&part>=0&&part<parts)
  const {trim,...pilot}=level===5?Rapid5:Rapid7
  return {family:'relay',stage,pilot,router:{trim},part,seed,bench,conditions,n,limit,parts}
}
if(import.meta.main){
  const [op,stage,first='0',count='1',id]=process.argv.slice(2)
  assert.ok(['show','run','check','pack'].includes(op))
  if(op==='pack')bundle(stage,+id,+first,+count,config,tag)
  else for(let i=+first;i<+first+(+count);i++){
    const c=config(stage,i),path='runs/s7/'+tag(stage,i)+'.json'
    console.log(tag(stage,i),schedule(c).length*(1+offers),'maximum',digest(c))
    if(op==='show')continue
    const p=op==='run'?await run(c,path):read(path)
    console.log(verify(c,p))
  }
}
