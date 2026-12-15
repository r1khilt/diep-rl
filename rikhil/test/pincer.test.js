import test from 'node:test'
import assert from 'node:assert/strict'
import {get,verify} from '../season7/pincer/replay.js'
import {createPincer,watch} from '../season7/pincer/index.js'
import {pressure,geometry,predict} from '../season7/pincer/features.js'
import {reinforce} from '../season7/pincer/reinforce.js'
import {allowed,pilots} from '../season7/pincer/roster.js'
import {policy} from '../season7/pincer/pool.js'
import {configs} from '../season7/pincer/choice.js'
import {informative} from '../season7/pincer/fit.js'
const scene=t=>({tick:t,healthFraction:1,alive:true,gridX:-102,gridY:33,entities:[
  {color:15,sides:1,radius:31,x:390,y:170},{color:2,sides:1,radius:16,x:55,y:10},
  {color:15,sides:1,radius:13,x:250-t*3,y:54},{color:15,sides:1,radius:9,x:290-t*4,y:44}
]})
test('Pincer tracks the Factory camera scale and finite relative pressure without hidden fields',()=>{
  const observe=watch()
  observe(scene(0))
  const s=observe(scene(1))
  assert.equal(s.team.length,1)
  assert.equal(s.rounds.length,2)
  assert.ok(s.rounds.every(q=>q.known&&q.u<0))
  assert.equal(geometry(s,650).length,14)
  const v=pressure(s,scene(1),650)
  assert.equal(v.length,30)
  assert.ok(v.every(Number.isFinite))
  assert.throws(()=>createPincer({...pilots.Maple,pincer:{}},3000))
})
test('reinforcements select the clearer side, keep movement and release only on their command tick',()=>{
  const move={dx:1,dy:-1,aimX:.1,aimY:.2,fire:true}
  const s={x:0,y:0,t:24,age:0,nx:1,ny:0,team:[],rounds:[{x:147,y:78,u:-19,v:0,r:13}]}
  const q=reinforce(s,{delay:0},move)
  assert.ok(q.aimY<0&&Math.abs(q.aimY)<=1)
  assert.equal(q.dx,move.dx)
  assert.equal(q.dy,move.dy)
  assert.equal(reinforce({...s,t:25},{delay:0},move),move)
  assert.equal(reinforce({...s,age:6},{delay:0},move),move)
  assert.equal(reinforce({...s,team:Array(6)},{delay:0},move),move)
})
test('camera offset and repeated frames never change the one-shot decision',()=>{
  const q=get('armed'),calls=[]
  const player=createPincer(q,3000,x=>calls.push(x)),other=createPincer(q,3000)
  const base=createPincer(policy(configs.Early),3000)
  assert.deepEqual(player(null),{})
  for(let t=0;t<85;t++){
    const f=scene(t),a=player(f)
    if(t<24)assert.deepEqual(a,base(f))
    assert.deepEqual(a,other({...f,tick:t+900}))
    assert.equal(player({...f,entities:[]}),a)
    assert.ok(Number.isFinite(a.aimX)&&Number.isFinite(a.aimY)&&Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
  }
  assert.equal(calls.length,1)
  assert.equal(calls[0].length,30)
})
test('all training interventions are compared on the same decisions and independent test starts',()=>{
  const seen=new Set()
  for(const name of ['survey','strip','choice','train','launch','aligned','arm']){
    const {seed,n,rows,usage}=get(name)
    allowed(seed,n)
    for(let j=0;j<n;j++){
      assert.ok(!seen.has(seed+j))
      seen.add(seed+j)
    }
    if(!rows)continue
    const summary=get(name==='train'?'tune':'arm-fit')
    assert.equal(summary.info,rows.filter(informative).length)
    const played=rows.flatMap(r=>name==='arm'&&!r.x?r.branches.slice(0,1):r.branches)
    assert.equal(usage.jobs,played.length)
    assert.equal(usage.ticks,played.reduce((s,b)=>s+b[1],0))
  }
  for(const {seed,n} of Object.values(get('confirm').panels)){
    allowed(seed,n)
    for(let j=0;j<n;j++){
      assert.ok(!seen.has(seed+j))
      seen.add(seed+j)
    }
  }
  assert.throws(()=>allowed(1259999999,2))
})
test('opening fit collapses to the fixed Early tactic on every saved opening',()=>{
  assert.deepEqual(get('early'),policy(configs.Early))
  const {model}=get('local').pincer
  const data=get('train')
  assert.ok(data.rows.every(r=>data.ids[predict(model,r.x)]==='Early'))
})
test('all confirmation scores, intervals, repeat tests and work counts reproduce',()=>{
  const input=get('confirm')
  verify(input)
  input.results.standard.Tidal.totals.Early.records[0][0]=77
  assert.throws(()=>verify(input))
})
