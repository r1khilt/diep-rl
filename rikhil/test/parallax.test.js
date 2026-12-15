import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'
import {actions,camera,place,width,scale,warm,step} from '../season7/parallax/index.js'
import {values,planner,dynamics} from '../season7/parallax/network.js'
import {recipe} from '../season7/parallax/config.js'
import {schedule,signature,pack,bytes} from '../season7/parallax/shard.js'
import {analyze,plan} from '../season7/parallax/evaluate.js'

test('Training shard boundaries preserve opponents, seats and independent exploration',()=>{
  const all=schedule(recipe,100,18,960)
  assert.deepEqual(all,[...schedule(recipe,100,8,960),...schedule(recipe,108,10,960)])
  assert.equal(new Set(all.map(g=>g.policies[0].parallax.explore)).size,36)
  for(const m of recipe.modes)for(const o of Object.values(recipe.train))
    assert.deepEqual(all.filter(g=>g.condition===m&&g.policies[1]===o).map(g=>g.seat),[0,1])
  assert.throws(()=>schedule(recipe,999999,2,960))
  assert.throws(()=>schedule(recipe,100,5,961))
  assert.throws(()=>plan(933900000,1))
  assert.equal(new Set(plan(934100000,1).map(g=>g.seed)).size,30)
})

test('HP differences are outside the signed camera bytes and adjacent samples align',()=>{
  const x=Int8Array.from({length:width},(_,k)=>k%2?-126:126)
  const game={ticks:warm+step+1,decisions:[{t:warm,x,hp:[178,176],code:3},
    {t:warm+step,x,hp:[172.5,176.5],code:0}],hp:[172,164.125]}
  const buf=Buffer.from(pack(game).data,'base64')
  assert.equal(buf.length,bytes*2)
  assert.deepEqual(Array.from(x),Array.from({length:width},(_,i)=>buf.readInt8(i)))
  assert.equal(buf[width],3)
  assert.equal(buf.readInt16LE(width+1),5.5*64)
  assert.equal(buf.readInt16LE(width+3),-.5*64)
  assert.equal(buf.readInt16LE(bytes+width+3),12.375*64)
  game.decisions[1].t++
  assert.throws(()=>pack(game))
})

test('The optical state ignores health and hidden labels and falls back on a skipped frame',()=>{
  const a=camera(3000),b=camera(3000)
  const f={gridX:0,gridY:0,entities:[
    {color:15,sides:1,radius:34,x:370,y:0},
    ...[-33,33].map(y=>({color:15,sides:1,radius:10,x:340,y})),
    {color:15,sides:1,radius:14,x:318,y:0}]}
  for(let t=0;t<10;t++){
    const s=a(f,t),r=b({...f,seed:123,enemy:'Echo',get healthFraction(){throw Error('HUD')}},t)
    assert.deepEqual(s.encode(),r.encode())
    assert.equal(s.encode().length,width)
    assert.equal(s.encode()[0],scale)
  }
  assert.equal(a(f,12),undefined)
})

test('Every fan choice preserves movement and firing, and the no-op keeps the exact command',()=>{
  const a={dx:-1,dy:1,fire:true,aimX:.53,aimY:.02},s={d:300,group:2}
  assert.equal(place(a,s,0),a)
  for(let i=1;i<actions.length;i++){
    const q=place(a,s,i)
    assert.deepEqual([q.dx,q.dy,q.fire],[a.dx,a.dy,a.fire])
    assert.notEqual(q.aimY,a.aimY)
    assert.equal(place(a,null,i),a)
    const stop={...a,fire:false}
    assert.equal(place(stop,s,i),stop)
  }
  assert.equal(place(a,{...s,group:0},3),a)
})

test('Two-fan planning can prefer a delayed payoff over the greedy immediate choice',()=>{
  const step=x=>actions.map((_,j)=>{
    const q=new Float32Array(width+3)
    q[0]=1
    q[1]=j
    q[width+1]=x[1]===2&&j===4?3:j===1?1:0
    return q
  })
  const choose=depth=>{
    const v=values(step,new Float32Array(width),.88,depth,.008)
    return v.indexOf(Math.max(...v))
  }
  assert.equal(choose(1),1)
  assert.equal(choose(2),2)
})

test('Short simulator trace packs one record per decision and zero correction reproduces Ribbon',()=>{
  const task=schedule(recipe,2500,1,224)[0]
  const explored=duel(task)
  assert.equal(Buffer.from(pack(explored).data,'base64').length,bytes*explored.decisions.length)
  const [base,rival]=task.policies
  const pilot=duel({...task,policies:[recipe.pilot,rival]})
  const control=duel({...task,policies:[{...base,parallax:{constant:0}},rival]})
  assert.deepEqual(control,pilot)
})

test('Saved neural dynamics reproduce planning scores, checkpoint inputs and the paired report',()=>{
  const archive=read('season7/parallax/results.json'),saved=read('season7/parallax/local.json')
  const {parallax,...base}=saved
  assert.deepEqual(base,recipe.pilot)
  assert.equal(archive.training.hash,signature(recipe))
  assert.equal(archive.training.usage.jobs,48)
  assert.equal(archive.usage.jobs,180)
  assert.deepEqual(analyze(archive),archive.reports)
  const {network,depth,cost}=parallax
  assert.ok(archive.training.metrics.scoresError<3e-6)
  const x=new Int8Array(width)
  x[0]=scale
  const scores=values(dynamics(network),Float32Array.from(x,v=>v/scale),network.gamma,depth,cost)
  assert.equal(planner(network,depth,cost)(x),scores.indexOf(Math.max(...scores)))
  assert.throws(()=>planner(network,3,cost))
  assert.throws(()=>dynamics({...network,hidden:0}))
  assert.equal(typeof createAgent(saved,3000),'function')
})
