import test from 'node:test'
import assert from 'node:assert/strict'
import {rng} from '../sim/engine.js'
import {digest} from '../season7/matched.js'
import {build} from '../season7/builds.js'
import {roles,initial,extra,config} from '../season7/cohort/config.js'
import {validate,groups,opponent,planCheck,total,train} from '../season7/cohort/train.js'
import {verify,merge,migrate,reinforcements} from '../season7/cohort/merge.js'
import {mutate} from '../season7/cohort/mutate.js'

function example(){
  const actors=Object.values(extra)
  const roster=Array.from({length:36},(_,i)=>({
    id:['Generalist','Champion','League','Class'][Math.floor(i/9)]+'-'+i,
    actor:actors[i%actors.length],role:roles[Math.floor(i/9)]}))
  return {epoch:1,roster,archive:actors.slice(0,5),threats:actors.slice(0,10)}
}
const bank=initial(example()),smoke=config(bank,2,'smoke'),full=config(bank)
test('Cohort imports only training fields, balances three lines per part and keeps epochs apart',()=>{
  const data=example()
  Object.defineProperty(data,'other',{get(){throw Error('Unexpected read')}})
  assert.deepEqual(initial(data),bank)
  assert.equal(total(full),45216)
  assert.equal(total(smoke),54)
  const indexes=Array.from({length:16},(_,i)=>validate(full,i)).flat()
  assert.deepEqual(indexes.sort((a,b)=>a-b),Array.from({length:48},(_,i)=>i))
  assert.ok(full.seed+960000<smoke.seed&&smoke.seed+960000<config(bank,3).seed)
  assert.throws(()=>validate(full,16))
  assert.throws(()=>config(bank,32))
  assert.throws(()=>validate({...full,rounds:5000},0))
  assert.throws(()=>initial({...data,roster:data.roster.slice(1)}))
})
test('Opponent prioritization responds to losses while preserving hard and broad opponents',()=>{
  const draw=rng(412),g=groups(bank),line=bank.lines[0]
  const ratings=Object.fromEntries(g.ids.map(k=>[k,1]))
  ratings.Helm=0
  const sampled=Array.from({length:8000},()=>opponent(line,g,draw,ratings))
  assert.ok(sampled.filter(k=>k==='Helm').length>3*sampled.filter(k=>k==='Tidal').length)
  assert.deepEqual(new Set(sampled.map(k=>g.rivals[k].build.tank)),new Set(g.ids.map(k=>g.rivals[k].build.tank)))
  const checked=planCheck(line,g,full.seed+16000,full.confirm)
  assert.deepEqual(checked,planCheck(line,g,full.seed+16000,full.confirm))
  assert.equal(new Set(checked.map(k=>k.seed)).size,full.confirm)
})
test('Cohort mutations preserve exact fixed builds, legal points, classes and frozen inputs',()=>{
  const source=digest(bank),draw=rng(4081)
  for(const {actor} of bank.lines)for(let i=0;i<10;i++){
    const p=mutate(actor,draw)
    assert.deepEqual(build(actor.build.tank,p.build.stats),p.build)
    assert.equal(p.build.stats[1],actor.build.stats[1])
    if(actor.swell||actor.ripple)assert.deepEqual(p.build,actor.build)
    if(actor.memory)assert.deepEqual(p.memory,actor.memory)
  }
  assert.equal(digest(bank),source)
})

// Fixture is deliberately synthetic. One real island checks the worker
// boundary. The others use identical actors so the expected delta is zero.
function fixture(){
  const source=digest(smoke),pressure=['Squall']
  const stats={games:4,w:0,l:0,d:4,timeouts:4,ticks:500,points:.5,sec:5}
  return Array.from({length:16},(_,part)=>({part,phase:'complete',source,epoch:2,
    usage:{jobs:54,ticks:5900,ms:20,workers:3},
    lines:validate(smoke,part).map(index=>{
      const {id,actor}=bank.lines[index]
      return {id,index,actor,history:[{accepted:false,parent:.5,score:.5,pressure,hash:digest(actor)}],
        ratings:{Squall:.5},check:{records:[[0,0,0,0],[0,0,0,0]],base:stats,trained:stats,
          delta:{mean:0,lo:0,hi:0,starts:2}}}
    })}))
}
test('The merger verifies every game count, ordered lineage, outcome and paired estimate',()=>{
  const shards=fixture(),merged=merge(smoke,shards)
  assert.equal(merged.use.jobs,864)
  assert.equal(merged.stats.overall.delta.mean,0)
  const next=migrate(smoke,merged,reinforcements())
  assert.equal(next.epoch,3)
  assert.deepEqual(next.bank.lines,bank.lines)
  assert.ok(groups(next.bank).champions.includes('Intercept'))
  assert.deepEqual(next.bank.anchors.Flank,bank.anchors.Flank)
  assert.throws(()=>merge(smoke,shards.slice(1)))
  assert.throws(()=>merge(smoke,shards.toReversed()))
  for(const corrupt of [
    q=>q.phase='training',q=>q.source='other',q=>q.usage.jobs++,q=>q.lines[0].check.records[0][0]=1,
    q=>q.lines[0].check.delta.lo=-1,q=>q.lines[1].history[0].hash='x',q=>q.lines[0].check.trained.ticks++,
    q=>q.lines[2].index=4,q=>q.lines[2].ratings.Missing=.1
  ]){
    const q=structuredClone(shards[0])
    corrupt(q)
    assert.throws(()=>verify(smoke,0,q))
  }
})
test('One two-seat island round-trips through the deployed trainer and verifier',async()=>{
  let output
  await train('cohort-smoke-test',smoke,0,2,(_,r)=>{output=structuredClone(r)})
  assert.equal(verify(smoke,0,output).length,3)
  assert.equal(output.usage.jobs,54)
})
test('Bounded cloud preview requests one copy of every part with only the training input',async()=>{
  const {plan}=await import('../season7/cohort/pack.js')
  const p=plan(full,'cloud-cohort-2')
  assert.equal(p.jobs.length,16)
  for(const [index,job] of p.jobs.entries()){
    assert.equal(job.name,'cohort-2-'+String(index).padStart(2,'0'))
    assert.equal(job.entry,'cohort/train')
    assert.equal(job.args,'runs/s7/cohort-2-full-in.json '+index)
  }
  assert.throws(()=>plan(full,'../xyz'))
})

test('Only the next epoch draws from the new frozen controllers',()=>{
  const candidates=reinforcements()
  const next=migrate(smoke,merge(smoke,fixture()),candidates)
  const before=groups(bank),after=groups(next.bank)
  for(const key of ['Windrose','Haven2','Plain0','Kitehawk','School']){
    assert.ok(after.champions.includes(key)&&!before.champions.includes(key))
    assert.equal(digest(after.rivals[key]),digest(candidates[key]))
  }
  assert.equal(after.rivals.Plain0.build.stats[4],0)
  assert.equal(after.rivals.Kitehawk.build.tank,52)
  assert.equal(after.rivals.School.build.tank,52)
  assert.notEqual(digest(after.rivals.School),digest(after.rivals.Kitehawk))
  assert.equal(after.rivals.Haven2.build.tank,42)
  const row=next.bank.lines.find(q=>q.role==='Champion hunter')
  const trials=planCheck(row,after,next.seed+16000,1000)
  for(const name of ['Windrose','Haven2','Plain0','Kitehawk','School'])
    assert.ok(trials.some(t=>t.enemy===name))
})

test('Partitioned cloud plan covers each island once without raising the default project estimate',async()=>{
  const {split,plan}=await import('../season7/cohort/pack.js')
  const c=config(bank,3),p=plan(c,'cloud-cohort-3')
  const bundles=split(c,135)
  assert.deepEqual(bundles.flatMap(q=>q.spec.jobs),p.jobs)
  assert.deepEqual(bundles.map(q=>q.spec.pack),['cloud135','cloud136'])
  for(const q of bundles){
    assert.equal(q.spec.parallel,8)
    assert.equal(q.spec.max_usd,8.5)
    assert.equal(q.spec.project_max_usd,100)
  }
  assert.equal(split(c,135,5000)[0].spec.project_max_usd,5000)
  for(const x of [Infinity,NaN,16,5000.01])assert.throws(()=>split(c,135,x))
  for(const id of [0,12.5,999])assert.throws(()=>split(c,id))
})

test('The published second epoch regenerates every migration and the next training bank',async()=>{
  const {base,restore}=await import('../season7/cohort/archive.js')
  const {read}=await import('../season6/common.js')
  const c=base(),p=read('season7/cohort/epoch-2.json')
  const {next,result}=restore(c,p)
  assert.equal(digest(c),'a3ffa71e2e83b02f67285997aded70c884b65bdb4baf1d84ed6bd7d8100a4dfd')
  assert.equal(digest(next),'505793dfed9482f5f6044062fd23e9007e7136829851f331d80a91c3d3c3f19d')
  assert.deepEqual(result.use,{jobs:723456,ticks:375466938,maxGames:723456})
  assert.equal(result.stats.overall.delta.starts,4608)
  assert.equal(result.lines.filter(l=>l.advance).length,39)
  assert.equal(result.lines.length,48)
  assert.equal(next.bank.archive.length,35)
  const available=new Set(Object.values(groups(next.bank).rivals).map(digest))
  for(const [i,l] of result.lines.entries()){
    assert.equal(digest(next.bank.lines[i].actor),l.advance?l.hash:digest(c.bank.lines[i].actor))
    assert.ok(available.has(l.hash)&&available.has(digest(c.bank.lines[i].actor)))
    assert.equal(l.rounds,34)
  }
  // Replay one start per role through the stock offline simulator. Include
  // both seats for the two actors, using the prior epoch's frozen rivals.
  const {duel}=await import('../season6/duel.js')
  const group=groups(c.bank)
  for(const i of [0,9,18,27]){
    const row=c.bank.lines[i],line=result.lines[i]
    const [first]=planCheck(row,group,c.seed+i*20000+16000,c.confirm)
    for(const [slot,actor] of [row.actor,line.actor].entries())for(const seat of [0,1]){
      const replay=duel({...first,seat,limit:c.cap,policies:[actor,group.rivals[first.enemy]]})
      assert.equal(replay.result,line.check.records[slot][seat])
    }
  }
  for(const corrupt of [q=>q.parts.pop(),q=>q.parts[0].items[0].steps[1][3][0]=-1,
    q=>q.parts[0].items[1].check.records[0][0]=9,q=>q.parts[0].jobs--]){
    const q=structuredClone(p)
    corrupt(q)
    q.checksum=digest(q.parts)
    assert.throws(()=>restore(c,q))
  }
  assert.throws(()=>restore(c,{...p,checksum:'wrong'}))
})

test('The third archive reconstructs the delayed league and reproduces both seats of each sampled role',async()=>{
  const {source,restore}=await import('../season7/cohort/archive.js')
  const {read}=await import('../season6/common.js')
  const {simulate}=await import('../season7/cohort/transport.js')
  const c=source(3),p=read('season7/cohort/epoch-3.json')
  const {result,next}=restore(c,p)
  assert.equal(digest(next),'efffd4ad1d032d093121194436c6514f632f888fae173a0ba0ee9905e075ec28')
  assert.deepEqual(result.use,{jobs:723456,ticks:418254413,maxGames:723456})
  assert.equal(result.stats.overall.delta.starts,4608)
  assert.equal(p.advance.length,29)
  assert.equal(result.lines.length,48)
  assert.ok(result.lines.every(l=>l.rounds===34))
  assert.equal(next.bank.archive.length,80)
  assert.equal(Object.keys(next.bank.anchors).length,33)
  const group=groups(c.bank)
  for(const [i,l] of result.lines.entries())
    assert.equal(digest(next.bank.lines[i].actor),l.advance?l.hash:digest(c.bank.lines[i].actor))
  for(const i of [1,10,19,28]){
    const row=c.bank.lines[i],line=result.lines[i]
    const [first]=planCheck(row,group,c.seed+i*20000+16000,c.confirm)
    for(const [slot,actor] of [row.actor,line.actor].entries())for(const seat of [0,1]){
      const replay=simulate({...first,seat,limit:c.cap},actor,group.rivals[first.enemy])
      assert.equal(replay.result,line.check.records[slot][seat])
    }
  }
  assert.throws(()=>restore(c,{...p,advance:p.advance.slice(1)}))
})
