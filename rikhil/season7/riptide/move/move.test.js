import test from 'node:test'
import assert from 'node:assert/strict'
import {H} from '../../breakwater/fan.js'
import {dirs} from '../../breakwater/plan.js'
import {createMove,routes} from './index.js'

test('two-stage paths integrate drag and the delayed turn for each direction',()=>{
  const delay=2,turn=6,paths=routes(delay,turn)
  assert.equal(paths.length,27)
  for(const path of paths){
    const a=dirs[path.i]
    let x=0,y=0,u=0,v=0
    for(let h=1;h<=H;h++){
      const bend=h>delay+turn?path.bend:0
      u=.9*u+(h<=delay?0:.1*(bend?-bend*a.y:a.x))
      v=.9*v+(h<=delay?0:.1*(bend?bend*a.x:a.y))
      x+=u;y+=v
      assert.ok(Math.abs(x-path.x[h])<1e-10&&Math.abs(y-path.y[h])<1e-10)
    }
  }
})
const action=Object.freeze({dx:0,dy:0,aimX:-.3,aimY:.2,fire:true})
const state={t:80,x:0,y:0,ux:0,uy:0,vx:0,vy:0,nx:1,ny:0,d:425}
const field={pressure:0,scores:Array(9).fill(0)}
function decide(bot,s=state,foes=[],healthFraction=1){
  return bot({healthFraction},s,{foes},field,field,{},6,550,action)
}
test('steering preserves aim and buttons, and avoids a projected crossing',()=>{
  const bot=createMove({slide:0,avoid:18,margin:34},2500)
  assert.deepEqual(decide(bot),{...action,dx:1,dy:0})
  const x=Array.from({length:H+1},(_,h)=>330-h*19)
  const shot={start:0,x,y:x.map(()=>30),r:14,bank:x.map(()=>1),power:1}
  const evasive=decide(bot,{...state,t:81},[shot])
  assert.deepEqual(evasive,{...action,dx:evasive.dx,dy:-1})
  assert.ok([-1,0,1].includes(evasive.dx))
  assert.equal(decide(bot,{...state,t:82},[{...shot,y:x.map(()=>-30)}]).dy,1)
})
test('recent damage changes preferred spacing for 24 ticks',()=>{
  const bot=createMove({slide:0},2500)
  assert.equal(decide(bot).dx,1)
  for(const t of [81,104,105]){
    assert.equal(decide(bot,{...state,t},[],.9).dx,t===105?1:-1)
  }
})

test('Adapt requires a recognized fan and uninterrupted timing before replacing steering',async()=>{
  const {createAdapt}=await import('../../adapt/index.js')
  const {launch,muzzle,cruise,rad}=await import('../../breakwater/fan.js')
  const build={tank:42,stats:[0,7,7,7,7,3,2,0]}
  for(const [fan,gap] of [[true,57],[false,57],[true,21]]){
    const calls=[],steer=createMove({},2500)
    const actor=createAdapt({build,adapt:{spin:1}},2500,()=>action,null,{
      steer(...args){calls.push(args[1].t);return steer(...args)}
    })
    for(let t=0;t<80;t++){
      if(t===gap)continue
      const entities=[{x:425,y:0,color:15,radius:34,sides:1}]
      if(fan)for(const y of [0,-26,26])entities.push({x:373,y,color:15,radius:y?10:14,sides:1})
      const g=launch.indexOf((t+14)%16)
      if(t>=2&&g>=0)for(const sign of g?[-1,1]:[1]){
        const d=muzzle[g]+.1*cruise
        entities.push({x:d*Math.cos(g*rad),y:sign*d*Math.sin(g*rad),radius:g?10:14,color:2,sides:1})
      }
      const f={alive:true,healthFraction:1,gridX:0,gridY:0,tick:t+300,entities}
      const command=actor(f)
      assert.equal(actor(f),command)
      if(!fan||t<48||t>gap)assert.equal(command,action)
    }
    assert.deepEqual(calls,fan&&gap>48?Array.from({length:gap-48},(_,i)=>48+i):[])
  }
})

test('confirmation balances layouts and seats and keeps starts apart across blocks',async()=>{
  const {schedule}=await import('./search.js')
  const seen=new Set()
  for(const [id,n] of [6,5,12,8,16,32].entries()){
    const jobs=schedule(id,n,1500),counts={}
    for(let k=0;k<jobs.length;k+=2){
      const {seed,enemy,map,mode,seat}=jobs[k]
      assert.ok(seed>=1902900000&&seed<1902950000&&!seen.has(seed))
      seen.add(seed)
      assert.equal(mode,'clean')
      assert.equal(seat,0)
      assert.deepEqual({...jobs[k],seat:1},jobs[k+1])
      const key=enemy+'/'+map
      counts[key]=(counts[key]??0)+1
    }
    if(id===5)assert.deepEqual(Object.values(counts),Array(8).fill(8))
  }
})

test('the saved outcomes reproduce selection and the paired comparison',async()=>{
  const {read}=await import('../../../season6/common.js')
  const {review}=await import('./report.js')
  const {summarize}=await import('./search.js')
  const {interval}=await import('../../stats.js')
  const records=read('season7/riptide/move/results.json')
  const tables=review(records)
  assert.equal(tables.flatMap(row=>Object.values(row)).flat().length,1096)
  const {Curl,Adapt}=tables[5]
  assert.equal(summarize(Curl).score,72/128)
  assert.equal(summarize(Adapt).score,59.5/128)
  assert.deepEqual(interval(Curl,Adapt),{mean:12.5/128,lo:2/128,hi:22.5/128,starts:64})
  records[5].results.Curl.pop()
  assert.throws(()=>review(records))
})
