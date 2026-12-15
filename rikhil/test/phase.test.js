import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calibrator,groupAt,shot} from '../season7/phase/lock.js'
import {screen} from '../season7/phase/screen.js'
import {read} from '../season6/common.js'
import {entries} from '../season7/phase/variants.js'
import {roster,Cross} from '../season7/sight/config.js'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {options} from '../season6/duel.js'
import {legal,preset} from '../season7/builds.js'

const launch=(angle,group=0)=>{
  const pellet=a=>({radius:group?10:14,x:Math.round(60*Math.cos(a)),y:Math.round(60*Math.sin(a))})
  return group?[pellet(angle+group*Math.PI/12),pellet(angle-group*Math.PI/12)]:[pellet(angle)]
}
test('Phase identifies the staggered group across an angle wrap',()=>{
  for(let i=0;i<6;i++){
    const a=shot(launch(-3.09,i))
    assert.equal(a.group,i)
    assert.ok(Math.abs(a.angle+3.09)<.04)
  }
})
test('Missing frames do not erase a perturbed 17-tick cadence',()=>{
  const q=calibrator()
  let s
  for(let t=0;t<100;t++){
    if(t%5===1)continue
    const group=[0,3,6,9,12,14].indexOf((t+17-4)%17)
    s=q.observe(t,group<0?[]:launch(0,group))
  }
  assert.deepEqual(s.times,[0,3,6,9,12,14])
  assert.equal(s.offset,4)
  assert.equal(s.period,17)
  assert.equal(s.jitter,true)
  assert.equal(groupAt(s,85,{center:1}),0)
})
test('Observed angles distinguish a three-tick and six-tick lag',()=>{
  const estimate=delay=>{
    const q=calibrator()
    let s
    for(let t=0;t<100;t++){
      if(t%7===1)continue
      const group=[0,3,6,8,11,14].indexOf(t%16)
      const a=.52*t
      s=q.observe(t,group<0?[]:launch(a-delay*.52,group))
      q.remember(t,{aimX:.55*Math.cos(a),aimY:.55*960/540*Math.sin(a)})
    }
    return Math.round(s.delay)
  }
  assert.equal(estimate(3),3)
  assert.equal(estimate(6),6)
})
test('Phase keeps Cross movement, repeats frames and makes real aim corrections',()=>{
  const make=duelWorker()
  const sim=make(options(940001100,'lag'),'center',[Cross.build,roster.Sparrow.build])
  const act=createAgent(entries.Lock,3000),base=createAgent(Cross,3000),other=createAgent(roster.Sparrow,3000)
  const shifted=createAgent(entries.Lock,3000)
  let [f,g]=sim.observe(),adjusted=0
  for(let t=0;t<175;t++){
    if(f&&!f.alive||g&&!g.alive)break
    const before=structuredClone(f)
    const a=act(f),b=base(f)
    assert.deepEqual(f,before)
    assert.deepEqual(act(f),a)
    assert.deepEqual(shifted(f&&{...f,tick:f.tick+712}),a)
    assert.deepEqual([a.dx,a.dy,a.fire],[b.dx,b.dy,b.fire])
    if(a.aimX!==b.aimX)adjusted++
    ;[f,g]=sim.step([a,other(g)])
  }
  assert.ok(adjusted>20)
})
test('All other legal classes keep Cross inputs in sample games',()=>{
  const make=duelWorker()
  for(const id of legal){
    if(id===42)continue
    const sim=make({side:3000,seed:940002000+id},'arena',[Cross.build,preset(id)])
    const phase=createAgent(entries.Lock,3000),base=createAgent(Cross,3000)
    let frames=sim.observe()
    for(let t=0;t<48&&frames.every(g=>g.alive);t++){
      const action=phase(frames[0])
      assert.deepEqual(action,base(frames[0]),'class '+id+' at tick '+t)
      frames=sim.step([action,{fire:true,aimX:-.5}])
    }
  }
})

test('The jitter-only policy leaves standard, physics and fixed delay unchanged',()=>{
  const make=duelWorker()
  for(const condition of ['standard','physics','arrival']){
    const config=options(940003000,condition)
    const sim=make(config,'center',[Cross.build,roster.Sparrow.build])
    const policy=createAgent(entries.Phase,config.side),base=createAgent(Cross,config.side)
    const enemy=createAgent(roster.Sparrow,config.side)
    let [f,g]=sim.observe(),actions
    for(let t=0;t<180&&f.alive&&g.alive;t++){
      if(condition!=='arrival'||t%2===0){
        const a=policy(f)
        assert.deepEqual(a,base(f))
        actions=[a,enemy(g)]
      }
      ;[f,g]=sim.step(actions)
    }
  }
})

test('Frozen weights preserve both tested timing variants',()=>{
  assert.deepEqual(read('season7/phase/phase.json'),entries.Phase)
  assert.deepEqual(read('season7/phase/lock.json'),entries.Lock)
})

test('Projected friendly cover opens a previously dangerous approach',()=>{
  const act=covered=>{
    const planner=screen({block:.12,drive:1.9,orbit:.15,horizon:24,margin:20},660,Cross.build)
    let action
    for(const t of [0,1]){
      const entities=[{color:15,x:348-t*18,y:12,radius:14,sides:1}]
      if(covered)entities.push({color:2,x:96+t*18,y:12,radius:14,sides:1})
      const f={healthFraction:1,gridX:0,gridY:0,entities}
      action=planner({dx:1,dy:0},{x:0,y:0,t,f,body:{x:625,y:0},ux:0,uy:0,vx:0,vy:0})
    }
    return action
  }
  assert.deepEqual(act(false),{dx:0,dy:-1})
  assert.deepEqual(act(true),{dx:1,dy:-1})
})

test('Normal timing experiments preserve the base action outside a fan',()=>{
  const make=duelWorker(),enemy=preset(14)
  const sim=make({seed:945090000,side:3000},'arena',[Cross.build,enemy])
  const base=createAgent(Cross,3000)
  const variants=[entries.Rush,entries.Zig,entries.Learn,entries.Hook,entries.Swerve]
    .map(policy=>createAgent(policy,3000))
  let [f,g]=sim.observe()
  for(let i=0;i<115&&f.alive&&g.alive;i++){
    const a=base(f)
    for(const act of variants)assert.deepEqual(act(f),a)
    ;[f,g]=sim.step([a,{fire:true,aimX:.5}])
  }
})

test('The trained approach changes movement, keeps Cross aim and tolerates duplicate frames',()=>{
  const make=duelWorker()
  const policy=read('season7/phase/cover.json')
  const sim=make(options(945090010,'standard'),'arena',[policy.build,roster.Sparrow.build])
  const base=createAgent(Cross,3000),act=createAgent(policy,3000),opponent=createAgent(roster.Sparrow,3000)
  let [f,g]=sim.observe(),changed=0
  for(let i=0;i<190&&f.alive&&g.alive;i++){
    const original=structuredClone(f)
    const a=act(f),b=base(f)
    assert.deepEqual(f,original)
    assert.deepEqual(act(f),a)
    assert.deepEqual([a.aimX,a.aimY,a.fire],[b.aimX,b.aimY,b.fire])
    if(a.dx!==b.dx||a.dy!==b.dy)changed++
    ;[f,g]=sim.step([a,opponent(g)])
  }
  assert.ok(changed>5)
})

test('A late commitment needs the wall or the closing interval and enough health',()=>{
  const move=(t,x,healthFraction)=>{
    const plan=screen({gap:700,drive:4,orbit:0,wall:0,hold:0,
      finish:{start:950,late:1200,minimum:.46,wallRange:185,gap:100}},660,Cross.build)
    return plan({dx:0,dy:0},{x,y:0,t,f:{gridX:x,gridY:0,healthFraction,entities:[]},
      body:{x:320,y:0},ux:0,uy:0,vx:0,vy:0}).dx
  }
  assert.equal(move(949,250,1),-1)
  assert.equal(move(960,0,1),-1)
  assert.equal(move(960,250,1),1)
  assert.equal(move(1220,0,1),1)
  assert.equal(move(1220,250,.38),-1)
})
