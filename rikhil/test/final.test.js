import test from 'node:test'
import assert from 'node:assert/strict'
import {build,legal} from '../season7/builds.js'
import {design,freeze,knownSources,model,preview} from '../season7/final/lock.js'
import {buildKey,counts,digest,groups,verify} from '../season7/final/protocol.js'
import {check,replay,run} from '../season7/final/run.js'
import {validateGroup,validateShard,seal,collect} from '../season7/final/records.js'
import {analyze,inference,descriptive} from '../season7/final/report.js'
import {rng} from '../sim/engine.js'

const spec=await design({},true)
const lock=freeze(spec)
// These are the only simulated starts in this suite. Never lock, materialize
// or replay even the first draw from the blind block here.
assert.equal(spec.kind,'smoke')
assert.equal(spec.first,983000000)
const pieces=[]
for(let i=0;i<spec.parts;i++)pieces.push(await run(lock,i,2))

test('Two new builds per legal class pass the point budget and exclusion set',()=>{
  assert.equal(legal.length,48)
  const used=new Set(spec.excluded)
  assert.equal(spec.breadth.length,96)
  for(const [i,{policy:p}] of spec.breadth.entries()){
    const b=p.build
    assert.deepEqual(b,build(legal[i>>1],b.stats))
    assert.ok(!used.has(buildKey(b)))
    used.add(buildKey(b))
  }
  assert.deepEqual(spec.roster.filter(q=>q.policy.build.tank===54).map(q=>q.id),['Gale','Rapid'])
  assert.ok(spec.roster.some(q=>q.id==='QuayBalanced'))
  assert.equal(digest(spec),lock.hash)
})
test('The prior-build catalog only names development assets',()=>{
  for(const file of knownSources){
    assert.match(file,/^(season7|models)\//)
    assert.doesNotMatch(file,/population|blind|final|runs\//i)
  }
  for(const file of ['season7/population/blocked.json','runs/s7/blind-check.json',
      'season7/final/held.json','models/population.json'])
    assert.throws(()=>model(file),/Excluded study path/)
})

test('Full-size preview counts every game without creating a seed or match',async()=>{
  const x=await design()
  assert.equal(x.first,null)
  const p=preview(x)
  assert.equal(p.games,31488)
  assert.equal(p.starts,7104)
  assert.equal(p.games,p.shards.reduce((s,g)=>s+g.games,0))
  assert.equal(p.starts,p.shards.reduce((s,g)=>s+g.starts,0))
  assert.ok(!JSON.stringify(p).includes('"first"'))
  assert.throws(()=>freeze(x))
  assert.throws(()=>groups(x,0))
  x.repeat={breadth:32,competitive:192,timing:128}
  assert.equal(preview(x).games,125952)
  const y=await design({players:{Ribbon:'season7/swell/ribbon.json',Previous:'models/summit.json'},
    remove:['Sparrow'],add:{Shadow:'season7/duelist/shadow.json'},parts:23})
  assert.deepEqual(y.players.map(q=>q.id),['Ribbon','Previous'])
  assert.equal(y.roster.at(-1).id,'Shadow')
  assert.equal(counts(y).shards.length,23)
})

test('Lock rejects changed sources, illegal or overlapping players and non-smoke seed changes',()=>{
  const changed=structuredClone(lock)
  changed.spec.players[0].policy.swell.stable.aim=0
  assert.throws(()=>verify(changed),/Lock/)
  for(const fn of [
    q=>q.first=982999999,q=>q.first=983999999,q=>q.limit=1500,
    q=>q.breadth[0].policy.build.stats[0]++,
    q=>q.excluded.push(buildKey(q.breadth[0].policy.build)),
    q=>q.roster[1].policy=q.roster[0].policy,
    q=>q.players[1].policy=q.roster[0].policy,
    q=>q.players[0].policy.swell.explore=0,
    q=>q.links.burst.drop=.001,
    q=>q.runtime.digest='0'.repeat(64)
  ]){
    const q=structuredClone(spec)
    fn(q)
    assert.throws(()=>check(freeze(q)))
  }
})

test('Smoke groups are complete, disjoint between shards, and invariant to collection order',()=>{
  const {assembled,usage}=collect(lock,pieces)
  assert.equal(usage.jobs,28)
  assert.equal(usage.starts,5)
  assert.deepEqual(assembled.map(g=>g.seed),[983000000,983000001,983000002,983000003,983000004])
  assert.deepEqual(assembled.map(g=>g.games.length),[4,4,4,4,12])
  assert.deepEqual(analyze(lock,pieces,200),analyze(lock,pieces.toReversed(),200))
  assert.throws(()=>collect(lock,pieces.slice(0,1)))
  assert.throws(()=>collect(lock,[pieces[0],pieces[0]]))
  assert.equal(pieces.length,2)
  assert.throws(()=>groups(spec,-1))
  assert.equal(replay(lock,pieces[1]),4)
})

test('Recomputing a checksum cannot hide an impossible outcome, schedule or transport log',()=>{
  const piece=pieces[0],bad=structuredClone(piece)
  bad.rows[0][4][0][4]++
  assert.throws(()=>validateShard(lock,bad),/checksum/)
  for(const fn of [
    p=>p.hash='b'.repeat(64),p=>p.rows.reverse(),p=>p.rows.pop(),
    p=>p.rows[0][1]++,p=>p.rows[0][2]='Wrong',p=>p.rows[0][4][0][2]=1,
    p=>p.rows[0][4][0][3]=2,
    p=>p.rows[0][4][0].splice(3,5,1,10,0,0,100),
    p=>p.rows[0][4][0].splice(3,5,0,10,1,100,100),
    p=>p.rows[0][4][0][6]=Infinity,
    p=>p.rows.at(-1)[4][4][8][6]++,
    p=>p.rows.at(-1)[4][9][8][4]++,
    p=>p.rows.at(-1)[4][11][0]='clean',
    p=>p.usage.ticks++,p=>p.usage.jobs--
  ]){
    const copy=structuredClone(piece)
    delete copy.checksum
    fn(copy)
    assert.throws(()=>validateShard(lock,seal(copy)))
  }
  const mixed=structuredClone(pieces[1])
  delete mixed.checksum
  mixed.runtime.node+='-different'
  assert.throws(()=>collect(lock,[piece,seal(mixed)]),/Mixed/)
})

test('Double knockouts draw, surviving health never breaks a timeout and seats stay paired',()=>{
  const q=groups(spec,0)[0],row=structuredClone(pieces[0].rows[0])
  row[4][0].splice(3,5,0,50,0,0,0)
  row[4][1].splice(3,5,0,spec.limit,1,1,100)
  validateGroup(q,row,spec.limit)
  row[4][1][3]=-1
  assert.throws(()=>validateGroup(q,row,spec.limit))
})

test('Class weighting and shared bootstrap preserve correlated seats, opponents and timing',()=>{
  const blocks=[]
  for(const [enemy,tank] of [['a',42],['b',42],['c',52]])for(let i=0;i<5;i++){
    const links=['clean','sampled','burst'],games=[]
    for(const name of links)for(let id=0;id<2;id++)for(let s=0;s<2;s++){
      const r=id?0:tank===42?1:i===0?1:-1
      games.push([name,id,s,r,144,Number(!r)])
    }
    blocks.push({links,games,enemy,tank,condition:'danny'})
  }
  const d=descriptive(blocks,0)
  assert.ok(Math.abs(d.classWeighted.delta-.1)<1e-10)
  assert.ok(d.equalOpponent.delta>d.classWeighted.delta)
  const {entries}=inference(blocks,500,rng(49))
  assert.deepEqual(entries.sampled.changeFromClean.difference,{estimate:0,lo:0,hi:0})
  assert.deepEqual(entries.clean.delta,entries.burst.delta)
  assert.ok(Math.abs(entries.clean.delta.estimate-.1)<1e-10)
})
