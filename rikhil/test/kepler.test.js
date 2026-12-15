import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {streams} from '../season7/polar/cost.js'
import {camera,observe,width,dim,token,horizons,odd,unroll} from '../season7/kepler/vision.js'
import {encode,label} from '../season7/kepler/features.js'
import {panels as records,record,validate} from '../season7/kepler/collect.js'
import {compile,modes} from '../season7/kepler/network.js'
import {load,audit} from '../season7/kepler/fit.js'
import {predict,equip} from '../season7/kepler/index.js'
import {Kepler,panels,players} from '../season7/kepler/recipe.js'
import {panels as phases,Lunar} from '../season7/kepler/phase.js'
import {Lumen} from '../season7/lumen/recipe.js'
import {Auriga} from '../season7/auriga/recipe.js'

const frame=(t,flip=1,seen=true)=>[t,70+t,flip*(10-t),.9,[
  ...(seen?[[410-2*t,flip*(60+t),34,1,1]]:[]),[300-t,flip*(58+t),10,1,0],
  [390-2*t,flip*(30+t),15,3,1],[460+t,flip*10,14,1,1]
]]
const close=(x,y,eps=1e-9)=>assert.ok(Math.abs(x-y)<eps,x+' differs from '+y)
test('Kepler treats the latest visible frame as the anchor and never reads current commands or a teacher label',()=>{
  const a=observe(4500),b=observe(4500),c=observe(4500)
  for(let t=0;t<96;t+=2){
    const q=a(frame(t)),r=b(frame(t,-1)),v=c([...frame(t),NaN,999,2,3,1])
    assert.equal(q.X.length,width)
    assert.deepEqual(q,v)
    assert.equal(q.reset,(t/2)%unroll===0)
    for(const [i,x] of q.X.entries())close(x*(odd.includes(i)?-1:1),r.X[i])
  }
  const q=a(frame(96,1,false))
  assert.equal(q.age,2)
  assert.equal(q.X[14],0)
  assert.equal(q.a,386)
  assert.equal(a(frame(114,1,false)),undefined)
  assert.ok(a(frame(116)).reset)
  assert.throws(()=>a(frame(116)))
  const raw={tick:0,gridX:70,gridY:10,healthFraction:.9,entities:[
    {self:true,x:0,y:0,color:15,sides:1,radius:34},
    {x:410,y:60,radius:34,sides:1,color:15},{x:-200,y:30,radius:6,sides:1,color:3}]}
  assert.deepEqual(camera(raw),[0,70,10,.9,[[410,60,34,1,1]]])
  const labels=Array.from({length:80},(_,t)=>[0,0,480-t,70])
  const obs=Array.from({length:40},(_,i)=>frame(i*2)),old=encode({labels,obs,side:4500})
  labels[4][2]+=80
  const changed=encode({labels,obs,side:4500})
  assert.deepEqual(old[0][0].slice(0,width),changed[0][0].slice(0,width))
  assert.notDeepEqual(old[0][0].slice(width),changed[0][0].slice(width))
  assert.deepEqual(label(observe(4500)(frame(0)),labels).slice(-3),[0,0,0])
})
test('PyTorch probes match JavaScript over entire GRU sequences for every paired ablation',()=>{
  const result=load(),mixed=load(true)
  assert.equal(result.frames,1000)
  assert.equal(mixed.frames,200)
  assert.ok(result.worst<2e-6&&mixed.worst<2e-6)
  const q=read('season7/kepler/fit.json')
  assert.equal(q.data[0].frames,425592)
  assert.equal(q.diagnostic.frames,63999)
  assert.deepEqual(Object.keys(q.entries),modes)
  for(const [i,model] of q.entries.both.entries()){
    assert.ok(model.report.all.lateral[4]<q.entries.flat[i].report.all.lateral[4])
    assert.ok(model.report.all.lateral[4]<q.entries.memory[i].report.all.lateral[4])
  }
  q.entries.both[0].probes[0].y[0][0]+=1
  assert.throws(()=>audit(q))
})
test('Object order cannot affect pooling. Masked padding contributes no attention and reset clears memory',()=>{
  const {models}=load()
  const x=observe(4500)(frame(2)).X,y=x.slice()
  y.splice(dim,2*token,...x.slice(dim+token,dim+token*2),...x.slice(dim,dim+token))
  y[dim+6*token+3]=1.6
  for(const mode of modes){
    const f=compile(mode,models[mode].models[0]),p=Array.from(f(x,true)),r=Array.from(f(x))
    const v=f(y,true)
    for(const [i,z] of p.entries())close(z,v[i])
    assert.equal(!p.every((value,i)=>value===r[i]),['memory','both'].includes(mode))
  }
  const bad=structuredClone(models.both.models[0])
  bad['memory.weight_hh_l0'][1]=Infinity
  assert.throws(()=>compile('both',bad))
  assert.throws(()=>compile('unknown',bad))
  for(const p of [{rule:{motion:{}}},{rule:{parity:'wrong'}},{risk:-1},{blend:2},{models:[]},{bad:1}])
    assert.throws(()=>createAgent(equip(Auriga,models.both,p),4200))
})
test('Forecast coordinates include the period off camera and clamp at the trained horizon',()=>{
  const q={nx:0,ny:1,age:4,a:21,b:37},y=horizons.flatMap(()=>[.5,.25,.1])
  for(const h of [1,5.5,16,48,73.4,100]){
    const t=Math.min(h,80)+4,p=predict(q,y,h)
    close(p.x,21-2*t);close(p.y,37+4*t);close(p.uncertainty,.8*t)
  }
})
test('Collection manifests verify individual game counts, paired seats, horizons and disjoint layouts',()=>{
  const used=new Set()
  for(const c of [...Object.values(records),...Object.values(panels),...Object.values(phases)]){
    for(const r of plan(c))if(!r.seat){
      assert.ok(!used.has(r.seed)&&r.seed>=1799200000&&r.seed<1799400000)
      used.add(r.seed)
    }
  }
  for(const [key,c] of Object.entries(records)){
    const p=read('season7/kepler/'+key+'-traces.json'),jobs=plan(c)
    assert.equal(p.hash,digest(c))
    assert.equal(p.jobs,jobs.length)
    assert.equal(p.checks.length,Math.ceil(jobs.length/16))
    assert.equal(p.summary.length,p.jobs)
    for(const [index,name] of [[1,'ticks'],[3,'frames'],[4,'visible']])
      assert.equal(p[name],p.summary.reduce((s,v)=>s+v[index],0))
    for(const [i,job] of jobs.slice(0,2).entries()){
      const q=record(c,job)
      assert.deepEqual(q.out,match(c,job,'Lumen'))
      assert.deepEqual(validate(c,job,q),p.summary[i])
    }
  }
})
test('On ordinary and irregular feeds the proposed model leaves the frozen pilot intact',()=>{
  const data=streams(['Hunter'],1799390100,panels.screen.bench,players.Lumen,['center','burst','half','lag8','lag5'])
  for(const {side,frames,mode} of data){
    const act=createAgent(Kepler,side),other=createAgent(Lumen,side),even=createAgent(Lunar,side)
    for(const f of frames){
      const r=act(f),q=other(f),v=even(f)
      assert.equal(act(f),r)
      if(mode!=='lag5')assert.deepEqual(r,q)
      if(!['lag8','half'].includes(mode))assert.deepEqual(v,q)
    }
    if(mode==='lag8')assert.ok(even.report().changes>0)
    if(mode==='lag5')assert.ok(act.report().changes>0)
  }
})

test('CLI and arena reconstruct every trained checkpoint using frozen artifacts only',async()=>{
  const {playable,names}=await import('../season7/kepler/playable.js')
  const {Selene,Layer}=await import('../season7/selene/scale.js')
  const {Mixed,Extended,Solis,Shield}=await import('../season7/kepler/phase.js')
  const {Flat:KeplerFlat,Attention:KeplerAttention,Memory:KeplerMemory,Conservative}=await import('../season7/kepler/recipe.js')
  const q={Kepler,KeplerFlat,KeplerAttention,KeplerMemory,Conservative,Lunar,Mixed,Extended,Solis,Shield,Selene,Layer}
  assert.deepEqual(Object.keys(q),names)
  const onlyFrozen=k=>{
    assert.match(k,/^(models\/vortex|season7\/(swash\/fit|monsoon\/fit|kepler\/(fit|mixed)))\.json$/)
    return read(k)
  }
  for(const [id,v] of Object.entries(q))assert.equal(digest(playable(id,onlyFrozen)),digest(v),id)
  assert.throws(()=>playable('unknown',onlyFrozen))
})
test('Every reported seat is paired and the example Hunter reversal replays with both frozen agents',()=>{
  for(const k of ['screen','blend']){
    const c=panels[k],q=read('season7/kepler/'+k+'.json')
    const games=check(c,q)
    if(k==='screen'){
      assert.equal(games.Kepler.filter(r=>r.result===1).length,132)
      for(const j of [70,71]){
        const job=plan(c)[j]
        for(const id of ['Kepler','Lumen'])assert.deepEqual(match(c,job,id),q.records[id][j])
      }
      assert.equal(games.Kepler[71].ticks,214)
      assert.equal(games.Lumen[71].result,-1)
    }else assert.equal(games.Conservative.filter(r=>r.result===1).length,93)
  }
  const q=read('season7/kepler/diagnostic.json')
  assert.equal(q.source,digest(read('season7/kepler/tune-traces.json')))
  assert.equal(q.stats[32].Kepler.n,46228)
  assert.ok(q.stats[32].Kepler.lateral<q.stats[32].Monsoon.lateral)
})
test('Solis and Shield only intervene on calibrated long even offsets',async()=>{
  const {Solis,Shield}=await import('../season7/kepler/phase.js')
  const data=streams(['Hunter'],1799390200,panels.screen.bench,Lumen,['center','burst','near','lag5','lag8','longEven'])
  for(const {side,frames,mode} of data){
    const base=createAgent(Lumen,side),pilot=createAgent(Solis,side),alt=createAgent(Shield,side)
    for(const f of frames){
      const a=base(f),b=pilot(f),c=alt(f)
      if(!['lag8','longEven'].includes(mode)){
        assert.deepEqual(a,b)
        assert.deepEqual(a,c)
      }
    }
    if(mode==='lag8'){
      assert.ok(pilot.report().changes>0)
      assert.ok(alt.report().changes>0)
    }
  }
  for(const k of ['optical']){
    const c=phases[k],q=read('season7/kepler/'+k+'.json')
    const g=check(c,q)
    assert.equal(g.Extended.filter(r=>r.result>0).length,101)
    for(const id of ['Lumen','Mixed','Extended'])for(const j of [0,1])
      assert.deepEqual(match(c,g[id][j],id),q.records[id][j])
  }
})
test('Replication retains intact opponent blocks and includes both seats for every start',async()=>{
  const {audit}=await import('../season7/kepler/audit.js')
  const {Kepler:k,Conservative:c}=audit('recheck')
  assert.equal(k.interval.n,36)
  assert.deepEqual(k.counts,[17,12,7])
  assert.equal(k.whole.after.w,668)
  assert.equal(k.whole.base.l,67)
  assert.ok(k.interval.lo>0&&c.interval.lo<0)
  assert.ok(Object.values(k.seats).every(r=>r.delta>0&&r.after.n===360))
  const {Solis:s,Shield:b}=audit('broader')
  assert.equal(s.interval.n,48)
  assert.equal(s.whole.after.n,576)
  assert.deepEqual(s.whole.base,b.whole.base)
  const more=audit('unsampled').Shield
  assert.deepEqual(more.counts,[42,6,0])
  assert.equal(more.whole.after.w,476)
  assert.equal(more.whole.base.l,334)
  assert.throws(()=>audit('invalid'))
})
