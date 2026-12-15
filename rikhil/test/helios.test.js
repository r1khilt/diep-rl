import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {panels,lineup} from '../season7/helios/recipe.js'
import {names,playable} from '../season7/helios/playable.js'
import {caution} from '../season7/helios/caution.js'
import {gate} from '../season7/selene/watch.js'
import {combine} from '../season7/helios/away.js'

test('Helios exposes legal fixed builds with isolated timing and tactics',()=>{
  assert.deepEqual(Object.keys(lineup),names)
  for(const [id,w] of Object.entries(lineup)){
    assert.deepEqual(playable(id,read),w)
    assert.equal(w.build.stats[4],id.endsWith('Five')?5:2)
    assert.equal(w.build.stats.reduce((a,b)=>a+b,0),33)
    assert.deepEqual(w.pilot.build,w.build)
    assert.equal(typeof createAgent(w,3000),'function')
  }
  assert.throws(()=>playable('constructor',read))
  const a=lineup.Helios,h=a.helios
  for(const rule of [{...h,mirror:'both'},{...h,mirror:'monte'},{...h,aim:'invalid'},
    {...h,opponent:'random'},{...h,net:[]},{...h,rim:1},{...h,gaps:0}])
    assert.throws(()=>createAgent({...a,helios:rule},3000))
  assert.throws(()=>createAgent({...a,pilot:a},3000))
  assert.throws(()=>createAgent({...a,build:lineup.HeliosFive.build},3000))
  assert.throws(()=>createAgent(a,0))
})

test('Helios schedules are disjoint and use both seats of each new layout',()=>{
  const seen=new Set()
  for(const spec of Object.values(panels)){
    const tasks=plan(spec)
    for(let i=0;i<tasks.length;i+=2){
      const row=tasks[i]
      assert.equal(row.seat,0)
      assert.deepEqual(tasks[i+1],{...row,seat:1})
      assert.ok(!seen.has(row.seed)&&row.seed>=2007500000&&row.seed<2007670000)
      seen.add(row.seed)
    }
  }
})

test('Regular timing leaves the original pilot in charge against a non-mirror',()=>{
  const c=panels.cadence,q=read('season7/helios/cadence.json')
  const g=check(c,q)
  assert.deepEqual(q.records.Helios,q.records.Strand)
  assert.deepEqual(q.records.HeliosFive,q.records.Lumen)
  for(const id of ['HeliosAlways','HeliosAlwaysFive']){
    const base=id.endsWith('Five')?'Lumen':'Strand'
    const i=g[id].findIndex((v,j)=>v.result!==g[base][j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g[id][i],id),q.records[id][i])
  }
})

test('The irregular policy replays both seats and does not depend on an undeclared opponent label',()=>{
  const c=panels.aim,q=read('season7/helios/aim.json')
  const g=check(c,q)
  assert.deepEqual(q.records.HeliosSilent,q.records.Aster)
  for(const id of ['Helios','HeliosTree']){
    const i=g[id].findIndex((v,j)=>v.result!==g.Aster[j].result)
    assert.ok(i>=0)
    for(const j of [i&~1,i|1])assert.deepEqual(match(c,g[id][j],id),q.records[id][j])
  }
})

test('Repeated cameras are idempotent and two-tick aim stays separate from irregular aim',()=>{
  const {bench,players}=panels.aim
  const tape=streams(['Hunter','Triplet'],2007690000,bench,players.Aster,['lag7','loss'])
  let changed=0
  for(const {mode,side,frames} of tape){
    const act=createAgent(lineup.HeliosTree,side)
    for(const f of frames){
      const a=act(f)
      assert.deepEqual(act(f),a)
    }
    const trace=act.trace()
    if(mode==='lag7')assert.equal(trace.corrections,0)
    else changed+=trace.corrections
    assert.equal(trace.pressure,0)
  }
  assert.ok(changed>0)
})

test('A partial fan can suspend aim without passing the stricter specialist gate',()=>{
  const b={x:220,y:30,color:15,radius:34,sides:1}
  const observation=(radius,angle=0)=>({x:b.x+64*Math.cos(angle),y:b.y+64*Math.sin(angle),radius,color:15,sides:1})
  const center=observation(14),pair=[observation(10,-Math.PI/12),observation(10,Math.PI/12)]
  const early=caution(),full=gate()
  const one={tick:25,entities:[b,center,...pair]}
  assert.equal(full(one,b),false)
  assert.equal(early(one,b),true)
  assert.equal(early({tick:140,entities:[]},null),true)
  const late=caution()
  assert.equal(late({tick:0,entities:[center]},b),false)
  assert.equal(late({tick:60,entities:pair},b),false)
  assert.equal(late({tick:61,entities:[{...center,color:2}]},b),false)
  assert.equal(late({tick:62,entities:[{...center,self:true}]},b),false)
  assert.equal(late({tick:63,entities:[center]},b),true)
})

test('The early warning preserves outcomes in the other-classes panel',()=>{
  const spec=panels.other,q=read('season7/helios/other.json')
  const g=check(spec,q)
  for(const k of ['','Tree']){
    const a=q.records['Helios'+k],b=q.records['HeliosWatch'+k]
    assert.equal(a.length,216)
    assert.deepEqual(a.map(r=>r[0]),b.map(r=>r[0]))
    assert.equal(a.filter((v,i)=>v.some((x,j)=>x!==b[i][j])).length,k?2:0)
  }
  const key='HeliosWatchTree',i=q.records[key].findIndex((r,i)=>r.some((x,j)=>x!==q.records.HeliosTree[i][j]))
  assert.deepEqual(match(spec,g[key][i],key),q.records[key][i])
})

test('Helios replays the changed and full-rate panels on generated rivals',()=>{
  for(const [key,id] of [['control','HeliosAlways'],['change','Helios']]){
    const spec=panels[key],q=read('season7/helios/'+key+'.json'),g=check(spec,q)
    assert.equal(new Set(g[id].map(r=>r.enemy)).size,48)
    if(key==='control'){
      assert.deepEqual(q.records.Helios,q.records.Strand)
      assert.deepEqual(q.records.HeliosFive,q.records.Lumen)
    }
    const j=g[id].findIndex((r,i)=>r.result!==g.Strand[i].result)
    assert.ok(j>=0)
    for(const i of [j&~1,j|1])assert.deepEqual(match(spec,g[id][i],id),q.records[id][i])
  }
})

test('Helios sibling trial checks starting hashes on both feeds and both seats',()=>{
  const keys=['Strand','HeliosPress','HeliosMonte','Helios','HeliosFive']
  for(const mode of ['native','settled']){
    const {spec,games}=combine('trial',mode,keys)
    assert.equal(Object.keys(spec.bench).length,8)
    for(const id of keys){
      assert.equal(games[id].length,32)
      assert.ok(games[id].every((g,i)=>g.seat===i%2&&g.condition===mode))
    }
  }
  assert.throws(()=>combine('trial','native',keys,k=>{
    const raw=read('season7/helios/trial-'+k.toLowerCase()+'.json')
    if(k==='Helios')for(const row of raw.records[k].slice(0,4))row[3]='0000000000000000'
    return raw
  }))
})

test('Helios compares 48 fixed classes in a second simulator on both feeds',()=>{
  const keys=['Strand','HeliosPress','HeliosMonte','HeliosFive']
  const seen=new Set()
  for(const mode of ['native','settled']){
    const {spec,games}=combine('field',mode,keys)
    assert.equal(Object.keys(spec.bench).length,48)
    for(const key of keys){
      assert.equal(games[key].length,576)
      for(const [i,g] of games[key].entries()){
        assert.equal(g.seat,i%2)
        assert.equal(g.condition,mode)
        seen.add(g.seed)
      }
    }
    assert.equal(games.HeliosPress.filter(r=>r.result<0).length,mode==='native'?25:26)
    assert.equal(games.HeliosPress.filter(r=>r.result>0).length,546)
  }
  assert.equal(seen.size,288)
})
