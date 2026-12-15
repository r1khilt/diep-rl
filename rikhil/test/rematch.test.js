import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {plan,recipes} from '../season7/rematch/plan.js'
import {archive} from '../season7/rematch/files.js'
import {metrics,grouped,bounds,duplicates} from '../season7/rematch/stats.js'
import {replay} from '../season7/rematch/validate.js'

test('Rematch pairs seats and reserves disjoint starts except for the settled intervention',()=>{
  const ids=['Squall','SafeStill','Tidal','Direct','Quay']
  const blocks={}
  for(const kind of Object.keys(recipes)){
    const jobs=plan(kind,ids),seeds=new Set(jobs.map(g=>g.seed))
    assert.ok(jobs.every(g=>g.seed>=1170000000&&g.seed<1180000000))
    if(kind==='settled')assert.deepEqual(seeds,blocks.camera)
    else for(const previous of Object.values(blocks))assert.equal(seeds.intersection(previous).size,0)
    if(['booster','camera','settled'].includes(kind)){
      for(const [j,g] of jobs.entries())assert.equal(g.seat,Math.floor(j/ids.length)%2)
    }
    if(kind==='script'){
      assert.equal(new Set(jobs.map(r=>r.enemy)).size,32)
      assert.equal(new Set(jobs.map(r=>r.enemy+'-'+r.fast)).size,59)
      assert.equal(seeds.size,59*recipes.script.n)
    }
    blocks[kind]=seeds
  }
  assert.throws(()=>plan('booster',ids,{...recipes.booster,seed:1179999999}))
  assert.throws(()=>plan('booster',['Squall','Squall']))
  assert.throws(()=>archive('booster','../redirection'))
})
test('each scripted class has equal weight even if one has twice as many loadouts',()=>{
  const g=[{enemy:1,fast:false,result:1,seed:1170050000},
    {enemy:2,fast:false,result:-1,seed:1170050001},{enemy:2,fast:true,result:-1,seed:1170050002}]
  assert.equal(grouped(g).mean,.5)
  assert.equal(grouped(g,g.toReversed()).mean,0)
  assert.throws(()=>grouped(g,g.slice(0,1)))
})
test('perfect scores retain uncertainty and paired starts remain the unit',()=>{
  const q=bounds(1,64)
  assert.ok(Math.abs(q.lo-Math.pow(.025,1/64))<1e-10)
  assert.equal(q.hi,1)
  assert.ok(Math.abs(bounds(0,64).hi+q.lo-1)<1e-10)
  const rows=plan('booster',['Direct']).map(r=>({...r,ticks:20,result:r.seat?1:-1}))
  const s=metrics('booster',rows)
  assert.equal(s.points,.5)
  assert.equal(s.bootstrap.starts,64)
  assert.equal(s.bootstrap.lo,s.bootstrap.hi)
  assert.equal(s.seatEffect.mean,1)
  const other=structuredClone(rows)
  other[0].ticks+=2
  const [d]=duplicates({rows,other})
  assert.equal(d.same,d.games)
  assert.equal(d.strict,d.games-1)
})
test('the initial placement audit rejects partial or mispaired data',async()=>{
  const {verify}=await import('../season7/rematch/report.js')
  const panel=read('season7/rematch/booster.json')
  const ids=['Squall','Tidal']
  const hashes={...panel.hashes}
  const rows=plan('booster',ids).map(job=>({...job,side:6000,positions:[[job.seed-1170100000,1],[200,300]],ticks:6,result:1,timeout:false}))
  const input={...panel,ids,hashes,rows,usage:{jobs:rows.length,ticks:rows.length*6}}
  assert.equal(verify(input).starts,64)
  rows[0].positions[0][0]+=500
  assert.throws(()=>verify(input),/placement/)
  rows[0].positions[0][0]-=500
  rows.pop()
  assert.throws(()=>verify(input))
})
test('recorded outcomes reproduce rematch summaries, intervals and duplicate checks',()=>{
  const data=Object.fromEntries(Object.keys(recipes).map(k=>[k,read('season7/rematch/'+k+'.json')]))
  for(const row of Object.values(data))replay(row,data.camera)
  const changed=structuredClone(data.booster)
  changed.games.Squall[1][0]=2
  assert.throws(()=>replay(changed))
})
test('publication retains aggregate checks and compact results only',()=>{
  const keys=new Set(['source','tensors','weights','boosterBuild','positions','setup','frame','entities','trace',
    'loadouts','obs','cameraData','stats','noise','activity','actions','velocity','env','world','observations'])
  const check=value=>{
    if(!value||typeof value!=='object')return
    for(const [name,part] of Object.entries(value)){
      assert.ok(!keys.has(name),'unexpected publication field '+name)
      if(Array.isArray(part)&&name==='starts')assert.fail('raw coordinates')
      check(part)
    }
  }
  for(const name of [...Object.keys(recipes),'roles','checkpoint','equivalence']){
    const data=read('season7/rematch/'+name+'.json')
    check(data)
    if(data.games&&typeof data.games==='object')for(const records of Object.values(data.games)){
      assert.ok(records.every(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isInteger)))
    }
  }
})
