import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {check,plan,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {panels as builds} from '../season7/ballast/elite.js'
import {panels as cross} from '../season7/ballast/cross.js'
import {panels,protect} from '../season7/ballast/fender.js'
import {streamGate} from '../season7/trim/index.js'

const data=id=>read('season7/ballast/'+id+'.json')
const frame=(tick,...radii)=>({tick,entities:radii.map(radius=>({color:15,sides:1,radius}))})

test('Repeated observations are spaced out and fading circles do not reset the stream',()=>{
  const old=streamGate('stream'),recent=streamGate('rapid')
  assert.equal(old(frame(0,14,14,17)),-1)
  for(let i=0;i<15;i++){
    const f=frame(i,34,14,14,16,17,19,21,23)
    assert.equal(recent(f),0)
    assert.equal(recent(f),0)
  }
  assert.equal(recent(frame(15,14,14)),1)
  assert.equal(recent(frame(16,34)),1)
  const nearby=frame(17,14,14)
  nearby.entities.push({color:2,radius:24,sides:1},{color:15,radius:33,sides:1,self:true})
  assert.equal(recent(nearby),1)
  assert.equal(recent(frame(18,18)),-1)
  assert.equal(recent(frame(24,14,14)),-1)
  for(const r of [18,24,33])assert.equal(streamGate('large')(frame(1,r)),-1)
  assert.equal(streamGate('large')({tick:1,entities:[{color:15,sides:3,radius:14}]}),-1)
  assert.throws(()=>streamGate('unknown'))
  assert.deepEqual(protect(panels.fade.players.Hybrid5),panels.fade.players.Rapid)
})

test('The first gate had no impact, the revised one changes real games and preserves its build',()=>{
  const games=check(panels.fender,data('fender'))
  for(const k of ['Light','Stream'])assert.deepEqual(games[k],games.Haven5)
  const c=panels.fade,p=data('fade'),q=check(c,p)
  for(const actor of Object.values(c.players))assert.deepEqual(actor.build,c.players.Haven5.build)
  const diff=table(q.Rapid,q.Haven5,c.seed,false)
  assert.deepEqual([diff.changed,diff.tickChanges],[35,167])
  assert.deepEqual(diff.grid,[[9,0,4],[3,3,24],[3,1,313]])
  assert.ok(diff.delta.lo>0)
  const rows=plan(c)
  for(const seat of [0,1]){
    const i=q.Rapid.findIndex((r,i)=>r.seat===seat&&r.result!==q.Haven5[i].result)
    assert.ok(i>=0)
    for(const key of ['Rapid','Haven5'])assert.deepEqual(match(c,rows[i],key),p.records[key][i])
  }
})

test('The field check isolates the cost of unconditional Trim on slower builds',()=>{
  const c=cross.transfer,q=check(c,data('transfer'))
  assert.equal(new Set(q.Haven5.map(g=>g.tank)).size,48)
  assert.equal(q.Haven5.length,3840)
  const {delta}=table(q.Hybrid5,q.Haven5,c.seed)
  assert.ok(delta.hi<0)
  const heavy=r=>r.filter(g=>g.tank===49)
  assert.equal(heavy(q.Haven5).length,80)
  const pp=table(heavy(q.Hybrid5),heavy(q.Haven5),c.seed)
  assert.ok(Math.abs(pp.delta.mean+36.5/80)<1e-9)
})

test('Selection and rematch use disjoint starts and identical controls',()=>{
  const seen=new Set()
  for(const c of Object.values({...panels,...builds,...cross})){
    for(const {seat,seed} of plan(c))if(seat===0){assert.ok(!seen.has(seed));seen.add(seed)}
  }
  const first=builds.scoutelite,later=builds.rematchelite
  for(const [k,w] of Object.entries(later.players))assert.deepEqual(w,first.players[k])
  for(const [c,k] of [[first,'scoutelite'],[later,'rematchelite']]){
    const q=check(c,data(k)),r=table(q.Move1,q.Variable,c.seed,false)
    assert.ok(c===first?r.delta.lo>0:r.delta.lo<0&&r.delta.hi>0)
    assert.deepEqual(c.players.Move1.build.stats,[1,7,7,7,5,4,2,0])
    assert.deepEqual(c.players.Speed5.build.stats,[0,7,7,7,5,4,3,0])
  }
})

test('The independent 36-opponent filter trial keeps the equipped build fixed and counts conversions',()=>{
  const c=panels.fendercheck,q=data('fendercheck'),r=check(c,q)
  assert.deepEqual([q.usage.jobs,q.usage.ticks],[17280,7653465])
  assert.equal(Object.keys(c.bench).length,36)
  for(const w of Object.values(c.players))assert.deepEqual(w.build,c.players.Haven5.build)
  assert.equal(new Set([...plan(c),...plan(panels.fade),...plan(panels.fender)]
    .filter(q=>!q.seat).map(q=>q.seed)).size,1728+180+120)
  const paired=table(r.Rapid,r.Haven5,c.seed,false)
  assert.deepEqual(paired.grid,[[78,0,32],[14,28,215],[30,4,3055]])
  assert.ok(paired.delta.lo>.023&&paired.delta.hi<.035)
  const tasks=plan(c)
  for(const seat of [0,1]){
    const index=r.Rapid.findIndex((v,i)=>v.seat===seat&&v.result!==r.Haven5[i].result)
    assert.ok(index>=0)
    assert.deepEqual(match(c,tasks[index],'Rapid'),q.records.Rapid[index])
  }
})
test('The full field separates build, warmup and conditional steering on the same starts',()=>{
  const c=panels.fenderfield,p=data('fenderfield'),g=check(c,p)
  assert.deepEqual([p.usage.jobs,p.usage.ticks],[43008,15193394])
  assert.equal(Object.keys(c.bench).length,48)
  for(const level of [5,6]){
    const normal=c.players['Rapid'+level],late=c.players['Wait'+level]
    assert.deepEqual(late,protect(normal,'rapid',240))
    assert.equal(normal.trim.warm,72)
    assert.equal(normal.build.stats[4],level)
  }
  const q=table(g.Wait5,g.Rapid5,c.seed,false)
  assert.deepEqual([q.after.w,q.after.l,q.after.d],[5045,239,92])
  assert.deepEqual([q.base.w,q.base.l,q.base.d],[5038,245,93])
  assert.ok(q.delta.lo<0&&q.delta.hi>0)
  const i=g.Wait5.findIndex((x,j)=>x.result!==g.Rapid5[j].result)
  assert.ok(i>=0)
  for(const k of [i,i^1])assert.deepEqual(match(c,g.Wait5[k],'Wait5'),p.records.Wait5[k])
})
