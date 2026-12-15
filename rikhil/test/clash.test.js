import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {schema,classes,roster,macro} from '../season7/clash/report.js'
import {replay,digest} from '../season7/matched.js'
import {interval} from '../season7/stats.js'
import {duel} from '../season6/duel.js'
import {rivals} from '../season7/clash/recipe.js'
import {job} from '../season7/league.js'
const data=read('dashboard/s7-clash.json')

test('Every published entrant retains all 4,000 outcomes and its original model',()=>{
  assert.deepEqual(Object.keys(data.reports),Object.keys(roster))
  assert.deepEqual(classes,data.classes)
  assert.equal(new Set(Object.values(classes)).size,8)
  const games={}
  for(const [id,r] of Object.entries(data.reports)){
    assert.equal(r.hash,digest(roster[id]))
    const g=games[id]=replay(schema,r.outcomes)
    assert.equal(g.length,4000)
    assert.deepEqual(macro(g),r.macro)
    assert.equal(r.records.length,100)
    assert.deepEqual(interval(g),r.score)
    assert.deepEqual(interval(g,games.Kestrel),r.delta.points)
    for(const [i,[enemy,mode,w,l,d]] of r.records.entries()){
      const cell=g.slice(i*40,i*40+40)
      assert.ok(cell.every(q=>q.enemy===enemy&&q.condition===mode))
      assert.deepEqual([w,l,d],[1,-1,0].map(v=>cell.filter(q=>q.result===v).length))
    }
  }
  const gain=data.changes['Tidal-Helm']
  assert.deepEqual(gain.points,interval(games.Tidal,games.Helm,4000,schema.seed))
  assert.equal(gain.points.mean,.022)
  assert.equal(data.reports.Tidal.l,309)
  assert.deepEqual(data.changes['Tidal-Ribbon'].rivals,['Citadel','Formation','Forge'])
})

test('League clips include a loss, a draw and a win and agree with the results',()=>{
  assert.deepEqual(new Set(data.clips.map(g=>g.result)),new Set([-1,0,1]))
  for(const c of data.clips){
    assert.equal(c.trace[0][0],0)
    assert.equal(c.trace.at(-1)[0],c.ticks)
    const g=replay(schema,data.reports[c.a].outcomes)
      .find(x=>x.enemy===c.b&&x.condition===c.condition&&x.seed===c.seed&&x.seat===c.seat)
    assert.equal(g.result,c.result)
  }
  const c=data.clips[0]
  const q=duel(job(roster[c.a],rivals[c.b],c.seed,c.seat,c.condition))
  assert.deepEqual([q.ticks,q.result],[c.ticks,c.result])
})

test('Local replays of full-cadence platform discrepancies shared complete traces',()=>{
  const {rows}=read('season7/clash/platform.json')
  assert.equal(rows.length,7)
  for(const q of rows){
    assert.equal(q.sameTrace,true)
    assert.deepEqual(q.replay,q.swell)
    assert.deepEqual(q.compared,q.swell)
    assert.equal(q.original.result,0)
    assert.equal(q.original.result,q.replay.result)
    assert.equal(q.original.ticks,1500)
  }
})

test('Beacon gains are paired by whole layout and recover the original score changes',()=>{
  const a=data.reports.Beacon,b=data.reports.Tidal
  const check=data.changes['Beacon-Tidal']
  assert.deepEqual([a.w,a.l,a.d],[3440,301,259])
  assert.deepEqual(check.points,interval(replay(schema,a.outcomes),replay(schema,b.outcomes),4000,schema.seed))
  assert.equal(check.points.starts,100)
  assert.deepEqual(check.table,[[3118,56,89],[195,172,61],[127,31,151]])
  assert.equal(check.table.flat().reduce((s,g)=>s+g),4000)
  assert.ok(check.points.lo>0&&check.losses.lo<0&&check.losses.hi>0)
})
