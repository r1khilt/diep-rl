import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {stress} from '../season7/transfer/stress.js'
import {hash,family} from '../season7/population/population.js'
import {locked,path,schedule} from '../season7/gauntlet/field.js'
import {compact} from '../season7/gauntlet/run.js'
import {expand,groups,report,restore} from '../season7/gauntlet/report.js'
import {assessment,challenge,replication} from '../season7/gauntlet/challenge.js'
import {report as verifyFactory} from '../season7/gauntlet/counters/search.js'

const bank=locked(),jobs=schedule(bank),control=schedule(bank,true)
const raw=read(path+'duels.json')
const controls=read(path+'controls.json')
const dashboard=read('dashboard/gauntlet.json')

test('Gauntlet keeps six classes, the original eight and both seats on identical starts',()=>{
  assert.equal(new Set(Object.values(bank.rivals).map(family)).size,6)
  assert.equal(new Set(Object.values(bank.original).map(family)).size,8)
  assert.equal(jobs.length,768)
  const config=games=>games.map(({seed,seat,mode,map,limit})=>[seed,seat,mode,map,limit])
  assert.deepEqual(config(jobs),config(control))
  assert.equal(new Set(jobs.map(j=>j.seed)).size,192)
  assert.ok(jobs.every(j=>j.seed>=1903000000&&j.seed<1904000000&&j.limit===1500))
  for(let i=0;i<jobs.length;i+=48){
    const cell=jobs.slice(i,i+48),matches=control.slice(i,i+48)
    for(const name of Object.keys(bank.original))assert.equal(matches.filter(j=>j.enemy===name).length,6)
    for(let k=0;k<48;k+=2){
      assert.equal(cell[k].seat,0)
      assert.deepEqual(cell[k],{...cell[k+1],seat:0})
      assert.equal(matches[k].enemy,matches[k+1].enemy)
      if(i%96===0){
        assert.equal(cell[k].mode,'clean')
        const other=jobs[i+k+48]
        assert.notEqual(other.mode,'clean')
        assert.deepEqual(cell[k],{...other,mode:'clean'})
        assert.equal(matches[k].enemy,control[i+k+48].enemy)
      }
    }
  }
})
test('Development screen and Factory search are separate and reproducible',()=>{
  const {outcomes,points,scenarios,opponents}=read(path+'screen.json')
  assert.equal(outcomes.length,576)
  for(const [i] of scenarios.entries())for(const [j,name] of opponents.entries()){
    const k=(i*opponents.length+j)*6
    assert.equal(points[name][i],outcomes.slice(k,k+6).reduce((s,[r])=>s+(1-r)/2,0))
  }
  const archive=read(path+'counters/results.json')
  assert.equal(Object.values(archive).reduce((s,b)=>s+b.games,0),800)
  const delta=verifyFactory(archive)
  assert.equal(delta.starts,30)
  assert.ok(delta.lo<0&&delta.hi>0)
})
test('The dashboard reconstructs from paired outcomes, with mutually exclusive specialty and cross-check scores',()=>{
  assert.deepEqual(report(raw,controls),dashboard)
  assert.equal(dashboard.totalGames,4608)
  const {Original,...gauntlet}=restore(bank,raw)
  const original={Tidal:Original,...restore(bank,controls,true)}
  for(const [id,select] of Object.entries(groups))for(const name of Object.keys(gauntlet)){
    const {mean,lo,hi,starts}=dashboard.intervals[name][id]
    const row=dashboard.standings[id][name]
    for(const [field,table] of Object.entries({original,gauntlet})){
      const rows=table[name],sample=rows.filter(select)
      const {w,l,d,score}=row[field]
      assert.equal(sample.length,w+l+d)
      assert.equal(score,sample.reduce((s,r)=>s+(r.result+1)/2,0)/sample.length)
      assert.equal(sample.length,2*starts)
      assert.equal(new Set(sample.map(r=>r.seed)).size,starts)
      assert.ok(rows.every(r=>groups.all(r)!==groups.cross(r)))
    }
    assert.ok(Math.abs(mean-(row.gauntlet.score-row.original.score))<1e-10)
    assert.ok(lo<=mean&&mean<=hi)
  }
})
test('Changed policies, missing pairs, foreign schedules, shifted rows and invalid scores fail',()=>{
  const changed=structuredClone(bank.manifest)
  changed.rivals[0][1]=hash({})
  assert.throws(()=>locked(changed))
  const tamper=structuredClone(raw)
  tamper.outcomes.Pulse[0][0]=5
  assert.throws(()=>restore(bank,tamper),/Edited/)
  assert.throws(()=>expand(bank,tamper.outcomes.Pulse),/Bad outcome/)
  assert.throws(()=>expand(bank,raw.outcomes.Tidal.slice(1)),/Incomplete/)
  assert.throws(()=>restore(replication(1),raw),/Foreign/)
  assert.throws(()=>compact(jobs.slice(0,2),jobs.slice(0,2).reverse()))
})
test('Selected games reproduce both outcome and duration through the camera simulator',()=>{
  for(const [name,i] of [['Original',299],['Tidal',0],['Squall',627],['Pulse',767]]){
    const base=name==='Original'
    const {seed,seat,map,mode,rival,limit}=(base?control:jobs)[i]
    const {ticks,result}=stress({seed,seat,condition:map,limit,transport:bank.manifest.transport[mode],
      policies:[bank.players[base?'Tidal':name],rival]})
    assert.deepEqual([result,ticks],raw.outcomes[name][i])
  }
})
test('Challengers use disjoint replication panels, with zero paired gap for identical policies',()=>{
  assert.deepEqual(replication(0).manifest,bank.manifest)
  const a=schedule(replication(1)),b=schedule(replication(2))
  assert.ok(a.at(-1).seed<b[0].seed&&jobs.at(-1).seed<a[0].seed)
  assert.ok(schedule(replication(600)).at(-1).seed<1910000000)
  for(const id of [-1,.5,601,NaN])assert.throws(()=>replication(id))
  const output=assessment(bank,raw.outcomes.Tidal,raw.outcomes.Tidal)
  assert.deepEqual(output.scores.all.candidate,dashboard.standings.all.Tidal.gauntlet)
  for(const {mean,lo,hi} of Object.values(output.deltaVsTidal))assert.deepEqual([mean,lo,hi],[0,0,0])
})

test('Challenge compares simultaneous runs and detects reference drift on panel zero',async()=>{
  const recorded=async(players,schedule)=>{
    assert.deepEqual(players,{Tidal:bank.players.Tidal,candidate:bank.players.Squall})
    const replay=name=>schedule.map((job,i)=>{
      const [result,ticks]=raw.outcomes[name][i]
      return {...job,result,ticks}
    })
    return {Tidal:replay('Tidal'),candidate:replay('Squall')}
  }
  const output=await challenge(recorded,bank.players.Squall)
  assert.deepEqual(output.scores.all.candidate,dashboard.standings.all.Squall.gauntlet)
  assert.equal(output.seed,bank.manifest.seed)
  assert.equal(output.deltaVsTidal.normal.mean,0)
  const drift=async(...args)=>{
    const result=await recorded(...args)
    result.Tidal[0].ticks--
    return result
  }
  await assert.rejects(challenge(drift,bank.players.Squall),/replay changed/)
})
