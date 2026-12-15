import test from 'node:test'
import assert from 'node:assert/strict'
import {get,selection,confirmation,components,negatives} from '../season7/bastion/replay.js'
import {aurora,check} from '../season7/bastion/roster.js'
import {clock,createBastion,watch} from '../season7/bastion/index.js'
import {createAgent} from '../season4/agents.js'
const shot=(r,theta,radius=10)=>({x:r*Math.cos(theta),y:r*Math.sin(theta),sides:1,radius,color:2})
const pulses=[0,3,6,8,11,14]
const volley=(t,delay)=>{
  const group=pulses.indexOf((t-delay+16)%16)
  return group<0?[]:group===0?[shot(65,0,14)]:[shot(53,.5+group*Math.PI/12),shot(53,.5-group*Math.PI/12)]
}
function frame(t){
  return {tick:t,alive:true,gridX:-38,gridY:137,healthFraction:1,entities:[
    {x:450-t*2,y:105+t,sides:4,radius:31,color:15},
    {x:310-t,y:45+t,sides:1,radius:17,color:15},
    {x:190,y:90,sides:1,radius:9,color:15},...volley(t,2)]}
}
test('release group is tied to the command window even when sample cadence and input delay differ',()=>{
  for(const [step,delay] of [[1,2],[2,2],[2,4],[2,6]]){
    const timer=clock()
    for(let t=0;t<65;t+=step){
      const s=timer(t,volley(t,delay))
      if(t<delay)continue
      assert.equal(s.offset,delay)
      assert.equal(s.delay,delay)
      assert.equal(s.active,pulses.some(p=>(p-t%16+16)%16<step))
      if(s.active)assert.equal(pulses[s.group],(t+s.skip)%16)
      assert.equal(s.broken,false)
    }
  }
  const timer=clock()
  timer(0,[]);timer(2,[])
  assert.ok(timer(5,[]).broken&&timer(7,[]).broken)
})
test('Factory detection needs both shapes and disables permanently after seeing a round rival',()=>{
 const observe=watch()
 assert.equal(observe({...frame(0),entities:frame(0).entities.slice(0,1)}),undefined)
 assert.ok(observe(frame(2)))
 const q={x:42,y:0,radius:34,color:15,sides:1}
 assert.equal(observe({...frame(4),entities:[...frame(4).entities,q]}),undefined)
 assert.equal(observe(frame(6)),undefined)
 const noBox=watch()
 assert.equal(noBox({...frame(0),entities:frame(0).entities.slice(1)}),undefined)
})
test('registered controller keeps Aurora on full-rate and intervenes only on eligible camera ticks',()=>{
 const selected=get('local')
 for(const step of [1,2]){
   const a=createAgent(aurora,3000),b=createAgent(selected,3000),calls=[]
   const c=createBastion(selected,3000,createAgent(aurora,3000),s=>calls.push(s.t))
   const offset=createAgent(selected,3000)
   let changed=0
   for(let t=0;t<72;t+=step){
     const f=frame(t),base=a(f),out=b(f)
     assert.deepEqual(c(f),out)
     assert.equal(b({...f,entities:[]}),out)
     assert.deepEqual(offset({...f,tick:t+1350}),out)
     assert.ok(Number.isFinite(out.aimX)&&Math.abs(out.aimX)<=1&&Math.abs(out.aimY)<=1)
     if(step===1)assert.deepEqual(out,base)
     else if(out.aimX!==base.aimX)changed++
   }
   if(step===2)assert.ok(calls.length>0&&changed>0)
   else assert.equal(calls.length,0)
 }
 assert.throws(()=>createBastion({...selected,build:{tank:14,stats:aurora.build.stats}},3000,()=>({})))
})
test('no camera gaps or stale targets can reactivate the regular cadence policy',()=>{
 const selected=get('local'),base={dx:0,dy:1,aimX:0,aimY:1,fire:true}
 const bot=createBastion(selected,3000,()=>base)
 bot(frame(0));bot(frame(2))
 assert.equal(bot(frame(5)),base)
 assert.equal(bot(frame(7)),base)
 const other=createBastion(selected,3000,()=>base)
 other(frame(0));other(frame(2))
 for(let t=4;t<70;t+=2){
   const out=other({...frame(t),entities:[]})
   if(t>62)assert.equal(out,base)
 }
})
test('all development, confirmation and component schedules use disjoint start blocks',()=>{
 const seen=new Set()
 const add=({seed,n,conditions})=>{
   const count=conditions.length*n
   check(seed,count)
   for(let i=0;i<count;i++){assert.ok(!seen.has(seed+i));seen.add(seed+i)}
 }
 for(const name of ['base','probe','check','range'])add(get(name))
 get('select').selectors.forEach(add)
 Object.values(get('confirm').panels).forEach(add)
 add(get('ablate').spec)
 const data=get('negative').settings
 add({...data,conditions:[...data.conditions,'standard']})
 assert.throws(()=>check(1309999999,2))
})
test('selection replay and compact records reproduce paired confidence intervals and reject corruption',()=>{
 selection(get('select'))
 const data=get('confirm')
 confirmation(data)
 data.results.primary.records.base[0][0]=77
 assert.throws(()=>confirmation(data))
 components(get('ablate'))
 negatives(get('negative'))
})
