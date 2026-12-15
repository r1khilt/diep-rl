import assert from 'node:assert/strict'
import {referee} from '../away.js'
import {isolated,runner} from '../fairness/round.js'
import {instrument} from '../fairness/native.js'
import {entrants,controls} from './weights.js'
export function execute(kind,limit,source){
  if(kind==='camera'||kind==='settled'){
    const go=runner({...entrants,...controls},limit,kind==='settled',source)
    return job=>{
      const r=go({a:job.id,b:job.enemy,seed:job.seed,seat:job.seat})
      return {seed:r.seed,side:r.side,positions:r.starts,ticks:r.ticks,result:r.result,timeout:r.timeout}
    }
  }
  const paired=isolated(source),booster=kind==='booster'
  const go=booster?referee(paired):instrument(paired)
  return job=>{
    const {seed,id,seat,enemy,fast}=job,policy=entrants[id]
    const spec={policy,seed,mode:booster?(seat?'final':'reverse'):'script',limit,delay:2,
      ...(booster?{}:{enemy:kind==='switch'?42:enemy,fast})}
    let calls=0,positions
    spec.inspect=(f,a)=>{
      assert.equal(f.tick,2*calls++)
      if(f.tick===0){
        assert.equal(f.tank,policy.build.tank)
        assert.deepEqual(f.stats,policy.build.stats)
        assert.equal(f.healthFraction,1)
      }
      assert.ok(!a.alternate&&a.tank===undefined&&a.stat===undefined)
      assert.ok([a.aimX,a.aimY].every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
      assert.ok([a.dx,a.dy].every(v=>[-1,0,1].includes(v)))
    }
    spec.inspectStart=slots=>{
      assert.deepEqual(slots.map(s=>s.delay),[2,2])
      assert.equal(slots[seat].controller,1)
      assert.equal(slots[seat].tank,policy.build.tank)
      assert.equal(slots[1-seat].controller,booster?0:1)
      assert.equal(slots[1-seat].tank,booster?23:spec.enemy)
      positions=slots.map(s=>[s.x,s.y])
    }
    const out=booster?{result:go(spec)}:go(spec,kind==='switch'&&enemy==='Cross'?controls.Cross:undefined)
    const {side,ticks,result,timeout,alternateDropped}=out.result
    assert.equal(calls*2,ticks)
    assert.equal(alternateDropped,undefined)
    if(!booster){
      assert.deepEqual(out.setup.positions,positions)
      assert.equal(out.activity.calls,calls)
    }
    return {seed,side,positions,ticks,result,timeout,...(booster?{}:{
      stats:out.setup.build.stats,dodge:out.setup.dodges,noise:out.setup.noise,style:out.setup.style,activity:out.activity})}
  }
}
