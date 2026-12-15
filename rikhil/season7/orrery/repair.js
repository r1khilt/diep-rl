// A candidate tested against frozen controls. The regression arm reuses
// the original 48-class schedule. Further arms are entirely fresh games.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {plan,check,run} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
import {entireField,panels as previous} from '../sextant/panel.js'
import {conditions} from '../sextant/recipe.js'
import {digest} from '../matched.js'
import {Equinox} from '../equinox/recipe.js'
import {Reference,bramble,rivals,traps,alternateField} from './recipe.js'
import {conversion} from './report.js'

const {sextant}=Reference
export const Narrow={...Reference,sextant:{...sextant,requireNarrow:true},bramble}
export const Filtered={...Reference,sextant:{...sextant,requireNarrow:'offset'},bramble}
export const leeward=read('season7/leeward/pilot.json').model
export const Orrery={...Filtered,leeward}
const fit=read('season7/sextant/pilot.json')
export const baseline=previous(fit).full
assert.deepEqual(baseline.players.Recurrent,Reference)
const pair={Reference,Orrery}
const study=(seed,n,bench,players=pair,modes=conditions)=>({seed,n,limit:1500,bench,players,conditions:modes})
export const studies={
  regression:{...baseline,players:{Orrery:Narrow}},
  transfer:study(1571100000,5,{
    Equinox,Polar:read('models/polar.json'),Solstice:read('models/solstice.json'),
    Sextant:read('models/sextant.json'),Reference,Intercept:read('season7/intercept/local.json'),
    ...rivals(['Sprayer',...traps],1578201000,4)
  },{Equinox,Reference,Orrery:Filtered}),
  alternate:{seed:1571200000,n:6,bench:alternateField,conditions,limit:1500,players:pair},
  field:{seed:1571300000,n:8,bench:entireField,conditions,limit:1500,players:{Equinox,...pair}},
  stress:study(1571400000,6,rivals(['Sprayer',...traps,'Rocketeer','Hybrid'],1578350000,4),pair,
    ['near','arena','clean','loss','far','jitter']),
  changed:study(1571500000,8,rivals(['Rocketeer','Hybrid','MegaTrapper','TriTrapper','Sprayer'],
    1578400000,4),{Equinox,Reference,Orrery}),
  mirror:study(1571600000,14,{
    Equinox,Reference,Solstice:read('models/solstice.json'),Squall:read('models/squall.json'),
    Intercept:read('season7/intercept/local.json'),Facets:read('models/facets.json'),
    Northstar:read('models/northstar.json'),Beacon:read('models/beacon.json')
  },{Equinox,Reference,Orrery})
}
export function analyze(name,packet,prior){
  const spec=studies[name]
  const games=check(spec,packet)
  if(name==='regression'){
    assert.deepEqual(plan(spec),plan(baseline))
    const historical=check(baseline,prior)
    games.Reference=historical.Recurrent
    games.Equinox=historical.Equinox
  }
  const summary=(a,b)=>{
    const tally=rows=>{
      const {mean,w,l,d}=estimate(rows,null,true,spec.seed,1)
      return {mean,w,l,d}
    }
    return {new:tally(a),base:tally(b),delta:estimate(a,b,true,spec.seed),...conversion(a,b)}
  }
  const subset=take=>{
    const a=games.Orrery.filter(take)
    if(!a.length)return
    return Object.fromEntries(['Reference','Equinox'].filter(k=>games[k]).map(k=>[k,summary(a,games[k].filter(take))]))
  }
  const whole=subset(()=>true)
  const groups=k=>Object.fromEntries([...new Set(games.Orrery.map(g=>g[k]))].map(v=>[v,subset(g=>g[k]===v)]))
  return {hash:packet.hash,usage:packet.usage,weights:digest(spec.players.Orrery),whole,classes:groups('tank'),modes:groups('condition')}
}
const path=k=>'runs/s7/orrery-'+k
if(import.meta.main){
  const [name,cmd]=process.argv.slice(2)
  assert.ok(Object.hasOwn(studies,name))
  const spec=studies[name]
  if(cmd==='prepare'||cmd==='run'){
    console.log('Orrery',name,digest(spec),plan(spec).length*Object.keys(spec.players).length)
    save(path(name)+'-in.json',spec)
    if(cmd==='prepare')process.exit(0)
    await run(spec,path(name)+'.json')
  }
  const packet=read(path(name)+'.json')
  const q=analyze(name,packet,name==='regression'?read('season7/sextant/full.json'):undefined)
  save('season7/orrery/'+name+'.json',packet)
  save(path(name)+'-report.json',q)
  for(const [id,r] of Object.entries(q.whole))console.log(id,r)
  for(const [id,{Reference:r}] of Object.entries(q.classes))if(r.changed||r.tickChanges)
    console.log(id,r.new,r.base,r.delta,r.tickChanges)
}
