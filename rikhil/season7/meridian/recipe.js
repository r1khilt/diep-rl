import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Beacon,Forecast,active,hard,stress} from '../beacon/recipe.js'
import {panel} from '../clash/recipe.js'
import {digest} from '../matched.js'
const child=id=>read('season7/'+id+'.json')
const {intercept,...still}=child('intercept/local')
const {adapt,...under}=child('adapt/flip')
const {breakwater,...snap}=Beacon
assert.deepEqual(under,active.Tidal)
assert.deepEqual(still,{...under,breakwater})
assert.deepEqual(breakwater,{protect:2.6,gap:370,future:0})
assert.deepEqual(adapt,{spin:1})
assert.equal(intercept.mode,'learned')
export const Signal={...Beacon,intercept}
export const Compass={...snap,meridian:{adapt}}
export const Meridian={...snap,meridian:{adapt,intercept}}
export const crossed={Beacon,Signal,Compass,Meridian}
export const contenders={...active,Signal,Compass,Meridian}
export const hardInput=id=>({players:{[id]:contenders[id]},bench:hard,modes:stress.modes,detail:true})
export const heads={Tidal:active.Tidal,Forecast,Flip:child('adapt/flip'),Intercept:child('intercept/local'),
  Current:hard.Current,Flow:hard.Flow,Cover:hard.Cover,Still:hard.Still}
export const mirror={bench:heads,modes:['standard','physics','open','arena'],seed:1201000000,n:80,limit:1500}
export const input=id=>({players:{[id]:crossed[id]},bench:heads,modes:mirror.modes,detail:true})
if(import.meta.main){
  for(const id of Object.keys(crossed)){
    save('runs/s7/meridian-'+id.toLowerCase()+'-in.json',input(id))
    console.log(id,digest(crossed[id]))
    if(id==='Beacon')continue
    save('runs/s7/beacon-'+id.toLowerCase()+'-in.json',hardInput(id))
    save('runs/s7/clash-'+id.toLowerCase()+'-in.json',panel({[id]:crossed[id]}))
  }
}
