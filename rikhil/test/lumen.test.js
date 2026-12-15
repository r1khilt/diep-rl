import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {panels as swash} from '../season7/swash/study.js'
import {actors,panels as auriga} from '../season7/auriga/recipe.js'
import {combine,cases} from '../season7/auriga/away.js'
import {compose} from '../season7/auriga/index.js'
import {deploy,names} from '../season7/lumen/playable.js'
import {make} from '../season7/lumen/index.js'
import {Lumen,Wide,Motion,panels} from '../season7/lumen/recipe.js'
import {audit,cluster} from '../season7/lumen/audit.js'

const {Auriga,Simple,Vortex}=actors
test('Playable policies reconstruct each original training checkpoint without league access',()=>{
  const sources=new Set(['models/vortex.json','season7/monsoon/fit.json','season7/swash/fit.json'])
  const readFrozen=k=>{assert.ok(sources.has(k));return read(k)}
  const q={Auriga,Simple,Lumen,Motion,Wide,Swash:swash.check.players.Swash,
    Undertow2:{build:Vortex.build,pilot:Vortex,undertow2:{aim:true}},Spindrift:compose(Vortex,'none')}
  assert.deepEqual(Object.keys(q),names)
  for(const [name,actor] of Object.entries(q)){
    const model=deploy(name,readFrozen)
    assert.equal(digest(model),digest(actor),name)
    assert.equal(typeof createAgent(model,4200),'function')
  }
  assert.throws(()=>deploy('NoSuchBot',readFrozen))
})
test('Reject incompatible builds, recursion, corrupt models and unknown configuration fields',()=>{
  for(const params of [1,[],{delay:5},{warm:1.5},{decay:1.1},{from:1},{stable:0},{kind:'otherbot'},
    {lead:NaN},{stay:-1},{hidden:-2},{shift:0},{motion:null},{motion:{mode:'long',models:[]}}])
    assert.throws(()=>createAgent(make(Auriga,params),4200))
  for(const w of [make(Lumen),{...Lumen,build:actors.Strand.build},{...Auriga,pilot:actors.Strand},
    {...Auriga,auriga:{...Auriga.auriga,delay:5}},{...Auriga,auriga:{echo:'bad',evade:true}}])
    assert.throws(()=>createAgent(w,4200))
  assert.throws(()=>createAgent(Lumen,0))
  assert.throws(()=>compose(Auriga))
})
test('Repeated frames do not advance the clock and ordinary feeds pass through unchanged',()=>{
  const data=streams(['Hunter'],1799400100,panels.first.bench,Vortex,['clean','burst','sampled','lag5'])
  for(const {side,frames,mode} of data){
    const act=createAgent(Lumen,side),base=createAgent(Auriga,side),other=createAgent(Lumen,side)
    let diff=0
    for(const f of frames){
      const a=act(f),b=base(f),u=act(f)
      assert.equal(a,u)
      // Halo copies enumerable camera properties while normalizing shapes.
      // Mark the canaries non-enumerable so only direct reads trigger them.
      const extra=Object.defineProperties({...f},{
        opponentBuild:{get(){throw Error('Private rival')}},
        inputTicks:{get(){throw Error('Private feed')}}
      })
      assert.deepEqual(other(extra),a)
      if(a.aimX!==b.aimX||a.aimY!==b.aimY)diff++
      for(const key of ['fire','dx','dy'])assert.equal(a[key],b[key])
    }
    if(mode==='lag5'){
      assert.ok(diff>0)
      assert.ok(act.report().at>=36)
    }else assert.equal(diff,0)
    if(mode==='clean'||mode==='burst')assert.ok(act.report().irregular)
  }
})
test('Fresh layouts are disjoint and both seats replay from the committed outcome records',()=>{
  const seeds=new Set()
  for(const c of [...Object.values(auriga),...Object.values(panels)]){
    for(const g of plan(c))if(!g.seat){
      assert.ok(!seeds.has(g.seed))
      seeds.add(g.seed)
    }
  }
  for(const q of Object.values(cases)){
    for(let i=0;i<Object.keys(q.bench).length*q.n;i++){
      assert.ok(!seeds.has(q.seed+i))
      seeds.add(q.seed+i)
    }
  }
  for(const [family,all,keys] of [['auriga',auriga,['start','target','counter']],
    ['lumen',panels,['first','adjust','peers','preview','broader']]]){
    for(const k of keys){
      const spec=all[k],q=read('season7/'+family+'/'+k+'.json')
      check(spec,q)
      if(!['preview','broader','target'].includes(k))continue
      const jobs=plan(spec)
      for(const id of family==='lumen'?['Auriga','Lumen']:['Auriga','Vortex'])
        for(const index of [0,1])assert.deepEqual(match(spec,jobs[index],id),q.records[id][index])
    }
  }
})
test('Whole-opponent bootstrap keeps all seats and profiles together and rejects misalignment',()=>{
  for(const [k,w,l,d] of [['preview',681,73,14],['broader',727,40,1]]){
    const q=audit(k)
    assert.deepEqual(q.whole.after,{w,l,d,n:768,score:(w+.5*d)/768})
    assert.equal(q.interval.n,48)
    assert.equal(q.same.starts,384)
    assert.ok(q.interval.lo>0&&q.interval.lo<q.whole.delta&&q.interval.hi>q.whole.delta)
    assert.ok([...Object.values(q.seats),...Object.values(q.modes)].every(v=>v.delta>0))
    const {Lumen:a,Auriga:b}=check(panels[k],read('season7/lumen/'+k+'.json'))
    const inv=cluster(b,a,panels[k].seed)
    assert.equal(inv.interval.lo,-q.interval.hi)
    b[1].seat=0
    assert.throws(()=>cluster(a,b,1))
  }
})
test('Both second-engine views have identical start hashes for all six builds and methods',()=>{
  for(const mode of ['native','settled']){
    const {games}=combine('field',mode,['Vortex','Auriga','Simple','Strand','Haven2','Halo'])
    for(const g of Object.values(games))assert.equal(g.length,768)
    assert.equal(games.Auriga.filter(g=>g.result>0).length,mode==='native'?725:719)
  }
})
