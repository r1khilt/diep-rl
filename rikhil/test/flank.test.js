import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {Flank,Wild} from '../season7/flank/lock.js'
import {createFlank,defaults} from '../season7/flank/index.js'
import {band} from '../season7/flank/band.js'
import {player,jobs,Squall} from '../season7/flank/arena.js'
import {build} from '../season7/builds.js'
import {interval} from '../season7/stats.js'

test('Flank uses the frozen Streamliner build and reproduces its native selection',()=>{
  assert.deepEqual(read('season7/flank/local.json'),Flank)
  assert.deepEqual(read('season7/flank/wild.json'),Wild)
  assert.deepEqual(Flank.build,build(43,[1,7,7,7,7,2,2,0]))
  assert.throws(()=>createFlank({...Flank,build:build(42)},5000))
  assert.throws(()=>createFlank({...Flank,build:build(43,[7,5,7,7,7,0,0,0])},5000))
  const selected=read('season7/flank/select.json').results
  assert.equal(selected[0].id,'p4-7')
  assert.ok(selected.every(r=>r.stats.total.points<=selected[0].stats.total.points))
})
test('Flank reads rounded camera inputs and preserves commands on repeated frames',()=>{
  for(const policy of [Flank,player(39,4,{focus:1,drift:20,sweep:16}),player(43,5,{band:{axis:1}})]){
    for(const step of [1,2,4]){
      const a=createAgent(policy,5000),b=createFlank(policy,5000)
      assert.deepEqual(a(null),{})
      for(let t=0;t<97;t+=step){
        const f={alive:true,tick:t,gridX:t,gridY:33,healthFraction:.72,entities:[
          {color:15,sides:1,radius:policy.build.tank===43?29:34,x:650-2*t,y:Math.round(300*Math.cos(t/70))},
          {color:15,sides:1,radius:10,x:330-t,y:52}
        ]}
        const before=structuredClone(f)
        const cmd=a(f)
        assert.deepEqual(cmd,b({...f,tick:t+523,get score(){throw Error('Read raw score')}}))
        assert.equal(a(f),cmd)
        assert.deepEqual(f,before)
        assert.ok([cmd.aimX,cmd.aimY].every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
        assert.ok([cmd.dx,cmd.dy].every(v=>[-1,0,1].includes(v)))
        assert.ok(cmd.fire&&!cmd.alternate&&!('stat' in cmd)&&!('tank' in cmd))
      }
    }
  }
})
test('aim ablation agrees with the Wild pilot using all matching defaults',()=>{
  const a=createFlank({...Flank,flank:{...Flank.flank,baseline:true}},3000)
  const b=createAgent({...Wild,wild:{...defaults,...Wild.wild}},3000)
  for(let tick=0;tick<42;tick+=2){
    const f={alive:true,tick,gridX:100,gridY:100,healthFraction:.9,
      entities:[{color:15,sides:1,radius:29,x:230+tick,y:230-tick}]}
    assert.deepEqual(a(f),b(f))
  }
})
test('the optional sight band backs away when close and closes on a distant camera',()=>{
  const move=band({mix:0,strafe:0},1200),a={dx:-1,dy:0}
  const s={t:0,x:0,y:0,ux:0,uy:0}
  assert.equal(move(a,s),a)
  for(const [b,expected] of [[480,-1],[655,1]]){
    assert.equal(move(a,{...s,last:{a:0,b,t:0,vx:0,vy:0}}).dy,expected)
  }
})
test('Flank comparison retains both seats, allocated starts and paired confidence intervals',()=>{
  const q=jobs(Flank,1030980000,3,200,['standard','danny'],{Squall})
  assert.equal(q.length,12)
  assert.throws(()=>jobs(Flank,1040000000,1,10))
  assert.throws(()=>jobs(Flank,1029999999,1,10))
  const {seed,results,delta}=read('season7/flank/verify.json')
  const rows=r=>r.outcomes.map((result,i)=>({result,seat:i%2,seed:seed+(i>>1),enemy:'Squall',condition:'native'}))
  assert.equal(results[0].outcomes.length,192)
  assert.deepEqual(interval(rows(results[0])),results[0].stats.total.interval)
  assert.deepEqual(interval(rows(results[0]),rows(results[2])),delta.Wild)
})

test('the square correction stays inert against round enemies and recognizes the measured Factory radius',()=>{
  const fixed=read('season7/flank/direct.json')
  const reset=read('season7/flank/measured.json').results[0].player
  const actual=createAgent(fixed,5000),ref=createAgent(Flank,5000),legacy=createAgent(Flank,5000)
  const challenger=createAgent(reset,5000)
  let changed=false
  for(let tick=0;tick<100;tick+=2){
    const square=tick>=30
    const shape={color:15,sides:square?4:1,radius:square?27:29,x:300-tick,y:125+tick}
    const f={alive:true,tick,gridX:-200,gridY:-120,healthFraction:.8,entities:[shape]}
    const before=structuredClone(f),old=legacy(f)
    const cmd=actual(f)
    assert.deepEqual(cmd,ref({...f,entities:[square?{...shape,radius:26}:shape]}))
    if(!square){
      assert.deepEqual(cmd,old)
      assert.deepEqual(challenger(f),old)
    }else if(old.aimX!==cmd.aimX)changed=true
    assert.deepEqual(before,f)
  }
  assert.ok(changed)
})

test('recorded primary timing pairs and Factory correction agree with their ordered outcomes',()=>{
  const primary=read('season7/flank/primary.json'),timing=read('season7/flank/timing.json')
  const base=primary.rows.map(r=>({...r,enemy:'Squall'}))
  for(const name of ['Tidal','Tempest'])assert.deepEqual(primary.checks[name].mismatch,[])
  for(const q of Object.values(timing.results)){
    const other=base.map((r,i)=>({...r,result:q.outcomes[i]}))
    assert.deepEqual(interval(other,base),q.stats.total.delta)
  }
  const record=read('season7/flank/repair.json')
  const direct=record.results.find(r=>r.id==='Direct')
  assert.deepEqual(direct.player,read('season7/flank/direct.json'))
  const rows=r=>r.outcomes.map((result,i)=>({result,seed:record.seed+Math.floor(i/2)%record.n,
    seat:i%2,condition:'native',enemy:record.field[Math.floor(i/(record.n*2))]}))
  assert.deepEqual(interval(rows(direct),rows(record.results[0])),record.Direct.total)
  const transfer=read('season7/flank/transfer.json')
  assert.equal(transfer.results.Squall.changed,0)
  assert.equal(transfer.results.Quay.changed,40)
})
