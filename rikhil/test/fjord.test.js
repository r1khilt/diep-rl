import {readStudies} from '../season7/catalog.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {schedule,verify,hydrate} from '../season7/tandem/collect.js'
import {group,play} from '../season7/tandem/game.js'
import {match} from '../season7/polar/bench.js'
import {labels,route,decide} from '../season7/fjord/index.js'
import {config,stages,router} from '../season7/fjord/recipe.js'
import {enumerate,paths} from '../season7/fjord/tree.js'
import {summary,packet} from '../season7/fjord/data.js'
import {verify as verifyNet,controllers,path,variants} from '../season7/fjord/archive.js'
import {select,bestPair} from '../season7/fjord/evaluate.js'
import {sheets,restore} from '../season7/fjord/portable.js'

test('All Fjord decisions see their own causal inputs on both seats',()=>{
  const c=config('smoke'),data=packet('smoke')
  const tasks=schedule(c)
  assert.equal(verify(c,data).jobs,14)
  assert.deepEqual(tasks.map(q=>q.seat),[0,1])
  for(const [i,t] of tasks.entries()){
    const actual=group(c,t),expected=data.records[i]
    assert.deepEqual(actual,expected)
    const [result,ticks,,hp0,hp1]=match({...c,players:{Rapid:c.pilot}},t,'Rapid')
    assert.deepEqual([result,ticks],actual.rows[0].slice(0,2))
    assert.ok(hp0>=0&&hp1>=0)
    assert.equal(paths(actual).length,3)
  }
  const q=data.records[1]
  assert.deepEqual(paths(q),[[0,0,0],[1,2,3],[4,4,4]])
  const bad=structuredClone(data)
  bad.records[1].history[2][0]=12
  assert.throws(()=>verify(c,bad))
  bad.records[1].history[2][0]=380
  bad.records[1].rows.pop()
  assert.throws(()=>verify(c,bad))
})
test('A changed action can never alter a previous observation',()=>{
  const observation=[60,['a']]
  const first=enumerate(()=>({history:[],row:[1,30,400]}))
  assert.deepEqual(first,{history:[],rows:[[1,30,400]]})
  assert.deepEqual(paths(first),[[0,0,0],[0,0,0],[0,0,0]])
  assert.throws(()=>enumerate(([a,b])=>({history:[[60,[a]]],row:[1,100,400]})))
  assert.throws(()=>enumerate(([a,b])=>({history:[observation,[250,[b]]],row:[1,400,400]})))
  assert.equal(decide({fixed:[2,0]},1,[],1),0)
  assert.equal(decide({keep:true},1,[],2),2)
  assert.equal(decide({late:true},0,[],1),0)
})
test('Recipes keep whole mirrored starts and partitions disjoint across package boundaries',()=>{
  const used=new Set()
  assert.equal(labels.length,3)
  for(const [stage,{parts,bench,n,conditions}] of Object.entries(stages)){
    const c=config(stage)
    const {pilot,router,bench:bank,...rest}=c
    assert.deepEqual(hydrate({...rest,hash:digest(c)},{pilot,router,bench:bank}),c)
    let count=0
    for(let i=0;i<parts;i++){
      const tasks=schedule(config(stage,i))
      for(let j=0;j<tasks.length;j+=2){
        const q=tasks[j]
        assert.ok(q.seed>=2120000000&&q.seed<2129000000&&!used.has(q.seed))
        assert.equal(q.seat,0)
        assert.deepEqual({...q,seat:1},tasks[j+1])
        used.add(q.seed)
        count++
      }
    }
    assert.equal(count,n*conditions.length*Object.keys(bench).length)
  }
  const c=config('train')
  assert.throws(()=>schedule({...c,seed:1800000000}))
  assert.throws(()=>schedule({...c,conditions:['half']}))
  assert.throws(()=>route(route(c.pilot,router),router))
})
test('Each architecture trained on the same counterfactual tree and exports both stages',()=>{
  const q=packet('pilot'),c=config('pilot')
  const totals=summary(c,q)
  assert.deepEqual([totals.jobs,totals.ticks,totals.openings,totals.late,totals.changed,totals.lateChanged],
    [864,729550,96,288,22,31])
  let before
  for(const variant of variants){
    const packet=read(path('pilot',variant))
    const {manifest}=packet
    if(before)assert.deepEqual(manifest,before)
    before=manifest
    assert.deepEqual(manifest.shards[0].points,totals.points)
    assert.equal(manifest.shards[0].sha256,digest(q))
    const result=verifyNet('pilot',variant,packet)
    assert.equal(result.probes,80)
    assert.ok(result.error<.00001)
    const [i,j]=bestPair(packet)
    assert.equal(totals.points[3*i+j],Math.max(...totals.points))
    packet.fits[0].models.late.probes[0].values[1]++
    assert.throws(()=>verifyNet('pilot',variant,packet))
  }
})
test('Online execution agrees with selecting stored leaves using only visited prefixes',()=>{
  const c=config('pilot'),data=packet('pilot'),tasks=schedule(c)
  const rules=controllers('pilot')
  for(const [j,k] of ['Fitted','Commit','Joint','Late'].entries()){
    const p=rules[k],actor=route(c.pilot,p)
    const i=data.records.findIndex((r,i)=>i%2===j%2&&select(p,r).i!==0)
    assert.ok(i>=0)
    const r=data.records[i],task=tasks[i]
    const {i:leaf,a,b}=select(p,r)
    const recorded=play(c,task,[a,b??0])
    assert.deepEqual(recorded.row,r.rows[leaf])
    const live=match({...c,players:{Actor:actor}},task,'Actor')
    assert.deepEqual(live.slice(0,2),r.rows[leaf].slice(0,2))
    const copy=structuredClone(r)
    for(let h=0;h<3;h++)if(h!==a)copy.history[h+1]=[256,['not an input']]
    assert.deepEqual(select(p,copy),{i:leaf,a,b})
  }
})

test('All 33 rules share 96 openings and the dashboard retains both seats',async()=>{
  const {compare}=await import('../season7/fjord/evaluate.js')
  const {score}=await import('../dashboard/study-score.js')
  const panel=readStudies().fjorddev
  const {spec,games,hist,usage,step,picked}=compare('dev')
  assert.equal(picked,'Wide')
  assert.equal(step,12)
  assert.equal(panel.hash,digest(spec))
  assert.deepEqual(usage,{jobs:860,ticks:932914})
  assert.equal(Object.keys(games).length,33)
  for(const [id,rows] of Object.entries(games)){
    const measured=score(panel,id,id==='Rapid5'?'Fitted':'Rapid5',{},0)
    assert.equal(measured.starts,48)
    assert.ok(Math.abs(measured.av-rows.reduce((p,r)=>p+(1+r.result)/2,0)/rows.length)<1e-10)
    assert.equal(hist[id].early.reduce((x,y)=>x+y),96)
  }
  assert.equal(hist.Fitted.switches,60)
  assert.deepEqual(score(panel,'Fitted','Rapid5').after,[2,91,3])
  assert.deepEqual(score(panel,'Fitted','Rapid5').base,[4,87,5])
  const cost=read('season7/fjord/pilot-cost.json')
  assert.equal(cost.choice.n,382)
  assert.equal(cost.main.frames,7200)
  for(const x of [...Object.values(cost.choice.results),...Object.values(cost.main.results)]){
    assert.equal(x.medianCPU,x.cpu.toSorted((a,b)=>a-b)[2])
    assert.ok(x.p99>=x.p95&&x.p95>=x.medianWall&&x.medianWall>0)
  }
})

test('Scaled Fjord fits share all 16 shards and recover their PyTorch outputs',()=>{
  const pilot=read(path('train','both'))
  assert.equal(pilot.manifest.shards.length,16)
  assert.deepEqual(pilot.manifest.counts,{jobs:57556,ticks:76095482,decisions:6396,openings:6400,
    late:19182,changed:2530,lateChanged:3607})
  assert.deepEqual(bestPair(pilot),[0,0])
  for(const id of variants){
    const p=read(path('train',id))
    assert.deepEqual(p.manifest,pilot.manifest)
    const out=verifyNet('train',id,p)
    assert.equal(out.probes,80)
    assert.ok(out.error<.000001)
  }
  const cost=read('season7/fjord/train-cost.json')
  assert.equal(cost.choice.n,382)
  assert.equal(cost.main.frames,7200)
  assert.deepEqual(Object.keys(cost.choice.results),variants)
  for(const q of [...Object.values(cost.choice.results),...Object.values(cost.main.results)])
    assert.ok(q.p99>=q.p95&&q.p95>=q.medianWall&&q.medianCPU>0)
})

test('Scaled Fjord counts actual continuations once and reproduces changed decisions from both seats',()=>{
  const expected={check:17264,hold:17268,adapt:15000}
  for(const key of sheets){
    const {spec,games,usage,picked,step}=restore(key)
    assert.equal(usage.jobs,expected[key])
    assert.equal(picked,'Rapid5')
    assert.equal(step,Object.keys(spec.bench).length*spec.conditions.length)
    assert.equal(Object.keys(games).length,33)
    assert.equal(games.Fitted.length,step*spec.n*2)
    for(const id of ['Fitted','Joint']){
      const rows=games[id]
      const n=rows.findIndex((g,i)=>g.result!==games.Rapid5[i].result)
      assert.ok(n>=0)
      for(const i of [n&~1,n|1]){
        const r=rows[i]
        assert.equal(r.seat,i%2)
        assert.deepEqual(match(spec,r,id).slice(0,2),[r.result,r.ticks])
      }
    }
  }
})

test('Portable Fjord results reject corrupt identities, costs, leaf indices and branch sizes',()=>{
  const sheet=read('season7/fjord/check-sheet.json')
  for(const edit of [p=>p.usage.jobs++,p=>p.leaves[0][1].pop(),p=>p.hash='',
    p=>p.selection.Commit=p.selection.Commit.slice(1),p=>p.shards[1]=p.shards[0],
    p=>p.selection.Rapid5='1'+p.selection.Rapid5.slice(1)]){
    const changed=structuredClone(sheet)
    edit(changed)
    assert.throws(()=>restore('check',changed))
  }
})
