import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {rival} from '../bastion/roster.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
const roster={Factory:read('season7/wild/first-wave.json').roster[52]}
export const pilot=read('models/sextantgru.json')
const wild=i=>mutate(roster.Factory,familyOf(52),rng(1619800000+i),.92)
export const training={Factory:roster.Factory,Quay:rival.Quay,Formation:rival.Formation,
  Scaled:rival.Scaled,South:wild(0),North:wild(1)}
export const unseen={Pincer:rival.Pincer,Shield:rival.Shield,Citadel:rival.Citadel,
  East:wild(4),West:wild(5),Central:wild(6)}
export const conditions=['center','open','physics','sampled','half','burst','uneven','jitter',
  'clean','near','far','loss']
export const plans={
  smoke:{seed:1610100000,updates:3,starts:3,limit:380},
  pilot:{seed:1610200000,updates:128,starts:6,limit:990},
  scale:{seed:1611000000,updates:544,starts:12,limit:1350},
  repeat:{seed:1612000000,updates:544,starts:12,limit:1350,init:1619000001}
}
export function config(stage){
  assert.ok(Object.hasOwn(plans,stage))
  return {stage,bench:training,pilot,conditions,init:1619000000,hidden:32,group:4,stride:40,
    prior:.86,entropy:.021,rate:.0026,epochs:3,max_kl:.035,damage:.22,...plans[stage]}
}
export function schedule(spec,update){
  const {bench,seed,starts,updates,group,conditions}=spec
  const names=Object.keys(bench),n=names.length
  assert.ok([update,seed,starts,updates,group].every(Number.isSafeInteger))
  assert.ok(seed>=1610000000&&seed+starts*updates<=1615000000)
  assert.ok(update>=0&&update<updates&&starts>=1&&starts<=48&&group>=2&&group<=8)
  assert.ok(new Set(Object.values(bench).map(digest)).size===n)
  const tasks=[]
  // A full rotation covers every opponent and delivery pairing. Shuffling
  // inside a group never changes the environment or the other player's RNG.
  for(let j=0;j<starts;j++){
    const i=update*starts+j,enemy=names[i%n]
    const mode=conditions[(Math.floor(i/n)+5*(i%n))%conditions.length]
    for(let seat=0;seat<2;seat++)for(let k=0;k<group;k++){
      const key=(((seed+i)*2+seat)*group+k)
      tasks.push({seed:seed+i,seat,enemy,mode,k,draw:(Math.imul(key,0x9e3779b1)^0x9155312b)>>>0})
    }
  }
  return tasks
}
if(import.meta.main){
  for(const stage of process.argv.slice(2)){
    const q=config(stage)
    save('runs/s7/tiller-'+stage+'-in.json',q)
    console.log(stage,digest(q),q.updates*schedule(q,0).length)
  }
}
