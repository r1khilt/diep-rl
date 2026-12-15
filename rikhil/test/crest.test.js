import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {compare,name,schedule} from '../season7/atlas/evaluate.js'
import {players,seed,n,limit} from '../season7/crest.js'
import {duel} from '../season6/duel.js'

test('Atlas records regenerate paired scores from every outcome, with equal seats',()=>{
  const {records,rivals,schedule:published}=read('season7/atlas/atlas-first.json')
  assert.deepEqual(published,schedule)
  for(let i=0;i<3;i++){
    const id=name(i),{model,pilot,gain,outcomes,usage,iter}=records[id]
    assert.equal(usage.jobs,192000)
    assert.equal(iter,1500)
    const rows=[]
    for(const [j,panel] of outcomes.entries())for(const [e,values] of panel.entries()){
      assert.equal(values.length,schedule.n*2*schedule.modes.length)
      for(const [k,m] of schedule.modes.entries()){
        const start=k*schedule.n*2
        rows.push({id:j?id+'-base':id,m,enemy:rivals[e],rows:values.slice(start,start+schedule.n*2)
          .map((result,t)=>({condition:m,result,seat:t%2,seed:schedule.seed+k*10000+(t>>1)}))})
      }
    }
    assert.deepEqual(compare({...schedule,rows},id),{model,pilot,gain,outcomes})
    rows[0].rows[0].seat=1
    assert.throws(()=>compare({...schedule,rows},id),/seat/)
  }
})
test('Each complete development row contains its entire paired panel',()=>{
  const s=read('dashboard/s7-crest.json')
  assert.deepEqual([s.seed,s.n,s.limit],[seed,n,limit])
  assert.deepEqual(s.reports.Kestrel.build,players.Kestrel.build.stats.toReversed())
  for(const [id,r] of Object.entries(s.reports)){
    assert.ok(Object.hasOwn(players,id))
    const cells=new Set(),totals=[0,0,0]
    for(const [enemy,mode,...v] of r.records){
      assert.ok(s.modes.includes(mode)&&s.rivals.includes(enemy))
      assert.equal(v.reduce((p,q)=>p+q,0),2*n)
      cells.add([enemy,mode].join('/'))
      v.forEach((x,k)=>{totals[k]+=x})
    }
    assert.equal(cells.size,s.modes.length*s.rivals.length)
    assert.deepEqual(totals,[r.w,r.l,r.d])
    assert.equal((r.w+.5*r.d)/(r.w+r.l+r.d),r.score.mean)
    assert.equal(r.score.starts,n*s.modes.length)
  }
})
test('Published camera replays retain the recorded outcome, duration and full traces',()=>{
  const {bench}=read('season7/recipes/elite.json')
  const {clips}=read('dashboard/s7-crest.json')
  assert.equal(clips.length,6)
  const roster={...players,...bench}
  for(const clip of clips){
    const {a,b,seed,condition,seat,ticks,result,trace}=clip
    const match=duel({policies:[roster[a],roster[b]],seed,condition,seat,limit:ticks,stride:Math.max(1,Math.ceil(ticks/360))})
    assert.deepEqual([match.result,match.ticks],[result,ticks])
    // JSON normalizes negative zero in rounded coordinates.
    assert.deepEqual(JSON.parse(JSON.stringify(match.trace)),trace)
  }
})
