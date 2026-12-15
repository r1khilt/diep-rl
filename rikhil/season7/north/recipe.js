import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Signal,Meridian} from '../meridian/recipe.js'
import {Beacon,hard,modes} from '../beacon/recipe.js'
import {panel} from '../clash/recipe.js'
import {digest} from '../matched.js'
const child=id=>read('season7/'+id+'.json')
const {drift,...base}=child('drift/coastline')
assert.deepEqual(base,Beacon)
assert.deepEqual(Object.keys(drift).sort(),['fan','stream'])
export const Northstar={...Signal,drift}
export const Aurora={...Meridian,drift}
export const newcomers={Northstar,Aurora}
export const Intercept=child('intercept/local')
const {Helm,Quay,Maple,Current,Tidal,Direct,Stream,Orbit}=hard
export const rivals={Tidal,Helm,Current,Intercept,Direct,Stream,Quay,Maple,Orbit,
  Breakwater:child('breakwater/local'),Contain:child('flank/local'),Gale:hard.Gale}
export const conditions=['standard','arena','open','physics','lag','arrival']
export const checks={Tidal,Beacon,Intercept,Signal,Northstar,Aurora}
export const spec={seed:1260500000,n:36,limit:1500,bench:rivals,modes:conditions}
export const trial=players=>({players,bench:rivals,modes:conditions,detail:true})
export function prepare(){
  for(const [id,actor] of Object.entries(newcomers)){
    save('models/'+id.toLowerCase()+'.json',actor)
    save('runs/s7/clash-'+id.toLowerCase()+'-in.json',panel({[id]:actor}))
    save('runs/s7/beacon-'+id.toLowerCase()+'-in.json',{players:{[id]:actor},bench:hard,modes,detail:true})
    console.log(id,digest(actor))
  }
  for(const [id,actor] of Object.entries(checks))save('runs/s7/north-'+id.toLowerCase()+'-in.json',trial({[id]:actor}))
}
if(import.meta.main)prepare()
