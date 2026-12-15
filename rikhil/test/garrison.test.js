import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {lineage,sameLineage} from '../season7/garrison/lineage.js'
import {expand,packGames,panels,schedule} from '../season7/garrison/ledger.js'
import {duel,plan} from '../season7/garrison/challenge.js'
import {historyReport,freshReport,confirmationReport} from '../season7/garrison/report.js'

const ledger=read('season7/garrison/ledger.json')
test('Garrison reconstructs both cutoffs, the winning Factory and all 48 generations',()=>{
  const {jobs,ticks,screened,finalists,players}=lineage(ledger.history)
  assert.deepEqual([jobs,ticks,screened,finalists],[151872,44897175,2688,616])
  const model=read('season7/garrison/local.json')
  sameLineage(players.Champion,model)
  assert.deepEqual(model.build.stats,[0,7,7,7,6,4,2,0])
  assert.equal(model.formation.steer,false)
  assert.notEqual(model.formation.cursor,false)
  const broken=structuredClone(ledger.history)
  broken[1][1][0][0]=broken[1][1][1][0]
  assert.throws(()=>lineage(broken))
  assert.throws(()=>sameLineage({a:1},{a:1.01}))
})
test('Garrison checks seed blocks, compact outcomes, physical pairing and missing games',()=>{
  const jobs=schedule(panels.secondary)
  const games=expand(jobs,ledger.secondary[0])
  assert.equal(new Set(games.map(g=>g.seed)).size,16)
  const rows=games.map(g=>({...g,side:6000,starts:[[1,2],[-1,-2]]}))
  const data={games:[rows],players:{Citadel:{}},usage:{jobs:448,ticks:183076}}
  assert.deepEqual(packGames(data,jobs,true),[ledger.secondary[0]])
  rows.at(-1).starts[0][0]=2
  assert.throws(()=>packGames(data,jobs,true))
  assert.throws(()=>expand(jobs,ledger.secondary[0].slice(1)))
  for(const triple of [[1,2250,1],[0,5,0],[0,2200,1],[0,2252,0]])
    assert.throws(()=>expand([jobs[0]],[triple]))
  assert.deepEqual(Object.keys(ledger),['hashes','history','selection','primary','secondary'])
  for(const key of ['selection','primary','secondary'])
    assert.ok(ledger[key].flat().every(r=>r.length===3&&r.every(Number.isInteger)))
})
test('Garrison preserves held-out gains without counting repeated cameras as independent',()=>{
  const {choice,primary,secondary}=historyReport(ledger)
  assert.deepEqual(choice.slice(0,2).map(r=>r.id),['Champion','Alt1'])
  assert.ok(choice[1].winnerMinus.lo<0&&choice[1].winnerMinus.hi>0)
  for(const [q,n,k] of [[primary,60,240],[secondary,16,128]]){
    assert.equal(q.All.delta.starts,n)
    assert.deepEqual(q.duplicates['Kestrel/Pulse'],[k,k])
    assert.ok(q.OtherFive.delta.lo>0&&q.Snare.delta.hi<0)
  }
  assert.equal(primary.All.delta.mean,113/840)
  assert.equal(secondary.All.delta.mean,49.5/448)
})
test('Garrison challenge uses distinct starts, capped legal games and registered controllers',()=>{
  const jobs=plan(),check=plan(true),fresh=read('season7/garrison/fresh.json')
  assert.deepEqual([jobs.length,check.length],[2016,3840])
  const all=[...jobs,...check]
  assert.equal(new Set(all.map(g=>g.seed)).size,48+48+192)
  assert.ok(all.every(g=>g.seed>=1330000000&&g.seed<1340000000))
  for(const i of [0,33,66,289,945,1392,1488])assert.deepEqual(duel(jobs[i]),fresh[i])
  const q=freshReport(fresh)
  assert.equal(q.ticks,714187)
  assert.equal(q.direct['Scaled/Quay'].All.w,85)
  assert.deepEqual(q.scaledOverlap['Quay/Pincer'],[96,96])
  assert.deepEqual(q.duplicates['Aurora/Northstar'],[288,288])
  assert.ok(q.field.NoAurora.Scaled.vsQuay.hi<0)
})
test('Garrison follow-up compares only Quay and Pincer on 192 new starts',()=>{
  const triples=read('season7/garrison/confirm.json'),q=confirmationReport(triples)
  assert.equal(q.ticks,1290062)
  assert.equal(q.field.All.delta.starts,192)
  assert.equal(q.field.All.delta.mean,2.5/1920)
  assert.deepEqual(q.byMode.standard['Aurora/Bastion'],[256,256])
  assert.deepEqual(q.byMode.far['Aurora/Kestrel'],[256,256])
  assert.deepEqual(q.byMode.sampled['Aurora/Kestrel'],[256,256])
  assert.equal(q.field.All.Pincer.games,1920)
  assert.equal(q.field.All.Quay.games,1920)
  assert.equal(q.field.Northstar,undefined)
  const jobs=plan(true)
  for(const i of [0,600,2305,3300])assert.deepEqual(duel(jobs[i]),triples[i])
})
