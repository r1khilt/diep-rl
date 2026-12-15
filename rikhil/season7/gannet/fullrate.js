// Vary the full-rate response and hold the successful two-tick policy fixed.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {Variable} from '../sirocco/extension.js'
import {attach} from '../foil/recipe.js'
import {load} from '../foil/fit.js'
import {Dual5} from '../gyre/paired.js'
import {conditions} from '../gyre/recipe.js'
import {equip} from '../refraction/recipe.js'
import {Vortex} from './recipe.js'
import {panels as fusion} from './fusion.js'

const fitted=load()
export function transfer(w){
  const {pilot}=Vortex
  assert.deepEqual(w.build,pilot.build)
  assert.deepEqual(w.ballast.pilot.prismarc.experts.Gyrehalf,pilot.ballast.pilot.prismarc.experts.Gyrehalf)
  return {...Vortex,pilot:{...pilot,ballast:w.ballast}}
}
export function inner(w){
  return {...Dual5,ballast:{...Dual5.ballast,pilot:w}}
}
const prior=Variable.prismarc,a=Dual5.ballast.pilot
const {Gyrehalf}=a.prismarc.experts
const Orbit=transfer(inner({...a,prismarc:{...prior,rules:{...prior.rules,half:'Gyrehalf'},
  experts:{...prior.experts,Gyrehalf}}}))
const Linear=transfer(inner(attach(fitted.Linear,a)))
const Forest=transfer(inner(attach(fitted.Forest,a)))
const Rival=transfer(equip(Dual5,false,true))
const choices={Vortex,Orbit,Linear,Forest,Rival}
const bench=fusion.direct.bench
const trial=(seed,n,conditions,players=choices)=>({seed,n,limit:1500,conditions,players,bench})
export const panels={
  regular:trial(1769600000,3,conditions.regular),
  protected:trial(1769610000,2,[...conditions.half,...conditions.gaps],{Vortex,Orbit,Forest}),
  steady:trial(1769620000,24,conditions.regular)
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    const c=panels[k],g=check(c,read('season7/gannet/'+k+'.json'))
    for(const [id,r] of Object.entries(g)){
      const {after:a,delta:d,grid}=table(r,g.Vortex,c.seed,false)
      console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),JSON.stringify(grid))
    }
  }else await experiment('gannet',panels)
}
