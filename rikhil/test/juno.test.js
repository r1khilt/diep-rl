import assert from 'node:assert/strict'
import test from 'node:test'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {focus} from '../season7/zenith/recipe.js'
import {names,playable} from '../season7/juno/playable.js'
import {panels,lineup} from '../season7/juno/recipe.js'

test('Juno deploys a fixed build and the same learned pilot across schedules',()=>{
  assert.throws(()=>playable('__proto__',read))
  for(const id of names){
    const q=playable(id,read)
    assert.equal(digest(q),digest(lineup[id]))
    assert.deepEqual(q.build,{tank:42,stats:[0,7,7,7,2,6,4,0]})
    assert.equal(typeof createAgent(q,3000),'function')
  }
  const used=new Set()
  for(const p of Object.values(panels)){
    const jobs=plan(p)
    for(let j=0;j<jobs.length;j+=2){
      const q=jobs[j]
      assert.equal(q.seat,0)
      assert.deepEqual(jobs[j+1],{...q,seat:1})
      assert.ok(q.seed>=2009600000&&q.seed<2009780000&&!used.has(q.seed))
      used.add(q.seed)
    }
  }
})
test('Juno leaves other opponents alone on common replays and resets between games',()=>{
  const tape=streams(['Strand','Factory','Triplet','Overlord'],2009782000,focus,focus.HeliosPress,['arena','lag5','burst'])
  for(const {side,frames} of tape){
    const plain=createAgent(focus.HeliosPress,side),combined=createAgent(lineup.Juno,side)
    const late=createAgent(lineup.JunoLate,side)
    for(const f of frames){
      const expected=plain(f)
      assert.deepEqual(combined(f),expected)
      assert.deepEqual(combined(f),expected)
      assert.deepEqual(late(f),expected)
    }
  }
})
test('Both seats of changed Juno games reproduce and draw conversions balance exactly',()=>{
  for(const key of ['components','heavy']){
    const spec=panels[key],packet=read('season7/juno/'+key+'.json'),rows=check(spec,packet)
    const id=key==='components'?'Juno':'JunoLate'
    const changed=rows[id].findIndex((r,j)=>r.result!==rows.HeliosPress[j].result)
    assert.ok(changed>=0)
    for(const j of [changed&~1,changed|1])assert.deepEqual(match(spec,rows[id][j],id),packet.records[id][j])
    const tally=(a,b)=>rows[id].filter((r,j)=>r.result===b&&rows.HeliosPress[j].result===a).length
    if(key==='heavy')assert.deepEqual([tally(0,1),tally(0,-1),tally(1,0),tally(1,-1),tally(-1,1)],[15,1,2,2,2])
    else assert.equal(rows.Juno.filter(q=>q.result>0).length,114)
  }
})
