import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSight,defaults,project} from '../season7/sight/index.js'
import {option,plan} from '../season7/sight/lanes.js'
import {opening} from '../season7/sight/finish.js'
import {pilots,roster,Cross,endgames} from '../season7/sight/config.js'
import {createAgent} from '../season4/agents.js'
import {duel,options} from '../season6/duel.js'
import {duelWorker} from '../sim/episode.js'
import {opponents} from '../season7/league.js'
import {read} from '../season6/common.js'

const state={x:0,y:0,a:500,b:0,ux:0,uy:0,vx:0,vy:0,tracks:[]}
test('A friendly volley on one side forecasts a dodge toward the other side',()=>{
  const predict=tracks=>project(defaults,{...state,tracks},0,false,660,18)
  assert.ok(Math.abs(predict([]))<1e-8)
  for(const sign of [-1,1]){
    const shot={ally:true,x:235,y:35*sign,u:19,v:0,r:14}
    assert.ok(sign*predict([shot])<-.01)
  }
})
test('An incoming volley changes both the safe approach and predicted opening',()=>{
  const move=s=>plan(option,s,1,660,6,{dx:1,dy:0})
  assert.equal(move(state).dx,1)
  for(const sign of [-1,1]){
    const tracks=[{ally:false,x:316,y:25*sign,u:-19,v:0,r:14}]
    const s={...state,tracks}
    assert.equal(move(s).dy,-sign)
    assert.ok(sign*project(defaults,s,0,false,660,18)<0)
  }
})
test('Sight uses only the rounded camera, repeats unchanged and tolerates dropped frames',()=>{
  const make=duelWorker()
  for(const [i,variant] of [pilots.Drive,pilots.Safety,pilots.Snap].entries()){
    const sim=make(options(399700000+i,['standard','lag','physics'][i]),'center',[variant.build,roster.Sparrow.build])
    const act=createAgent(variant,3000),shift=createSight(variant,3000),other=createAgent(roster.Sparrow,3000)
    let [f,g]=sim.observe()
    for(let t=0;t<135;t++){
      if(f&&!f.alive||g&&!g.alive)break
      const clone=structuredClone(f),a=act(f)
      assert.deepEqual(f,clone)
      assert.deepEqual(act(f),a)
      assert.deepEqual(shift(f&&{...f,tick:f.tick+781}),a)
      if(f){
        assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
        assert.ok(Number.isInteger(a.dx)&&Number.isInteger(a.dy))
      }
      ;[f,g]=sim.step([a,other(g)])
    }
  }
})
test('Cross replays remain exact on opponents without small round volleys',()=>{
  const field=[read('models/pioneer.json'),opponents.Factory,opponents.Annihilator,opponents.Spike]
  for(const [i,enemy] of field.entries()){
    const run=p=>duel({seed:399701000+i,seat:i%2,policies:[p,enemy],limit:175,stride:21})
    assert.deepEqual(run(pilots.Safety),run(Cross))
  }
})

test('The optional finish waits for visible contact and releases on low health',()=>{
  const choose=opening({start:100,late:400,hits:2,duration:20,minimum:.5})
  const near={x:591,y:22,radius:10,sides:1,color:2}
  const body={x:600,y:0,radius:34,sides:1,color:15}
  const view={healthFraction:1,entities:[body,near]}
  assert.equal(choose(view,98,body),false)
  assert.equal(choose(view,101,body),true)
  assert.equal(choose({...view,entities:[]},107,body),true)
  assert.equal(choose({...view,entities:[]},123,body),false)
  assert.equal(choose({...view,healthFraction:.38},450,body),false)
})

test('Frozen Rally reproduces a win and a loss from the paired evaluation',()=>{
  const policy=read('season7/sight/rally.json')
  assert.deepEqual(policy,endgames.Rally)
  for(const [seed,seat,outcome,duration] of [[397000000,1,1,1210],[397000001,0,-1,1412]]){
    const {result,ticks}=duel({seed,seat,policies:[policy,roster.Sparrow]})
    assert.deepEqual([result,ticks],[outcome,duration])
  }
})
