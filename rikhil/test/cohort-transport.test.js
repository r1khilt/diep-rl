import assert from 'node:assert/strict'
import test from 'node:test'
import {digest} from '../season7/matched.js'
import {build} from '../season7/builds.js'
import {job} from '../season7/league.js'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {stress} from '../season7/transfer/stress.js'
import {modes} from '../season7/polar/bench.js'
import {delayed} from '../season7/tern/feeds.js'
import {groups,train,conditions,planCheck} from '../season7/cohort/train.js'
import {withBank,trainingFeeds,handicaps} from '../season7/cohort/transport.js'
import {soloFeeds} from '../season7/orion/feeds.js'
import {verify,additions} from '../season7/cohort/merge.js'
import {source} from '../season7/cohort/archive.js'
import {config} from '../season7/cohort/config.js'
import {deploy} from '../season7/lumen/playable.js'

const prior=source(3),fresh=additions(prior)
const bank={...prior.bank,anchors:{...prior.bank.anchors,...fresh}}
const next=config(bank,4,'smoke')
test('Contemporary anchors and transport changes apply only after the third training epoch',()=>{
  assert.equal(digest(prior),read('season7/cohort/epoch-2.json').next)
  assert.deepEqual(groups(prior.bank).feeds,conditions)
  assert.deepEqual(groups(prior.bank).recent,[])
  assert.deepEqual(additions({...next,epoch:5}),{})
  const line=bank.lines.find(l=>l.role==='Champion hunter'),pool=groups(bank)
  assert.deepEqual(pool.feeds,[...conditions,...trainingFeeds])
  assert.equal(new Set(Object.values(fresh).map(digest)).size,6)
  assert.equal(digest(pool.rivals.Lumen),digest(deploy('Lumen',read)))
  assert.equal(digest(pool.rivals.Auriga),digest(deploy('Auriga',read)))
  for(const w of Object.values(fresh))assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
  const schedule=planCheck(line,pool,next.seed+16000,1600)
  for(const name of pool.recent)assert.ok(schedule.some(r=>r.enemy===name))
  for(const condition of pool.feeds)assert.ok(schedule.some(r=>r.condition===condition))
})

test('Epoch five keeps the 48 lineages and adds eight distinct recent training opponents',()=>{
  const original=source(4)
  assert.equal(digest(original),'efffd4ad1d032d093121194436c6514f632f888fae173a0ba0ee9905e075ec28')
  const extra=additions(original)
  assert.deepEqual(Object.keys(extra),['HeliosPress','HeliosMonte','HeliosFive','Zenith','Juno','Corona','AzimuthLinear','Azimuth'])
  assert.equal(new Set(Object.values(extra).map(digest)).size,8)
  assert.deepEqual(new Set(Object.values(extra).filter(a=>a.build.tank===42).map(a=>a.build.stats[4])),new Set([2,5,7]))
  const group=groups({...original.bank,anchors:{...original.bank.anchors,...extra}})
  assert.deepEqual(group.feeds,[...conditions,...trainingFeeds,...handicaps])
  const hunter=original.bank.lines.find(l=>l.role==='Champion hunter')
  const plan=planCheck(hunter,group,original.seed+995000,2200)
  for(const key in extra){
    assert.ok(group.recent.includes(key)&&plan.some(t=>t.enemy===key))
    assert.deepEqual(extra[key].build,build(extra[key].build.tank,extra[key].build.stats))
  }
  for(const feed of handicaps)assert.ok(plan.some(t=>t.condition===feed))
  assert.ok(original.bank.lines.every(({id,actor})=>group.rivals[id]===actor))
  assert.throws(()=>groups({...original.bank,anchors:{...original.bank.anchors,HeliosPress:extra.HeliosPress}}))
})

test('Indexed frozen opponents preserve both seats and the full terminal state across feeds',async()=>{
  const a=bank.lines[0].actor,b=bank.lines[1].actor
  const rivals={Lumen:fresh.Lumen,Strand:fresh.Strand}
  const selected=[...conditions,...trainingFeeds,...handicaps]
  const tasks=selected.flatMap((mode,i)=>[0,1].map(seat=>job(i%2?a:b,
    i%3?rivals.Lumen:rivals.Strand,next.seed+990000+i,seat,mode,95)))
  const wanted=tasks.map(q=>{
    const tweak=modes[q.condition]??delayed[q.condition]??soloFeeds[q.condition]
    const g=conditions.includes(q.condition)?duel(q):stress({...q,...tweak})
    const {seed,seat,condition,limit}=q
    return {seed,seat,condition,limit,result:g.result,ticks:g.ticks,timeout:g.timeout,hp:g.hp}
  })
  const usage=await withBank(async play=>{
    assert.deepEqual(await play(tasks),wanted)
    assert.deepEqual(await play(tasks.toReversed()),wanted.toReversed())
    await assert.rejects(play([job(a,{...rivals.Strand},next.seed,0)]),/Unregistered/)
  },1,rivals)
  assert.equal(usage.jobs,2*tasks.length)
  assert.equal(usage.ticks,2*wanted.reduce((a,q)=>a+q.ticks,0))
})
test('An expanded island has paired confirmation records and a valid archive',async()=>{
  let saved
  await train('cohort-expanded-smoke',next,0,1,(_,q)=>{saved=structuredClone(q)})
  assert.equal(verify(next,0,saved).length,3)
  assert.equal(saved.usage.jobs,54)
})
