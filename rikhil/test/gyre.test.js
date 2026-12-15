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

import {gaussian} from '../season7/gyre/gaussian.js'
test('Gyre preserves both Box-Muller rounding conventions without platform math',()=>{
  for(const [pilot,reference] of [
    [true,'7e22e313fa89dbb79546e5c77440e8406ba8b1f6856f25b4b6a9757fdaff6442'],
    [false,'eab80f6f360bc2398918b16792a50f12647b26dad985f5fc44e08ba24cf56689']
  ]){
    const r=rng(9997212)
    assert.equal(digest(Array.from({length:8192},()=>gaussian(r,pilot))),reference)
    for(const u of [0,2**-32,.5,1-2**-32])for(const v of [0,.125,.25,.5,.75,1-2**-32]){
      const values=[u,v]
      const actual=gaussian(()=>values.shift(),pilot)
      assert.ok(Math.abs(actual-Math.sqrt(-2*Math.log(1-u))*Math.cos(2*Math.PI*v))<2e-15)
      assert.equal(values.length,0)
    }
  }
  assert.throws(()=>gaussian(()=>1),RangeError)
})

test('All six regular restarts regenerate the exact Linux proposals and selected states',()=>{
  let jobs=0
  for(const i of [0,1,6,7,12,13]){
    const c=config('train',i),q=archive('train',i)
    const state=audit(c,q)
    assert.equal(c.kind,'regular')
    assert.equal(q.history.length,30)
    assert.equal(!!state.elite[0].net,c.dynamic)
    jobs+=q.usage.jobs
    const bad=structuredClone(q)
    bad.history[4].signature=bad.history[3].signature
    assert.throws(()=>audit(c,bad))
  }
  assert.equal(jobs,106560)
  const c=spec('trainregular')
  assert.equal(Object.keys(c.players).length,10)
  assert.equal(plan(c).length,1200)
  assert.equal(digest(c),'dc26fb73e5288193bb6dade3c876d48cc36d9d0b910b32f5dce86185d610c9f8')
})

import {selected,panels as varied} from '../season7/gyre/cross.js'
test('The pooled mirror transfer separates equal-build gains at speed five and speed seven',()=>{
  const spec=varied.gearpool,q=read('season7/gyre/gearpool.json')
  assert.equal(q.usage.jobs,9600)
  assert.equal(q.usage.ticks,13118462)
  for(const [k,b] of [['Gyre5','Base5'],['Gyre','Variable']]){
    assert.deepEqual(spec.players[k].build,spec.players[b].build)
    const {whole}=paired(spec,q,k,b,false)
    assert.equal(whole.starts,1200)
    assert.equal(whole.delta.lo>0,k==='Gyre5')
    assert.equal(whole.after.d,k==='Gyre5'?2039:1269)
    const tasks=plan(spec)
    const i=q.records[k].findIndex((r,i)=>r[0]!==q.records[b][i][0])
    assert.deepEqual(match(spec,tasks[i],k),q.records[k][i])
  }
})
test('The full-rate correction leaves every recorded irregular and two-tick mirror unchanged',()=>{
  const c=varied.interval,q=read('season7/gyre/interval.json')
  const {whole}=paired(c,q,'Gyre','Variable',false)
  assert.equal(whole.starts,648)
  assert.equal(q.usage.ticks,2664594)
  assert.deepEqual(q.records.Gyre,q.records.Variable)
})
test('All 18 Gyre histories replay and account for each generation exactly once',()=>{
  const ticks={regular:0,half:0,gaps:0},counts={regular:0,half:0,gaps:0}
  const ledger=read('dashboard/s7-progress.json').runs.filter(r=>r.id.startsWith('gyre-train-'))
  assert.equal(ledger.length,18)
  for(let i=0;i<18;i++){
    const c=config('train',i),q=archive('train',i)
    assert.ok(valid(audit(c,q).elite[0]))
    assert.equal(q.history.length,30)
    const r=ledger.find(v=>v.id==='gyre-train-'+i)
    assert.equal(r.ticks,q.usage.ticks)
    assert.equal(r.jobs,q.usage.jobs)
    counts[c.kind]+=r.jobs
    ticks[c.kind]+=r.ticks
  }
  assert.deepEqual(ticks,{regular:101297937,half:73453404,gaps:69553598})
  assert.deepEqual(counts,{regular:106560,half:106560,gaps:106560})
})
test('Changing the full-rate mirror specialist leaves all 47 other classes unchanged in this panel',()=>{
  const c=varied.offclass,q=read('season7/gyre/offclass.json')
  const {whole}=paired(c,q,'Gyre','Variable',false)
  assert.equal(whole.changed,22)
  assert.equal(whole.starts,2688)
  let unaffected=0
  for(const [i,g] of plan(c).entries()){
    if(g.enemy==='SpreadShot'&&['center','open','arena','physics','clean'].includes(g.condition))continue
    if(g.enemy!=='SpreadShot')unaffected++
    assert.deepEqual(q.records.Gyre[i],q.records.Variable[i])
  }
  assert.equal(unaffected,5264)
})
test('The full Gyre selection beats the simultaneous no-network comparison on five held-out pilots',()=>{
  const c=spec('trainconfirm'),q=read('season7/gyre/trainconfirm.json')
  assert.equal(q.usage.jobs,10080)
  assert.deepEqual(c.bench,hold)
  const {whole}=paired(c,q,'Gyre','Stripped',false)
  assert.equal(whole.starts,1680)
  assert.ok(whole.delta.lo>.02)
  for(const seat of [0,1]){
    const tasks=plan(c)
    const i=tasks.findIndex((t,i)=>t.seat===seat&&q.records.Gyre[i][0]>q.records.Stripped[i][0])
    assert.ok(i>=0)
    for(const id of ['Gyre','Stripped'])assert.deepEqual(match(c,tasks[i],id),q.records[id][i])
  }
})
test('Full-rate qualification promotes a learned correction and keeps new opponent schedules separate',()=>{
  const c=spec('trainregular'),q=read('season7/gyre/trainregular.json')
  assert.equal(q.usage.jobs,12000)
  assert.equal(q.usage.ticks,13122621)
  assert.equal(selected.id,'Dynamic2')
  const r=paired(c,q,selected.id,'Windrose',false)
  assert.deepEqual(r.whole.grid,[[112,104,140],[74,235,170],[76,130,159]])
  const original=new Set([...Object.values(bench),...Object.values(hold)].map(digest))
  const starts=new Set(plan(c).map(q=>q.seed))
  for(const [key,s] of Object.entries(varied)){
    if(key==='regulargear')for(const a of Object.values(s.bench))assert.ok(!original.has(digest(a)))
    for(const job of plan(s))if(!job.seat){
      assert.ok(!starts.has(job.seed))
      starts.add(job.seed)
    }
  }
  const {Gyre,Variable}=varied.regulargear.players
  assert.deepEqual(Gyre.build,Variable.build)
  for(const k of ['half','gaps'])assert.equal(Gyre.prismarc.rules[k],Variable.prismarc.rules[k])
  assert.deepEqual(Gyre.prismarc.experts.Gyreregular.breakwater.gyre,selected.gene.net)
})
