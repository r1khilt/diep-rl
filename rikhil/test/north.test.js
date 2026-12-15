import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {newcomers,checks,spec,trial,Northstar,Aurora,Intercept} from '../season7/north/recipe.js'
import {digest,design,schedule,replay} from '../season7/matched.js'
import {transitions} from '../season7/duelist/diagnose.js'
import {roster,schema} from '../season7/clash/report.js'
import {createAgent} from '../season4/agents.js'
const board=read('dashboard/s7-clash.json'),repeat=read('season7/clash/repeat.json')

test('Northstar and Aurora use the frozen learned aim and the same timing correction',()=>{
  for(const [name,model] of Object.entries(newcomers)){
    assert.deepEqual(read('models/'+name.toLowerCase()+'.json'),model)
    assert.equal(typeof createAgent(model,3000),'function')
    assert.deepEqual(model.drift,read('season7/drift/coastline.json').drift)
    assert.equal(roster[name],model)
  }
  assert.deepEqual(Northstar.intercept,Intercept.intercept)
  assert.deepEqual(Aurora.meridian.intercept,Intercept.intercept)
  assert.deepEqual(Aurora.meridian.adapt,{spin:1})
  assert.equal(Aurora.intercept,undefined)
})

test('Fresh diagnostic uses the same 216 starts across all six contenders',()=>{
  const input=trial(checks),games=schedule(design(spec))
  assert.equal(Object.keys(input.players).length,6)
  assert.deepEqual(input.bench,spec.bench)
  assert.deepEqual(input.modes,spec.modes)
  assert.equal(games.length,5184)
  assert.equal(new Set(games.map(r=>r.seed)).size,216)
  assert.equal(new Set(games.map(r=>[r.seed,r.seat,r.enemy].join('/'))).size,5184)
})

test('All five paired comparisons are reproducible, with no score effect outside the intended cases',()=>{
  const scores=id=>replay(schema,board.reports[id].outcomes)
  for(const [id,base] of [['Intercept','Tidal'],['Northstar','Intercept'],['Aurora','Intercept'],
    ['Aurora','Northstar'],['Aurora','Tidal']]){
    const rows=scores(id),reference=scores(base)
    const {changed,rivals,modes,...paired}=board.changes[id+'-'+base]
    assert.deepEqual(paired,transitions(rows,reference,schema.seed))
    const edits=rows.filter((g,i)=>g.result!==reference[i].result)
    assert.ok(edits.length>0&&edits.length<=changed)
    assert.ok(edits.every(g=>board.classes[g.enemy]==='Spread Shot'))
    if(id==='Northstar')assert.ok(edits.every(g=>g.condition==='lag'))
    if(base==='Northstar')assert.ok(edits.every(g=>g.condition==='physics'))
  }
  assert.ok(board.changes['Aurora-Intercept'].points.lo<0)
  assert.ok(board.changes['Aurora-Intercept'].points.hi>0)
})

test('Platform repeats use exactly the same schedules and frozen policies',()=>{
  assert.deepEqual(repeat.schema,schema)
  const actor=replay(schema,board.reports.Intercept.outcomes)
  for(const id of ['Tidal','Beacon']){
    const q=repeat[id]
    assert.equal(repeat.hashes[id],digest(roster[id]))
    assert.deepEqual(q[id==='Tidal'?'mac':'linux'].outcomes,board.reports[id].outcomes)
    const mac=replay(schema,q.mac.outcomes),linux=replay(schema,q.linux.outcomes)
    assert.deepEqual(q.delta,transitions(mac,linux,schema.seed))
    assert.equal(q.outcomes,mac.filter((g,i)=>g.result!==linux[i].result).length)
    assert.deepEqual(repeat.mac['vs'+id],transitions(actor,mac,schema.seed))
    assert.equal(q.lengths,q.changed.filter(row=>row.mac[1]!==row.linux[1]).length)
    for(const row of q.changed){
      assert.equal(row.mac[0],mac[row.i].result)
      assert.equal(row.linux[0],linux[row.i].result)
    }
  }
  assert.equal(repeat.hashes.Intercept,digest(Intercept))
})
