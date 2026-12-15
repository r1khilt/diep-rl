import assert from 'node:assert/strict'
import Tidal from '../../models/tidal.json' with {type:'json'}
import Quay from '../quay/balanced.json' with {type:'json'}
import Kestrel from '../../models/kestrel.json' with {type:'json'}
import Squall from '../../models/squall.json' with {type:'json'}
import Current from '../current/local.json' with {type:'json'}

export const roster={Tidal,Quay,Kestrel,Squall,Current}
const modes=['standard','arena','open','physics','lag','arrival']
export function fixture(seed=1041000000,n=10,limit=500){
  assert.ok(Number.isInteger(seed)&&seed>=1041000000&&seed+n<=1050000000)
  assert.ok(Number.isInteger(n)&&n>0&&Number.isInteger(limit)&&limit>0)
  const names=Object.keys(roster)
  return Array.from({length:n},(_,i)=>{
    const left=names[i%5],right=names[(i+1+Math.floor(i/5)%4)%5]
    return {policies:[roster[left],roster[right]],seed:seed+i,condition:modes[i%6],seat:i%2,limit}
  })
}
