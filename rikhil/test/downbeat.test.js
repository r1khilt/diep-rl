import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {shot} from '../season7/phase/lock.js'
import {createDownbeat} from '../season7/downbeat/index.js'
import {panels,adjust} from '../season7/downbeat/recipe.js'
import {match,plan,check} from '../season7/polar/bench.js'
import {read} from '../season6/common.js'

const {Rapid5}=panels.first.players
const {Haven2}=panels.first.bench
test('Waiting longer at distance still costs points in the final timing screen',()=>{
  const c=panels.late,p=read('season7/downbeat/late.json'),g=check(c,p)
  assert.equal(p.usage.jobs,600)
  assert.equal(p.usage.ticks,749917)
  const points=Object.values(g).map(v=>v.reduce((n,r)=>n+(r.result+1)/2,0))
  assert.deepEqual(points,[57,35.5,50.5,43.5,31])
  assert.ok(Object.values(c.players).slice(1).every(w=>w.downbeat.space===395&&w.downbeat.warm===576))
})
test('The control arms separate a phase reset from the actual pause',()=>{
  const c=panels.control,p=read('season7/downbeat/control.json'),g=check(c,p)
  assert.equal(p.usage.jobs,960)
  assert.equal(p.usage.ticks,903602)
  const points=Object.values(g).map(v=>v.reduce((n,r)=>n+(r.result+1)/2,0))
  assert.deepEqual(points,[45,36.5,38.5,34.5,43.5,22,30,2,30.5,5])
  for(const k of ['Pause8','Reset8','Both8']){
    const i=g[k].findIndex((r,i)=>r.result!==g.Rapid5[i].result)
    assert.deepEqual(match(c,g[k][i],k),p.records[k][i])
  }
})
test('The second pilot also gives up points with all seven offsets',()=>{
  const c=panels.second,p=read('season7/downbeat/second.json'),g=check(c,p)
  assert.equal(p.usage.ticks,299636)
  const points=Object.values(g).map(rows=>rows.reduce((n,r)=>n+(1+r.result)/2,0))
  assert.deepEqual(points,[23.5,14.5,22,21.5,19.5,14,3,1.5])
  const i=g.Wait4.findIndex((r,i)=>r.result!==g.Gyre[i].result)
  assert.ok(i>=0)
  assert.deepEqual(match(c,g.Wait4[i],'Wait4'),p.records.Wait4[i])
})
test('The first screen counts each arm and replays both a gain and a loss',()=>{
  const c=panels.first,p=read('season7/downbeat/first.json'),g=check(c,p)
  assert.equal(p.usage.jobs,384)
  const score=k=>g[k].reduce((n,r)=>n+(1+r.result)/2,0)
  assert.equal(score('Rapid5'),25)
  assert.equal(score('Wait8'),22.5)
  assert.equal(score('Wait14'),3)
  for(const k of Object.keys(g).slice(1))assert.ok(score(k)<score('Rapid5'))
  for(const sign of [-1,1]){
    const i=g.Wait8.findIndex((r,i)=>Math.sign(r.result-g.Rapid5[i].result)===sign)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g.Wait8[i],'Wait8'),p.records.Wait8[i])
  }
})
test('All public center releases move by the requested amount after a single pause',()=>{
  const make=duelWorker()
  for(const [k,w] of Object.entries(panels.first.players)){
    const sim=make({seed:2080000050,side:3000},'center',[w.build,Haven2.build])
    const a=createAgent(w,3000),b=createAgent(Haven2,3000)
    let f=sim.observe()
    const centers=[],wait=w.downbeat?.wait??0,skipped=[]
    for(let t=0;t<120;t++){
      const action=a(f[0])
      assert.deepEqual(a(f[0]),action)
      const close=f[0].entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&Math.hypot(o.x,o.y)<78)
      if(shot(close)?.group===0)centers.push(t)
      if(!action.fire)skipped.push(t)
      f=sim.step([action,b(f[1])])
    }
    if(wait)assert.equal(a.sample().at,48)
    assert.deepEqual(skipped,Array.from({length:wait},(_,i)=>48+i),k)
    assert.deepEqual(centers,[2,18,34,...[50,66,82,98,114].map(t=>t+wait).filter(t=>t<120)],k)
  }
})
test('Gaps, wrong class and unsupported intervals keep the pilot safe',()=>{
  const p=adjust(Rapid5,6)
  for(const bad of [{wait:1},{wait:16},{wait:NaN},{warm:28},{space:Infinity},{pause:false,reset:false}])
    assert.throws(()=>createAgent({...p,downbeat:{...p.downbeat,...bad}},3000))
  assert.throws(()=>createAgent({...p,build:{tank:52,stats:Rapid5.build.stats}},3000))
  const base={dx:1,dy:0,aimX:.5,aimY:0,fire:true}
  let calls=0
  const a=createDownbeat(p,3000,()=>()=>{calls++;return base})
  for(const tick of [0,1,3,4,5,32,48,64])assert.equal(a({alive:true,tick,entities:[]}),base)
  assert.equal(a.sample().off,true)
  assert.equal(calls,8)
  for(const condition of ['half','near']){
    const t={condition,seed:2080000100,seat:0,enemy:'Haven2'}
    assert.deepEqual(match(panels.first,t,'Rapid5'),match(panels.first,t,'Wait6'))
  }
})
test('Mirrors use matching seats on separate layouts for each fixed pilot',()=>{
  const seeds=new Set()
  for(const c of Object.values(panels)){
    const jobs=plan(c)
    assert.equal(jobs.length%2,0)
    for(let i=0;i<jobs.length;i+=2){
      const t=jobs[i]
      assert.equal(t.seat,0)
      assert.deepEqual({...t,seat:1},jobs[i+1])
      assert.ok(!seeds.has(t.seed))
      seeds.add(t.seed)
    }
  }
})
