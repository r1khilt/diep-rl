import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {opponents} from '../league.js'
const local=id=>read('season7/'+id+'.json')
const Facets={...read('models/polar.json'),glint:{mode:'learned',net:local('glint/network'),steer:false},facets:{mode:'select'}}
const Orbitals=local('orbitals/local')
assert.deepEqual(Orbitals.intercept,Facets.meridian.intercept)
const swap=mode=>({...Facets,lodestar:{mode,model:Orbitals.orbitals.model}})
export const players={Facets,Lodestar:swap('conditional'),Marginal:swap('marginal')}
export function recipe(shard=0){
  assert.ok(Number.isSafeInteger(shard)&&shard>=0&&shard<=6)
  const bench={Orbitals,Intercept:local('intercept/local'),Current:local('current/local'),Flow:local('undertow/flow'),
    Flank:local('flank/local'),Overlord:opponents.Overlord}
  if(shard)Object.assign(bench,{Facets,Shadow:local('duelist/shadow'),Response:local('response/local'),
    Squall:read('models/squall.json'),Spread:opponents.Spread,Factory:opponents.Factory})
  return {players,bench,conditions:['center','physics','arena','open','half','jitter'],
    seed:1440000000+shard*100000,n:shard?16:2,limit:1500}
}
if(import.meta.main)for(let i=1;i<=6;i++)save('runs/s7/lodestar-'+i+'-in.json',recipe(i))
