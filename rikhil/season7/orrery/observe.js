// Replay both classifiers on the same unmodified opening. Neither controller
// can affect the actions, and the probe ends without scoring the games.
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes,plan} from '../polar/bench.js'
import {digest} from '../matched.js'
import {Equinox} from '../equinox/recipe.js'
import {controller} from '../sextant/index.js'
import {rivals,Reference} from './recipe.js'

export const audit={seed:1571000000,n:10,limit:320,players:{Equinox},
  conditions:Object.keys(modes),bench:{
    Equinox,Reference,Solstice:read('models/solstice.json'),Tidal:read('models/tidal.json'),
    Squall:read('models/squall.json'),...rivals(['Sprayer'],1577700000,4,true)
  }}
export const fresh={...audit,seed:1571010000,n:12,bench:{
  Equinox,Aurora:read('models/aurora.json'),Polar:read('models/polar.json'),
  Beacon:read('models/beacon.json'),Facets:read('models/facets.json'),
  ...rivals(['Sprayer'],1577800000,5)
},offset:true}
export function observe(spec=audit){
  const make=duelWorker(),rows=[],usage={jobs:0,ticks:0}
  for(const q of plan(spec)){
    const {seed,seat,enemy,condition:key}=q
    const {condition,transport}=modes[key],w=spec.bench[enemy]
    const order=a=>seat?a.reverse():a
    const p=options(seed,condition)
    if(transport){
      const {inputTicks,viewTicks,jitterTicks}=profile(transport)
      Object.assign(p,{inputTicks,viewTicks,jitterTicks})
    }
    const layout={open:'spread',danny:'spread',arena:'arena'}[condition]??'center'
    const sim=make(p,layout,order([Equinox.build,w.build]))
    let raw
    const base=createAgent(Equinox,p.side)
    const systems=[false,spec.offset?'offset':true].map(strict=>controller(p.side,()=>raw,()=>0,strict))
    const camera=f=>{
      raw=base(f)
      for(const observer of systems)assert.equal(observer(f),raw)
      return raw
    }
    const agents=order([camera,createAgent(w,p.side)])
    const peers=transport&&agents.map((a,i)=>receiver(a,seed,i,transport))
    let frames=sim.observe(),t=0
    while(t<spec.limit&&sim.audit().every(a=>a.health>0)&&!systems.every(b=>b.sample().family)){
      frames=sim.step(agents.map((a,i)=>peers?peers[i].sample(frames[i],t):a(frames[i])))
      t++
    }
    rows.push([t,...systems.map(b=>{const {family,t}=b.sample();return family?[family,t]:null})])
    usage.jobs++
    usage.ticks+=t
  }
  return {hash:digest(spec),usage,rows}
}
export function report(data,spec=audit){
  assert.equal(data.hash,digest(spec))
  const jobs=plan(spec),records={}
  assert.equal(data.rows.length,jobs.length)
  let ticks=0
  for(const [i,q] of jobs.entries()){
    const [t,a,b]=data.rows[i]
    ticks+=t
    assert.ok(Number.isSafeInteger(t)&&t>0&&t<=spec.limit)
    const name=q.tank===42?'SpreadShot':'Sprayer'
    assert.ok(q.tank===42||q.tank===29)
    const r=records[name]??={n:0,old:0,strict:0,unchanged:0,other:0}
    r.n++
    for(const p of [a,b])if(p){
      const [k,at]=p
      if(k!=='split')r.other++
      assert.ok(Number.isInteger(at)&&at>=16&&at<t)
    }
    if(a)r.old++
    if(b)r.strict++
    if(a&&b&&a[0]===b[0]&&a[1]===b[1])r.unchanged++
  }
  assert.deepEqual(data.usage,{jobs:jobs.length,ticks})
  return records
}
if(import.meta.main){
  const repeat=process.argv[2]==='fresh',spec=repeat?fresh:audit
  const data=observe(spec)
  save('runs/s7/orrery-'+(repeat?'offset':'observe')+'.json',data)
  console.log(data.usage,report(data,spec))
}
