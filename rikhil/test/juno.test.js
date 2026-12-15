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
import {combine,path} from '../season7/juno/away.js'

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
test('Juno Linear and Hidden replay changed outcomes and the timing archive covers every stream',()=>{
  const spec=panels.sight,packet=read('season7/juno/sight.json'),rows=check(spec,packet)
  for(const name of ['JunoLinear','JunoHidden']){
    const i=rows[name].findIndex((g,j)=>g.result!==rows.HeliosPress[j].result)
    assert.ok(i>=0)
    const wins=rows[name].filter(q=>q.result>0).length
    assert.equal(wins,name==='JunoLinear'?248:245)
    for(const j of [i&~1,i|1])assert.deepEqual(match(spec,rows[name][j],name),packet.records[name][j])
  }
  const q=read('season7/juno/cost.json')
  assert.equal(q.frames,13033)
  assert.equal(q.streams.reduce((a,s)=>a+s.n,0),q.frames)
  for(const r of Object.values(q.results))assert.ok(r.cpu.length===5&&r.cpu.every(x=>x>0)&&r.p99>=r.p95)
})
test('Juno changes four of the 48 stock classes and keeps all 44 other terminal records',()=>{
  const q=read('season7/juno/classic.json'),g=check(panels.classic,q)
  const changed=id=>[...new Set(g.Juno.filter((r,j)=>q.records.Juno[j].some((v,i)=>v!==q.records[id][j][i])).map(x=>x.enemy))]
  assert.deepEqual(changed('HeliosPress'),['Trapper','Overtrapper','TriTrapper','AutoTrapper'])
  assert.deepEqual(changed('Zenith'),['AutoTrapper'])
  assert.deepEqual([1,0,-1].map(v=>g.Juno.filter(x=>x.result===v).length),[3608,130,102])
})
test('Juno outcomes stay paired on stock, evolving and generated schedules',()=>{
  for(const [key,counts] of [['open',[4832,134,218]],['league',[3403,332,105]],
    ['altered',[4978,108,98]],['control',[6649,131,132]]]){
    const p=panels[key],packet=read('season7/juno/'+key+'.json')
    const {Juno,HeliosPress}=check(p,packet)
    assert.deepEqual([1,0,-1].map(v=>Juno.filter(x=>x.result===v).length),counts)
    const i=Juno.findIndex((r,j)=>r.result!==HeliosPress[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(p,Juno[j],'Juno'),packet.records.Juno[j])
  }
})
test('The sibling simulator pairs both seats and rejects inconsistent starting layouts',()=>{
  const keys=['HeliosPress','Juno','JunoLate','JunoLinear','JunoHidden']
  for(const mode of ['native','settled']){
    const {games}=combine('trial',mode,keys)
    assert.equal(games.JunoLate.length,80)
    assert.equal(games.JunoLate.filter(g=>g.result>0).length,79)
    assert.equal(games.JunoLate.filter(g=>g.result<0).length,0)
    for(const k of keys)for(let i=0;i<80;i+=2){
      assert.equal(games[k][i].seed,games[k][i+1].seed)
      assert.deepEqual(games[k].slice(i,i+2).map(q=>q.seat),[0,1])
    }
  }
  assert.throws(()=>combine('trial','settled',keys,k=>{
    const q=read(path('trial',k))
    if(k==='JunoLate')q.records[k][0][3]='0123456789abcdef'
    return q
  }))
})
