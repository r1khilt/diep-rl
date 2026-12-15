// Two cross-platform repeats, used only to assess numerical sensitivity.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {checked,design,digest} from '../matched.js'
import {transitions} from '../duelist/diagnose.js'
import {panel,seed,n,limit} from './recipe.js'
import {Beacon} from '../beacon/recipe.js'
import {Tidal} from './tidal.js'
import {Intercept} from '../north/recipe.js'
import {summarize} from '../league.js'

const file=tag=>read('runs/s7/clash-'+tag+'.json')
const methods={Beacon,Tidal,Intercept}
const schema=design({...panel(methods),seed,n,limit})
function batch(id,tag){
  const input=file(id.toLowerCase()+'-in')
  return checked(file(tag),input,{...panel({[id]:methods[id]}),seed,n,limit})[id]
}

export function compare(mac,linux){
  assert.equal(mac.length,linux.length)
  const changed=[]
  for(const [i,a] of mac.entries()){
    const b=linux[i]
    const keys=q=>[q.result,q.ticks,...q.hp]
    if(a.result!==b.result||a.ticks!==b.ticks||a.hp.some((v,k)=>Math.abs(v-b.hp[k])>1e-5)){
      changed.push({i,mac:keys(a),linux:keys(b)})
    }
  }
  const compact=rows=>({...summarize(rows),outcomes:rows.map(g=>g.result)})
  return {mac:compact(mac),linux:compact(linux),changed,
    outcomes:changed.filter(x=>x.mac[0]!==x.linux[0]).length,
    lengths:changed.filter(x=>x.mac[1]!==x.linux[1]).length,
    health:changed.filter(x=>x.mac.slice(2).some((v,i)=>Math.abs(v-x.linux[i+2])>1e-5)).length,
    delta:transitions(mac,linux,seed)}
}
export function collect(){
  const tidal=batch('Tidal','tidal'),beacon=batch('Beacon','beacon-mac'),actor=batch('Intercept','intercept')
  return {schema,hashes:Object.fromEntries(Object.entries(methods).map(([k,v])=>[k,digest(v)])),
    Tidal:compare(tidal,batch('Tidal','tidal-linux')),
    Beacon:compare(beacon,batch('Beacon','beacon')),
    mac:{vsBeacon:transitions(actor,beacon,seed),vsTidal:transitions(actor,tidal,seed)}}
}
if(import.meta.main){
  const q=collect()
  save('season7/clash/repeat.json',q)
  for(const item of [q.Tidal,q.Beacon])
    console.log(item.mac.points,item.linux.points,item.outcomes,item.lengths,item.health)
  console.log(q.mac.vsBeacon.points,q.mac.vsTidal.points)
}
