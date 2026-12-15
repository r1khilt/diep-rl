import test from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {duel} from '../../season6/duel.js'
import {read} from '../../season6/common.js'
import {profile,receiver,stress} from './stress.js'

const seed=957000001
const policies=[{...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush,
  transfer:{...read('season7/transfer/local.json'),after:420}},read('models/talon.json')]
const make=duelWorker()

test('no missed frames matches primary adjudication and HP exactly in either seat',()=>{
  for(const condition of ['standard','arena','danny'])for(const seat of [0,1]){
    const job={seed,seat,condition,policies,limit:600}
    const a=duel(job),b=stress(job)
    for(const key of ['result','timeout','hp','ticks'])assert.deepEqual(a[key],b[key])
    for(const c of b.channels){
      assert.equal(c.used,b.ticks)
      assert.equal(c.maxAge,0)
    }
  }
})

test('fixed view and input delay, queued changes and world mouse during silence',()=>{
  const sim=make({seed,side:3000,viewTicks:2,inputTicks:3})
  const {clients,e}=sim.server(),c=clients[0]
  const seen=[]
  const gate=receiver(f=>{
    seen.push(f.tick)
    assert.deepEqual(Object.keys(f).sort(),
      'alive entities gridX gridY healthFraction level points score stats tank tick'.split(' '))
    for(const item of f.entities)assert.deepEqual(Object.keys(item).sort(),'color radius self sides x y'.split(' '))
    return {dx:1,aimX:0,fire:true}
  },seed,0,{})
  for(let t=0;t<10;t++){
    const f=sim.observe()[0]
    const a=gate.sample(f,t)
    assert.equal(f?.tick,t<2?undefined:t-2)
    sim.step([a,null])
    assert.equal(c.inputs.flags,t<5?0:e.InputFlags.right|e.InputFlags.leftclick)
  }
  assert.deepEqual(seen,[0,1,2,3,4,5,6,7])
  assert.equal(gate.stats.ageSum,16)
  const start=sim.audit()[0].deliveredX
  sim.step([{dx:-1,aimX:0},null])
  const mute=receiver(()=>assert.fail('lost frame reached controller'),seed,0,{drop:1})
  for(let t=11;t<23;t++){
    sim.step([mute.sample(sim.observe()[0],t),null])
    if(t<13)continue
    assert.equal(c.inputs.flags,e.InputFlags.left)
    assert.equal(c.inputs.mouse.x,Math.fround(start))
  }
  assert.ok(Math.abs(sim.audit()[0].deliveredX-start)>2)
  assert.equal(mute.stats.dropped,12)
  assert.equal(mute.stats.maxSilent,12)
})

test('ordered jitter skips old camera frames, coalesces first movement and preserves click',()=>{
  const sim=make({seed,side:3000,viewTicks:2,inputTicks:2,jitterTicks:2})
  const {clients,e}=sim.server(),c=clients[0],arrivals=[]
  const onMessage=c.onMessage.bind(c)
  c.onMessage=(buffer,binary)=>{
    const bytes=new Uint8Array(buffer)
    if(bytes[0]===e.ServerBound.Input)arrivals.push(bytes[1])
    return onMessage(buffer,binary)
  }
  let observed=false
  const ticks=[]
  const gate=receiver(f=>{ticks.push(f.tick);return {}},seed,0,{})
  for(let t=0;t<60;t++){
    const frame=sim.observe()[0]
    gate.sample(frame,t)
    arrivals.length=0
    // Inject one input each tick here to examine the native queue separately.
    sim.step([{dx:t%2?1:-1,fire:t%3===0},null])
    if(arrivals.length>1){
      const click=arrivals.some(v=>v&e.InputFlags.leftclick)?e.InputFlags.leftclick:0
      assert.equal(c.inputs.flags,arrivals[0]|click)
      if(click&&!(arrivals[0]&click))observed=true
    }
  }
  assert.ok(observed)
  assert.deepEqual(ticks.slice(0,3),[2,4,8])
  assert.ok(ticks.every((k,i)=>!i||ticks[i-1]<k))
  const c0=gate.stats
  assert.ok(c0.repeated>0&&c0.coalesced>0)
  assert.equal(c0.fresh+c0.repeated+c0.startup,60)
  assert.equal(c0.coalesced+c0.fresh,ticks.at(-1)+1)
})

test('source masks replay across jitter gaps, seats have independent loss, stale observations never retry',()=>{
  for(const burst of [1,4]){
    function stream(seat,gap){
      const passed=[]
      const gate=receiver(f=>{passed.push(f.tick);return {}},seed,seat,{drop:.2,burst})
      for(let t=0;t<20000;t+=gap){
        const f={tick:t}
        gate.sample(f,t)
        assert.equal(gate.sample(f,t+1),null)
      }
      assert.equal(gate.stats.repeated,20000/gap)
      assert.ok(Math.abs(gate.stats.dropped/gate.stats.fresh-.2)<.02)
      return passed
    }
    assert.deepEqual(stream(0,2),stream(0,1).filter(k=>k%2===0))
    assert.notDeepEqual(stream(0,1).slice(0,40),stream(1,1).slice(0,40))
  }
})

test('jitter, bursts and stride replay exactly, filtering before controller invocation',()=>{
  const transport={inputTicks:3,viewTicks:2,jitterTicks:2,drop:.3,burst:4,stride:2}
  const job={seed,transport,policies,seat:1,condition:'danny',limit:300}
  const a=stress(job)
  assert.deepEqual(a,stress(job))
  for(const s of a.channels){
    assert.equal(s.used+s.dropped+s.skipped,s.fresh)
    assert.equal(s.fresh+s.repeated+s.startup,a.ticks)
    assert.ok(s.used>0&&s.dropped>0&&s.skipped>0)
  }
  const mute=stress({...job,transport:{drop:1},limit:12})
  assert.ok(mute.channels.every(s=>!s.used&&s.dropped===12))
})

test('rejects illegal presets and simulator-specific bypasses',()=>{
  for(const p of [{drop:-.1},{drop:1.1},{burst:0},{inputTicks:51},{stride:1.1},{lag:2}])
    assert.throws(()=>profile(p))
  assert.throws(()=>stress({seed,policies,condition:'arrival'}),/fixed layout/)
  assert.throws(()=>stress({seed,policies:[{booster:'direct'},policies[1]]}),/Direct input/)
  assert.throws(()=>stress({seed,policies:[{build:{tank:42,stats:[]}},policies[1]]}),/Illegal duel build/)
})

test('same fixed round trip split across the two queues yields identical play',()=>{
  for(const seat of [0,1]){
    const job={seed:seed+1,policies,seat,condition:'danny',limit:500}
    const ref=stress({...job,transport:{inputTicks:4}})
    for(const viewTicks of [2,4]){
      const g=stress({...job,transport:{inputTicks:4-viewTicks,viewTicks}})
      for(const key of ['ticks','result','hp','timeout'])assert.deepEqual(g[key],ref[key])
      for(const c of g.channels){
        assert.equal(c.startup,viewTicks)
        assert.equal(c.used,g.ticks-viewTicks)
      }
    }
  }
})

test('receiver stride skips fresh frames without rebasing or retry on a repeated tick',()=>{
  const seen=[]
  const gate=receiver(f=>{seen.push(f.tick);return {dx:-1}},seed,0,{stride:2})
  for(const [t,k] of [0,1,1,3,4,5,6].entries()){
    const act=gate.sample({tick:k},t)
    assert.deepEqual(act,[0,4,6].includes(t)?{dx:-1}:null)
  }
  assert.deepEqual(seen,[0,4,6])
  assert.equal(gate.stats.repeated,1)
  assert.equal(gate.stats.skipped,3)
  assert.equal(gate.stats.coalesced,1)
  assert.equal(gate.stats.maxSilent,3)
})

test('paired score error groups both seats and multiple opponents by seed',async()=>{
  const {paired}=await import('./stress-paired.js')
  const base=[]
  for(const enemy of ['one','two'])for(const i of [0,1])for(const seat of [0,1])
    base.push({enemy,seed:seed+i,seat,result:0})
  const variant=base.map(g=>({...g,result:g.seed===seed?1:-1}))
  assert.deepEqual(paired(base,variant),{better:4,worse:4,pointsDelta:0,seAcrossSeeds:.5})
  assert.throws(()=>paired(base,variant.toReversed()),/Mismatched/)
})
