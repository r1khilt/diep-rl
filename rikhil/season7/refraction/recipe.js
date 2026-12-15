import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Gyre,gear} from '../gyre/cross.js'
import {Rapid5,Stout} from '../sundial/speed.js'
import {conditions} from '../gyre/recipe.js'
import {calibrate} from './index.js'

// The outer Ballast build is the one actually equipped. The specialist
// runs inside Variable or Gyre. Its own legacy metadata stays frozen.
export function equip(w,own=true,other=true,carry=.9){
  const {ballast,build}=w
  assert.equal(build.tank,42)
  const pilot=ballast?.pilot??w,arc=pilot.prismarc,id=arc.rules.regular
  const active=arc.experts[id],refraction={level:build.stats[4],own,other,carry}
  calibrate(refraction)
  assert.equal(active.breakwater.future,0)
  assert.ok(active.orbitals&&active.intercept&&!active.breakwater.refraction)
  const expert={...active,breakwater:{...active.breakwater,refraction}}
  const copy={...pilot,prismarc:{...arc,experts:{...arc.experts,[id]:expert}}}
  return ballast?{...w,ballast:{...ballast,pilot:copy}}:copy
}
const arms=w=>({Pilot:w,Own:equip(w,true,false),Rival:equip(w,false,true),
  Both:equip(w),NoCarry:equip(w,true,true,0)})
const bench={Haven2,Rapid5,Plain:gear(Variable,0),Slow:gear(Gyre,3)}
const changed={Variable,Gyre,Stout,Two:gear(Haven2,2),Four:gear(Variable,4,1),
  Fast:gear(Haven2,6,1),Vital:gear(Variable,3,0,2),Light:gear(Variable,5,2)}
const make=(seed,w,n=2,rivals=bench,modes=['center','open','arena'])=>
  ({seed,n,limit:1500,players:arms(w),bench:rivals,conditions:modes})
export const panels={
  first:make(2090100000,Rapid5),
  second:make(2090200000,Stout),
  rapid:make(2090300000,Rapid5,12,changed,conditions.regular),
  stout:make(2090400000,Stout,12,changed,conditions.regular),
  gated:{...make(2090500000,Rapid5,4,bench,[...conditions.half,...conditions.gaps]),
    players:{Pilot:Rapid5,Both:equip(Rapid5)}}
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    const c=panels[k],q=read('season7/refraction/'+k+'.json'),r=check(c,q)
    console.log(k,q.usage)
    for(const [id,v] of Object.entries(r)){
      const {after:a,delta:d,changed,tickChanges}=table(v,r.Pilot,c.seed,false)
      console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changed,tickChanges)
    }
  }else await experiment('refraction',panels)
}
