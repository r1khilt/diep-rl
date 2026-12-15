// The primary schedule selects exactly one lane per opponent. Both lanes run
// on identical starts, so the opposite lane can test transfer separately.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {family,hash} from '../population/population.js'
import {register,once,validate} from '../population/freeze.js'
import {profiles} from '../lee/panel.js'
import {build} from '../builds.js'

const choices=[
  ['Breakwater','season7/breakwater/safe-still','normal','open','fixed',
    'Predicts movement in open space. Its specialist planner switches off with irregular delivery.'],
  ['Current','season7/current/local','normal','standard','combined',
    'A recurrent network corrects Tidal’s movement and aim in close mirror matchups.'],
  ['Flow','season7/undertow/flow','normal','arena','combined',
    'Changes direction and spacing as nearby pressure builds on offset starts.'],
  ['Veer','season7/gauntlet/counters/veer','normal','open','fixed',
    'A new Factory variant selected for its approach timing and flanking behavior.'],
  ['Stream','season7/flank/wild','pressure','arena','combined',
    'A Streamliner with a wide view and frequent reversals tests tracking through missing frames.'],
  ['Gale','season7/wild/gale','pressure','danny','fixed',
    'Tests long-range prediction with a delayed camera and obstacles.'],
  ['Orbit','models/orbit','pressure','standard','fixed',
    'Tests how early the player reacts to sudden threats with delayed controls.'],
  ['Snow','models/snow','pressure','danny','combined',
    'A learned Overlord tests tracking of several moving threats through burst loss.']
]
export const path='season7/gauntlet/'
export const lanes=['normal','pressure']
export function field(){
  const players=Object.fromEntries(['Tidal','Squall','Pulse'].map(p=>[p,read('models/'+p.toLowerCase()+'.json')]))
  const original=register(read('season7/population/cycle1.json')).current
  const rivals={},challenges=choices.map(([name,file,specialty,map,delay,reason])=>{
    const actor=rivals[name]=read(file+'.json')
    return {name,tank:family(actor),file,specialty,map,delay,reason}
  })
  const policies=[...Object.values(players),...Object.values(original),...Object.values(rivals)]
  for(const p of policies)build(p.build.tank,p.build.stats)
  assert.equal(new Set(policies.map(hash)).size,policies.length)
  const fingerprints=bank=>Object.entries(bank).map(([name,p])=>[name,hash(p)])
  const manifest={version:1,seed:1903000000,n:24,limit:1500,
    transport:{clean:profiles.clean,fixed:profiles.fixed,combined:profiles.combined},
    players:fingerprints(players),original:fingerprints(original),rivals:fingerprints(rivals),challenges}
  return {players,original,rivals,manifest:{...manifest,lock:hash(manifest)}}
}
export function locked(source=read(path+'lock.json')){
  const bank=field()
  assert.deepEqual(validate(source),bank.manifest,'Gauntlet settings or policy changed')
  return bank
}
export function schedule(bank,original=false){
  const {manifest:{seed,n,limit,challenges},rivals}=bank
  const ids=Object.keys(bank.original)
  assert.equal(n%ids.length,0)
  return challenges.flatMap(({name,map,delay},i)=>lanes.flatMap(lane=>
    Array.from({length:n*2},(_,j)=>{
      const k=j>>1, enemy=original?ids[(k+i)%ids.length]:name
      return {seed:seed+i*1000+k,seat:j%2,enemy,map,mode:lane==='normal'?'clean':delay,
        limit,rival:original?bank.original[enemy]:rivals[enemy]}
    })))
}
if(import.meta.main){
  const {manifest}=field()
  once(path+'lock.json',manifest)
  console.log('Registered',manifest.lock)
}
