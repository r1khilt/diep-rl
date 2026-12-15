// Lock the same two improvements before any further mixed-foe outcomes.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {players} from '../lookout/panel.js'
import {rivals,panel} from '../clash/recipe.js'
import {Tidal} from '../clash/tidal.js'
import {Squall} from '../squall/recipe.js'
const load=id=>read('season7/'+id+'.json')
const {Snap}=players
assert.deepEqual(Snap,{...Squall,lookout:Snap.lookout})
function combine(id){
  const {breakwater,...base}=load('breakwater/'+id)
  assert.deepEqual(base,Tidal)
  return {...Snap,breakwater}
}
export const Beacon=combine('safe-still'),Forecast=combine('safe')
export const active={Tidal,Squall,Beacon,Forecast}
const {Helm,Cover,Duelist,Breach,Maple,Formation,Gale,Snare,Orbit}=rivals
export const hard={Tidal,Helm,Cover,Duelist,Breach,Flow:load('undertow/flow'),Current:load('current/local'),
  Safe:load('breakwater/safe'),Still:load('breakwater/safe-still'),Quay:load('quay/balanced'),
  Direct:load('flank/direct'),Stream:load('flank/wild'),Maple,Formation,Gale,Snare,Orbit}
export const modes=['standard','open','arena','physics','lag','arrival']
export const stress={bench:hard,modes,n:40,seed:1200000000,limit:1500}
export const plan=id=>({players:{[id]:active[id]},bench:hard,modes,detail:true})
if(import.meta.main){
  for(const [id,actor] of Object.entries(active)){
    save('runs/s7/beacon-'+id.toLowerCase()+'-in.json',plan(id))
    if(id==='Beacon'||id==='Forecast'){
      save('models/'+id.toLowerCase()+'.json',actor)
      save('runs/s7/clash-'+id.toLowerCase()+'-in.json',panel({[id]:actor}))
    }
  }
}
