import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {rng} from '../sim/engine.js'
import {build} from '../season7/builds.js'
import {createQuay,quay,associate,observeShots} from '../season7/quay/index.js'
import {Formation} from '../season7/quay/panel.js'
import {stock,mutate,grade} from '../season7/quay/train.js'
const object=(x,y,radius,color=2)=>({x,y,radius,color,sides:1,self:false})
const frame=t=>({tick:t,alive:true,gridX:30+t,gridY:-80,healthFraction:.8,entities:[
  object(451-t,50,31,15),object(63+t*3,-21,16),object(100+t*3,70,16),
  object(380-9*t,-20,9,15),object(250-4*t,13,13,15)]})

test('a fresh emission can anchor one minion, while a tracked pellet cannot',()=>{
  const units=[{x:80,y:140,u:2,v:1},{x:116,y:144,u:0,v:0}]
  observeShots(units,[{x:107,y:139}],21,8)
  assert.equal(units[0].last,21)
  assert.equal(units[1].last,undefined)
  observeShots(units,[{x:107,y:139}],23,8)
  assert.equal(units[0].last,21)
  observeShots(units,[{x:107,y:139,known:true}],29,8)
  assert.equal(units[0].last,21)
  const prev=[{...units[0],r:16,friend:true,birth:2,sign:1}]
  const now=[{x:84,y:142,r:16,friend:true},{x:84,y:142,r:16,friend:false}]
  associate(now,prev,2)
  assert.deepEqual([now[0].last,now[0].u,now[0].v,now[0].sign],[21,2,1,1])
  assert.equal(now[1].known,undefined)
})

test('camera-only controls are independent of the clock origin, repeated samples and metadata',()=>{
  for(const params of [{},{walk:6},{fallback:true}]){
    const player=quay(undefined,params)
    const a=createAgent(player,3000),b=createQuay(player,3000)
    assert.deepEqual(a(null),{})
    for(const t of [0,1,2,3,4,5,6,7,8,9,10,11,14,16,18,19,23,27]){
      const f=frame(t)
      if(t===9)f.entities.push(object(116,-20,8))
      const before=structuredClone(f)
      const act=a(f)
      assert.deepEqual(act,b({...f,tick:t+811,score:12345,points:17}))
      assert.deepEqual(f,before)
      assert.equal(a(f),act)
      assert.ok([-1,0,1].includes(act.dx)&&[-1,0,1].includes(act.dy))
      assert.ok(Math.abs(act.aimX)<=1&&Math.abs(act.aimY)<=1)
      assert.equal(act.fire,true)
      assert.ok(!act.alternate&&!('stat' in act)&&!('tank' in act))
    }
  }
  assert.throws(()=>createQuay({build:build(42),quay:{}},3000))
})

test('with aim and path overrides disabled, Quay matches the speed-five Formation baseline',()=>{
  const a=createAgent(Formation,3000),b=createAgent(quay(undefined,{aim:0}),3000)
  for(let i=0;i<40;i++)assert.deepEqual(a(frame(i)),b(frame(i)))
})

test('mutation preserves the 33 point budget and is repeatable',()=>{
  const a=rng(929911000),b=rng(929911000),parents=stock()
  for(let i=0;i<100;i++){
    const p=mutate(a,parents,.95)
    assert.deepEqual(p,mutate(b,parents,.95))
    assert.deepEqual(p.build,build(52,p.build.stats))
    createAgent(p,3000)(frame(0))
  }
  const row={enemy:'Helm',ticks:130,hp:[112,0]}
  assert.ok(grade([{...row,result:1}]).fitness>grade([{...row,result:0}]).fitness)
})

test('balanced variant preserves legal builds and accounts for both specialists',async()=>{
  const {experiment}=await import('../season7/quay/balanced.js')
  const row={hp:[40,30],ticks:75}
  const draw=rng(929911001),stock=experiment.stock()
  for(let i=0;i<80;i++){
    const p=experiment.mutate(draw,stock,1)
    assert.deepEqual(p.build,build(52,p.build.stats))
    const act=createQuay(p,3000)
    for(const t of [0,1,2,3,4,6,9,11,12]){
      const a=act(frame(t))
      assert.ok(Number.isFinite(a.aimX)&&Math.abs(a.aimX)<=1)
      assert.ok(Number.isFinite(a.aimY)&&Math.abs(a.aimY)<=1)
    }
  }
  const a={...row,enemy:'Helm',result:1},b={...row,enemy:'Harbor',result:-1}
  assert.ok(experiment.grade([a,{...b,result:1}]).fitness>experiment.grade([a,b]).fitness)
})
