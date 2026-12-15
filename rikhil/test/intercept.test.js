import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {compile,bins,mid,reflect,width} from '../season7/intercept/network.js'
import {geometry,recorder,choose,createIntercept,utility,horizon} from '../season7/intercept/index.js'
import {recipe} from '../season7/intercept/config.js'
import {pack,bytes,signature,schedule as training} from '../season7/intercept/shard.js'
import {packet,schedule,analyze} from '../season7/intercept/evaluate.js'

const model=read('season7/intercept/local.json')
const net=model.intercept.net
const c=recipe('pilot'),fire={dx:1,dy:0,fire:true,aimX:.45,aimY:0}
const near=(x,y,eps=1e-9)=>assert.ok(Math.abs(x-y)<eps,x+' != '+y)
const target=(t=0,y=0)=>({t,d:375,x:0,y:0,rx:375,ry:y,vx:0,vy:0,ux:0,uy:0,nx:1,ny:0})
const probs=i=>Float64Array.from({length:bins},(_,j)=>+(j===i))

test('Exported categorical network reflects every bin, stays finite and normalizes',()=>{
  const x=Array.from({length:width},(_,i)=>Math.round(115*Math.sin(i)))
  const predict=compile(net),p=predict(x),q=predict(reflect(x))
  assert.equal(p.length,bins)
  near(p.reduce((s,x)=>s+x),1)
  for(const [i,v] of p.entries()){
    assert.ok(v>=0&&v<=1)
    near(v,q[bins-1-i])
  }
  assert.throws(()=>compile({...net,temperature:0}))
  assert.throws(()=>compile({...net,layers:net.layers.slice(1)}))
  assert.throws(()=>predict(x.slice(1)))
})

test('Travel horizon covers the camera edge and discretization adapts with distance',()=>{
  const geo=d=>geometry({...target(),rx:d,d},0,fire)
  const close=geo(150),far=geo(895)
  assert.ok(close.h>=2&&close.h<far.h&&far.h>23&&far.h<=horizon)
  assert.ok(close.scale<far.scale)
  near(close.line,0)
  near(far.r,895)
  const moving=geometry({...target(),vy:5},3,fire)
  assert.ok(moving.line>0&&moving.y>0)
})

test('A bimodal prediction selects the more probable turn instead of its empty center',()=>{
  const q={g:1,r:600,h:27,scale:10,line:0,base:0}
  const p=probs(mid-7)
  p[mid-7]=.4;p[mid+7]=.6
  const a=choose(target(),q,p,[],{tie:.01,rate:.56,block:.8,protect:2.6})
  assert.ok(a>0&&utility(q,p,a)>utility(q,p,0))
  assert.equal(choose(target(),q,probs(mid),[],{tie:.01}),0)
})

test('Delayed labels are camera-relative, causal and discarded across gaps',()=>{
  const log=recorder(),s=target(),geo=geometry(s,0,fire),x=Array(width).fill(0)
  log.step(s);log.push(s,geo,x)
  for(let t=1;t<geo.h;t++)log.step(target(t,2*t))
  assert.equal(log.rows.length,0)
  log.step({...target(geo.h,12),y:18})
  assert.equal(log.rows.length,1)
  near(log.rows[0].offset,30)
  log.push(target(geo.h),geo,x)
  log.step(undefined)
  for(let t=geo.h+1;t<=geo.h*2;t++)log.step(target(t,7))
  assert.equal(log.rows.length,1)
})

test('A new actor ignores metadata, preserves movement and fire, and handles a skipped frame',()=>{
  const act=createIntercept({...model,intercept:{...model.intercept,collect:true}},3000,()=>fire)
  const frame=tick=>{
    const entities=[[34,415,0],[10,375,33],[10,375,-33],[14,365,0]]
      .map(([radius,x,y])=>({color:15,sides:1,radius,x,y}))
    if(tick%16===2)entities.push({color:2,sides:1,radius:14,x:65,y:0})
    return {tick,alive:true,gridX:0,gridY:0,entities,get healthFraction(){throw Error('HUD')},
      get seed(){throw Error('seed')},get enemy(){throw Error('identity')}}
  }
  for(let t=0;t<156;t++){
    const f=frame(t),a=act(f)
    assert.equal(act(f),a)
    assert.deepEqual([a.dx,a.dy,a.fire],[fire.dx,fire.dy,fire.fire])
    assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
    if(t<64)assert.equal(a,fire)
  }
  assert.ok(act.sample().active>0)
  assert.equal(act(frame(157)),fire)
  assert.equal(act(frame(158)),fire)
})

test('Record mode copies the exact stock trajectory and exports bounded feature bytes',()=>{
  const control=w=>duel(job(w,c.train.Tidal,1180950000,0,'standard',450))
  const {sample,...recorded}=control({...c.pilot,intercept:{mode:'record'}})
  assert.deepEqual(recorded,control(c.pilot))
  assert.ok(sample.rows.length>0)
  const packed=pack({...recorded,sample})
  const data=Buffer.from(packed.data,'base64')
  assert.equal(data.length,packed.n*bytes)
  const first=sample.rows[0]
  for(let i=0;i<width;i++)assert.equal(data.readInt8(i),first.x[i])
  near(first.offset,data.readInt16LE(width)/16,.032)
  near(first.scale,data.readUInt16LE(width+2)/256,.002)
  assert.equal(data[width+9],first.h)
})

test('Shard boundaries preserve schedule, paired seats and the held roster',()=>{
  const f=recipe('full')
  const all=training(f,0,32)
  assert.deepEqual(all,[...training(f,0,12),...training(f,12,20)])
  for(const rival of Object.values(f.train))for(const m of f.modes){
    const games=all.filter(g=>g.policies[1]===rival&&g.condition===m)
    assert.deepEqual(games.map(g=>g.seat),[0,1,0,1])
  }
  assert.throws(()=>training(f,f.starts,1))
  assert.throws(()=>training({...f,seed:1188000000},0,1))
})

test('The Python export matches JS and inactive comparisons reject different outcomes',()=>{
  const {training}=read('season7/intercept/pilot.json')
  assert.equal(signature(c),training.hash)
  const s=packet(c,{...training,model},1189800000,1)
  const starts=schedule(s)
  assert.equal(new Set(starts.map(i=>i.seed)).size,32)
  assert.throws(()=>schedule({...s,seed:c.seed}))
  assert.throws(()=>packet(c,{...training,model,hash:'changed'},s.seed,1))
  const SafeStill=starts.flatMap(i=>[0,1].map(seat=>({...i,seat,result:0,timeout:true,ticks:44,hp:[178,178]})))
  const copy=()=>SafeStill.map(g=>({...g,sample:{frames:44,active:0,changed:0,shift:0,adjusted:0}}))
  const records={SafeStill,Coast:copy(),Intercept:copy()}
  assert.equal(analyze(s,records).Intercept.delta.mean,0)
  records.Intercept[12].result=1
  assert.throws(()=>analyze(s,records))
})

test('Linear lead projects full Cartesian velocity while coasting decays',async()=>{
  const {linear}=await import('../season7/intercept/linear.js')
  const s={...target(),vx:-1,vy:6,ux:2,uy:3}
  const geo=geometry(s,1,fire),pred=linear(s,geo)
  near(pred.x,s.rx-s.ux-geo.h)
  near(pred.y,s.ry-s.uy+6*geo.h)
  assert.ok(pred.line>geo.line)
  assert.equal(pred.tilt,geo.tilt)
  near(pred.line+pred.base,geo.line+geo.base)
})

test('The optional comparison rejects mismatched training volumes and preserves the original pilot',async()=>{
  const {comparison}=await import('../season7/intercept/challenge.js')
  const {training}=read('season7/intercept/pilot.json')
  const fit={...training,model},variant={...fit,variant:'robust'}
  const spec=comparison(c,fit,variant,1189800000,1)
  assert.deepEqual(spec.models.Intercept,spec.models.Robust)
  assert.deepEqual(Object.keys(spec.models),['SafeStill','Coast','Intercept','Robust'])
  assert.throws(()=>comparison(c,fit,{...variant,usage:{games:2}},1189800000,1))
})
