import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {history,horizons,odd,projected,width} from '../season7/monsoon/motion.js'
import {features} from '../season7/monsoon/features.js'
import {compile,vector,forecast} from '../season7/monsoon/index.js'
import {panels as records,record,validate} from '../season7/monsoon/collect.js'
import {audit,panels,players} from '../season7/monsoon/experiment.js'
import {panels as next} from '../season7/monsoon/factorial.js'
import {exact,monsoon} from '../season7/monsoon/playable.js'

const fit=()=>read('season7/monsoon/fit.json')
const positions=Array.from({length:60},(_,i)=>[2*i,i,6-i,402-i,2*i+4])
test('Monsoon projects only the delivered camera and keeps its labels out of its features',()=>{
  const body={color:15,radius:34,sides:1,x:15,y:32}
  const f={tick:2,gridX:45,gridY:16,hiddenOpponentXY:[10,10],entities:[
    {...body,self:true,x:199},{...body,radius:10,x:222},body]}
  assert.deepEqual(projected(f),[2,45,16,15,32])
  const rows=structuredClone(positions),a=features(4200,rows)
  rows[20][4]+=20
  const b=features(4200,rows)
  assert.deepEqual(a[0].slice(0,width),b[0].slice(0,width))
  assert.notDeepEqual(a[0].slice(width),b[0].slice(width))
  const track=history(4200)
  const q=rows.slice(0,19).map(track).at(-1)
  assert.deepEqual(a[0].slice(0,width),q.X)
  assert.throws(()=>track(rows[18]))
  rows[22].length=3
  assert.deepEqual(features(4200,rows)[0].slice(width+3,width+6),[0,0,0])
})
test('The lateral channels and only those channels reflect with the camera',()=>{
  const a=history(4200),b=history(4200)
  for(const [t,x,y,u,v] of positions){
    const p=a([t,x,y,u,v]),q=b([t,x,-y,u,-v])
    for(const [i,n] of p.X.entries()){
      assert.ok(Math.abs(n*(odd.includes(i)?-1:1)-q.X[i])<1e-10)
    }
  }
})
test('Motion inference agrees with both PyTorch models and uses the declared history',()=>{
  const p=fit(),{worst,checks,nets}=audit(p)
  assert.ok(worst<2e-6)
  assert.equal(checks,52)
  const x=p.probes[2].x,other=x.slice().fill(.67,13)
  assert.deepEqual(compile(nets.short)(x),compile(nets.short)(other))
  assert.notDeepEqual(compile(nets.long)(x),compile(nets.long)(other))
  const fresh=p.reports.fresh
  assert.ok(fresh.long.lateral[5]<fresh.short.lateral[5])
  assert.ok(fresh.short.lateral[5]<fresh.constant.lateral[5])
  assert.equal(p.meta.parts.train.n,142939)
  p.probes[0].y[5]++
  assert.throws(()=>audit(p))
  const invalid=structuredClone(nets.short)
  invalid.models[0][1].w.pop()
  assert.throws(()=>compile(invalid))
  assert.throws(()=>forecast({blend:2},4200))
  assert.throws(()=>createAgent({...players.Locked,petrel:'Later'},4200))
})
test('Forecast interpolation operates in world coordinates with bounded horizons',()=>{
  const q={nx:0,ny:1,a:15,b:13}
  const pred=horizons.flatMap(()=>[.5,.25])
  for(const h of [0,3,7.5,28,56,72]){
    const t=Math.min(h,56)
    assert.deepEqual(vector(q,pred,h),{x:15-2*t,y:13+4*t})
  }
  const m=forecast(players.Locked.monsoon,4200)
  assert.equal(m.proposal(2),undefined)
  assert.equal(m.proposal(3).project,null)
  for(const [tick,gridX,gridY,x,y] of positions)m.observe({tick,gridX,gridY,
    entities:[{x,y,color:15,sides:1,radius:34}]})
  const p=m.proposal(7)
  assert.ok(p.exact&&p.shift&&p.project)
  assert.deepEqual(p.project(18,{x:0,y:0}),p.project(18,{x:5,y:6}))
  m.observe({tick:120,gridX:1,gridY:1,entities:[]})
  assert.equal(m.proposal(7).project,null)
})
test('Monsoon training, diagnostics, matched comparisons and transfer have no shared layout seeds',()=>{
  const used=new Set()
  for(const c of [...Object.values(records),...Object.values(panels),...Object.values(next)]){
    for(const q of plan(c))if(!q.seat){
      assert.ok(q.seed>=1794000000&&q.seed<1794500000&&!used.has(q.seed))
      used.add(q.seed)
    }
  }
  const c=records.val,jobs=plan(c),rows=[]
  for(const job of jobs.slice(0,2)){
    const q=record(c,job)
    assert.deepEqual(q.outcome,match(c,job,'Cirrus'))
    rows.push(q)
  }
  const packet={rows,hash:digest(c)}
  assert.equal(validate('val',packet,true).jobs,2)
  rows[0].obs[1][0]++
  assert.throws(()=>validate('val',packet,true))
})
test('Replays of both seats reproduce the first high-latency improvements',()=>{
  const c=panels.first,p=read('season7/monsoon/first.json'),g=check(c,p)
  assert.equal(g.Cirrus.filter(t=>t.result===1).length,57)
  assert.equal(g.Locked.filter(t=>t.result===1).length,76)
  for(const seat of [0,1]){
    const i=g.Locked.findIndex((q,j)=>q.seat===seat&&q.result===1&&g.Cirrus[j].result<0)
    assert.ok(i>=0)
    for(const id of ['Locked','Exact','Cirrus'])assert.deepEqual(match(c,g.Locked[i],id),p.records[id][i])
  }
})
test('The CLI reproduces the reported delayed examples with identical opponent configurations',()=>{
  const c=panels.replay,g=check(c,read('season7/monsoon/replay.json'))
  for(const [seed,seat] of [[1794200036,0],[1794200008,1]]){
    for(const id of ['Cirrus','Exact','Monsoon']){
      const r=g[id].find(q=>q.seed===seed&&q.seat===seat)
      const text=execFileSync(process.execPath,['season6/play.js',String(seed),r.enemy,r.condition,String(seat),'60',id],{encoding:'utf8'})
      assert.ok(text.includes(String(r.ticks/25)+' s'))
      assert.ok(text.includes((r.result===1?'First':'Second')+' player won'))
    }
  }
})
test('The factorial panel separates timing, displacement and both learned forecasts',()=>{
  const c=next.matched,p=read('season7/monsoon/matched.json'),r=check(c,p)
  assert.equal(p.usage.jobs,3360)
  assert.deepEqual(c.players.Locked,players.Locked)
  assert.deepEqual(c.players.Exact,players.Exact)
  const points=k=>r[k].reduce((a,g)=>a+1+g.result,0)/2
  assert.deepEqual(['Cirrus','Exact','Adjust','Brief','Learned','AdjustBrief','Locked'].map(points),
    [353.5,454,467,467,464,465,464.5])
})
test('The deployed controllers exactly match the odd-delay tests and preserve the other feeds',()=>{
  const pilot=read('models/vortex.json')
  assert.deepEqual(exact(pilot),players.Exact)
  assert.deepEqual(monsoon(pilot,fit()),players.Locked)
  assert.throws(()=>monsoon(pilot,{}))
  const cost=read('season7/monsoon/cost.json')
  assert.equal(cost.frames,4860)
  assert.deepEqual(Object.keys(cost.results),Object.keys(players))
  for(const data of Object.values(cost.results)){
    assert.equal(data.cpu.length,7)
    assert.ok(data.p95>=data.medianWall&&data.medianCPU>0)
  }
  const control=read('season7/monsoon/control.json')
  check(panels.control,control)
  for(const r of Object.values(control.records))assert.deepEqual(r,control.records.Cirrus)
  for(const [k,wins] of [['transfer',630],['outside',525]]){
    const c=panels[k],p=read('season7/monsoon/'+k+'.json'),g=check(c,p)
    assert.equal(g.Locked.filter(r=>r.result>0).length,wins)
    assert.equal(g.Locked.length,640)
    for(const seat of [0,1]){
      const changed=g.Locked.map((r,i)=>r.seat===seat&&r.result!==g.Exact[i].result)
      const counts=k==='transfer'?[11,12]:[0,2]
      assert.equal(changed.filter(Boolean).length,counts[seat])
      // On the first seat of the outside panel only the duration changed.
      const i=counts[seat]?changed.indexOf(true):g.Locked.findIndex((r,i)=>r.seat===seat&&r.ticks!==g.Exact[i].ticks)
      assert.ok(i>=0)
      for(const id of ['Locked','Exact'])assert.deepEqual(match(c,g.Locked[i],id),p.records[id][i])
    }
  }
})
