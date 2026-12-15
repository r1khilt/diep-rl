import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {main,parts,small,Polar,Aurora} from '../season7/polar/recipe.js'
import {match,plan,check,panelFamilies,validateTag} from '../season7/polar/bench.js'
import {estimate} from '../season7/polar/score.js'

test('Every packaged panel family has a standalone worker tag',()=>{
  for(const k of panelFamilies)validateTag(k+'-sample')
  for(const tag of ['polar-test','sextant-long-3','undertow2-pursuit'])validateTag(tag)
  for(const tag of ['unknown-trial','polar','polar-','polar-../x','gannet-d.js','POLAR-main'])
    assert.throws(()=>validateTag(tag))
})
import {compare} from '../season7/drift/report.js'
import {players,roster} from '../season7/polar/gaps.js'
import {recovery} from '../season7/squint/index.js'
import {verify} from '../season7/wild/wave.js'
import {digest} from '../season7/matched.js'
import {isolate} from '../season7/cloud/isolated.js'
import {readFileSync} from 'node:fs'

test('frozen Polar roster and matchup partitions have independent, paired starts',()=>{
  assert.deepEqual(read('models/polar.json'),Polar)
  assert.equal(digest(Polar),'55240937db6c6ed2ff353188e45594af0fb5a8f94b0dd130ee75f02ea444636d')
  assert.equal(digest(main),'3cf83f55783832c41ded372dda772900c8ea88d81f63b3bcc0b866f318b107c9')
  assert.equal(plan(main).length,10240)
  assert.deepEqual(parts(main).flatMap(plan),plan(main))
  assert.equal(new Set(plan(main).map(q=>q.seed)).size,5120)
  assert.throws(()=>plan({...main,seed:150000000}))
  assert.throws(()=>plan({...main,players:{Aurora,Polar:Aurora}}))
  assert.throws(()=>plan({...main,conditions:['center','center']}))
  assert.ok(verify(read('season7/wild/first-wave.json')))
})

test('class balance does not overcount two pilots from one class or unpaired seats',()=>{
  const rows=[0,1,2].flatMap(j=>[0,1].map(seat=>({seed:j,seat,condition:'center',enemy:String(j),
    tank:j<2?42:52,result:j<2?1:-1})))
  assert.equal(estimate(rows).mean,.5)
  assert.equal(estimate(rows,null,false).mean,2/3)
  assert.equal(estimate(rows,rows.map(g=>({...g,result:0}))).mean,0)
  assert.throws(()=>estimate(rows.slice(1)))
  assert.throws(()=>estimate(rows,rows.toReversed()))
  assert.throws(()=>estimate(rows.concat(rows)))
})
test('pilot controller, transport and result reconstruction agree for real small games',()=>{
  const spec={...small,bench:{Quay:main.bench.Quay},conditions:['center','sampled','burst']}
  const jobs=plan(spec),records={},usage={jobs:0,ticks:0}
  for(const id in spec.players){
    records[id]=jobs.map(q=>match(spec,q,id))
    usage.jobs+=jobs.length
    for(const row of records[id])usage.ticks+=row[1]
  }
  const out={records,usage,done:true,hash:digest(spec)}
  assert.equal(check(spec,out).Polar.length,6)
  assert.throws(()=>check(spec,{...out,hash:'broken'}))
  usage.ticks++
  assert.throws(()=>check(spec,out))
})
test('a recovery window depends only on past gaps and the measured tradeoff favors retaining the forecast',()=>{
  const gate=recovery({gap:5,wait:20,repeat:2})
  assert.deepEqual([[2,2],[7,5],[9,2],[15,6],[34,1],[35,1]].map(([t,dt])=>gate({t,dt})),
    [false,false,false,true,true,false])
  assert.throws(()=>recovery({gap:1,wait:0}))
  const out=read('season7/polar/gaps.json')
  assert.equal(out.hash,digest({players,roster}))
  assert.equal(out.usage.jobs,1920)
  const groups=compare(out,'Squint')
  assert.deepEqual(groups.all.scores.Squint,[284,94,6])
  assert.ok(groups.all.deltas.Aurora.points.lo>.07)
  assert.ok(groups.all.deltas.Reset.points.lo>0)
  assert.ok(groups.burst.deltas.Aurora.points.lo<0)
  assert.ok(!Polar.squint.recovery)
})
test('the standalone package preserves deployed wrapper order',()=>{
  const src=readFileSync('season4/agents.js','utf8')
  const text=isolate(src)
  assert.doesNotMatch(text,/jetty|riptide/i)
  for(const name of ['bastion','lens','squint','drift','meridian'])assert.ok(text.includes('weights.'+name))
  assert.ok(text.indexOf('weights.drift')<text.indexOf('weights.meridian'))
  assert.equal(isolate(text),text)
  assert.throws(()=>isolate(text,['../outside']))
})
