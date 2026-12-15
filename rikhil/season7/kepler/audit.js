// Report uncertainty across opponents, alongside the within-cell intervals
// from recipe.js. Every opponent retains all settings, starts and both seats.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {cluster} from '../lumen/audit.js'
import {panels} from './recipe.js'
import {panels as phases} from './phase.js'

export function audit(k){
  assert.ok(Object.hasOwn(panels,k)!==Object.hasOwn(phases,k))
  const spec=panels[k]??phases[k],q=read('season7/kepler/'+k+'.json')
  const games=check(spec,q),out={}
  for(const [name,rows] of Object.entries(games)){
    if(name==='Lumen')continue
    const r=cluster(rows,games.Lumen,spec.seed)
    const ds=Object.values(r.opponents).map(g=>Math.sign(g.delta))
    const counts=[1,0,-1].map(v=>ds.filter(x=>x===v).length)
    out[name]={...r,counts}
  }
  return out
}
if(import.meta.main){
  const pct=x=>(100*x).toFixed(2)
  for(const k of process.argv.slice(2))for(const [name,v] of Object.entries(audit(k))){
    const {after:a,base:b,delta}=v.whole
    console.log(k,name,a.n,...[a.score,b.score,delta,v.interval.lo,v.interval.hi].map(pct),
      v.counts.join('/'),'seats',...Object.values(v.seats).map(g=>pct(g.delta)))
  }
}
