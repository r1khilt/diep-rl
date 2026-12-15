import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {createPrismArc} from '../season7/prismarc/index.js'
import {residual} from '../season7/gyre/policy.js'
import {compose,origin,valid,mutate,families} from '../season7/gyre/genome.js'
import {audit,generation,play,checkConfig,advance,shortList} from '../season7/gyre/league.js'
import {bench,hold,config,stages} from '../season7/gyre/recipe.js'
import {rng} from '../sim/engine.js'
const pilot=bench.Windrose
const archive=(k,i)=>read('season7/gyre/'+k+'-'+i+'.json')

test('Gyre checks the disjoint schedules and keeps the training population separate',()=>{
  const seeds=[]
  for(const [k,s] of Object.entries(stages)){
    let total=0
    for(let i=0;i<s.count;i++){
      const c=config(k,i)
      total+=checkConfig(c)
      const end=c.seed+c.generations*(c.first+c.deep)
      assert.ok(seeds.every(([a,b])=>b<=c.seed||end<=a))
      seeds.push([c.seed,end])
      assert.ok(Object.keys(hold).every(x=>!(x in c.bench)))
      assert.equal(c.dynamic,!!(i%2))
    }
    if(k==='train')assert.equal(total,319680)
  }
  const c=config('train',0)
  for(const fields of [{seed:1767000000},{seed:101000000},{seed:1800000000},{kind:'anything'},
     {bench:{...bench,Clone:pilot}},{keep:99},{conditions:['jitter','jitter']}]){
    assert.throws(()=>checkConfig({...c,...fields}))
  }
  assert.throws(()=>config('train',18))
})

test('Gyre interventions are bounded, composable and leave the original pilot immutable',()=>{
  const start=digest(pilot),r=rng(1760008011),genes=[]
  for(const kind of families){
    const root=origin(pilot,kind)
    assert.ok(valid(root))
    let g=root
    for(let i=0;i<80;i++){
      g=mutate(g,root,r,true)
      assert.ok(valid(g))
    }
    assert.equal(valid({...g,net:[NaN]}),false)
    assert.equal(valid({...g,knobs:{...g.knobs,turn:.5}}),false)
    genes.push(g)
  }
  assert.deepEqual(compose(pilot,[]),pilot)
  assert.throws(()=>compose(pilot,[...genes,genes[0]]),/Duplicate/)
  const actor=compose(pilot,genes)
  assert.deepEqual(actor.build,pilot.build)
  assert.equal(digest(pilot),start)
  assert.deepEqual(actor.prismarc.rules,{regular:'Gyreregular',half:'Gyrehalf',gaps:'Gyregaps'})
  assert.equal(compose(pilot,[genes[2]]).prismarc.rules.half,'Keep')
  assert.equal(compose(pilot,[genes[1]]).prismarc.rules.gaps,'Keep')
  for(const g of genes){
    const s={d:500,x:-100,y:200,rx:300,ry:400,nx:.6,ny:.8,ux:3,uy:8,vx:-4,vy:1,t:132}
    const p=residual(g.net,s,3,1,.5,660)
    assert.ok(Math.abs(p.gap)<=115&&Math.abs(p.lateral)<=1.65&&Math.abs(p.trust)<=1.25)
    assert.ok(p.avoid>0&&p.avoid<=Math.exp(1.3))
    assert.deepEqual(residual(g.net.map(()=>0),s,3,1,.5,660),{gap:0,lateral:0,avoid:1,trust:0})
  }
})

test('The fan switch keys off visible cadence and fan geometry only',()=>{
  const body={sides:1,color:15,x:425,y:0,radius:34}
  const players=compose(pilot,families.map(k=>origin(pilot,k)))
  for(const [kind,pattern] of [['regular',[1]],['half',[2]],['gaps',[1,3]],['gaps',[4]]]){
    const seen=[]
    const bot=createPrismArc(players.prismarc,3000,()=>({dx:0}),()=>f=>{
      seen.push(f.tick)
      return {dx:1}
    })
    let i=0
    for(let t=0;t<=40;t+=pattern[i++%pattern.length]){
      const g=i%3,entities=[body]
      if(!g)entities.push({...body,x:360,radius:14})
      else for(const sign of [-1,1])entities.push({...body,x:425-55*Math.cos(g*Math.PI/12),
        y:sign*55*Math.sin(g*Math.PI/12),radius:10})
      const f={tick:t,alive:true,entities}
      const a=bot(f)
      assert.equal(a,bot(f))
      assert.equal(a.dx,+(t>=24))
    }
    assert.deepEqual(bot.sample(),{at:24,id:'Gyre'+kind})
    assert.equal(new Set(seen).size,seen.length)
    assert.equal(seen[0],0)
  }
})

test('Gyre reconstructs each population, including the mandatory control and recent opponents',()=>{
  for(const stage of ['smoke','pilot'])for(let i=0;i<6;i++){
    const c=config(stage,i),q=archive(stage,i)
    const best=audit(c,q)
    assert.ok(best.elite.every(g=>g.kind===c.kind&&valid(g)&&(!g.net||c.dynamic)))
    const first=generation(c,0)
    assert.equal(first.genes[0],null)
    const indices=shortList(c,first,q.history[0].first)
    assert.ok(indices.includes(0)&&indices.includes(1))
    const state=advance(c,first,q.history[0])
    const second=generation(c,1,state)
    if(stage==='pilot')assert.ok(second.deep.some(q=>q.ghost&&q.enemy==='Archive'))
    assert.equal(digest(second),q.history[1].signature)
  }
})

test('Resuming accepts a complete generation and rejects corrupted or stale histories',()=>{
  const c=config('smoke',1),q=archive('smoke',1)
  const spec=generation(c,0),h=q.history[0]
  const state=advance(c,spec,h)
  const rows=[...h.first,...h.deep].flat()
  const part={...q,history:[h],state,done:false,usage:{...q.usage,jobs:rows.length,
    ticks:rows.reduce((t,v)=>t+v[1],0)}}
  assert.deepEqual(audit(c,part,true),state)
  assert.throws(()=>audit(c,part))
  assert.throws(()=>audit({...c,limit:241},q))
  for(const change of [r=>r.history[0].deep.pop(),r=>r.usage.jobs++,r=>r.history[1].signature='a',
                        r=>r.history[1].deep[0][0][0]=2,r=>r.state.elite.pop()]){
    const bad=structuredClone(q)
    change(bad)
    assert.throws(()=>audit(c,bad))
  }
})

test('Gyre replays actual control and residual trajectories from saved schedules in both seats',()=>{
  for(const i of [1,3,5]){
    const c=config('smoke',i),q=archive('smoke',i)
    const {genes,first}=generation(c,0)
    const arm=genes.findIndex(g=>g?.net)
    for(const id of [0,arm])for(const seat of [0,1]){
      assert.deepEqual(play(c,{...first[0],seat},genes[id]),q.history[0].first[id][seat])
    }
  }
})

import {spec,ranking,finalists} from '../season7/gyre/selection.js'
import {paired} from '../season7/polar/paired.js'
import {match,plan} from '../season7/polar/bench.js'
test('The fixed and stripped controllers use the archived search champions and fresh comparison starts',()=>{
  const seen=new Set()
  for(const kind of families){
    const {Fixed0,Dynamic0,Stripped0}=finalists('pilot',kind)
    const {net,...fixed}=Dynamic0
    assert.equal(Fixed0.net,undefined)
    assert.equal(net.length,96)
    assert.deepEqual(fixed,Stripped0)
  }
  for(const k of ['pilot','gaptest']){
    const c=spec(k),q=read('season7/gyre/'+k+'.json')
    const tasks=plan(c)
    for(const r of tasks)if(!r.seat){
      assert.ok(!seen.has(r.seed))
      seen.add(r.seed)
      assert.ok(r.seed>=1767000000)
    }
    const id=k==='pilot'?'Fixed0':'Fixed'
    const v=paired(c,q,id,'Windrose',false).whole
    assert.equal(v.after.w,k==='pilot'?208:437)
    assert.ok(v.delta.lo<0&&v.delta.hi>0)
    assert.equal(ranking(c,q)[0].id,k==='pilot'?'Windrose':'Fixed')
    for(const seat of [0,1])
      assert.deepEqual(match(c,tasks[seat],id),q.records[id][seat])
  }
  assert.equal(seen.size,610)
})
