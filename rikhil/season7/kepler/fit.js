import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes,compile} from './network.js'
import {dim,token,capacity,width,unroll,horizons,odd} from './vision.js'

export const hp={hidden:32,token:16,lr:.003,epochs:12,batch:80,beta:.10,seed:1799340000}
function source(m,expected){
  assert.equal(m.key,expected)
  const q=read('season7/kepler/'+expected+'-traces.json')
  assert.equal(m.source,digest(q))
  assert.equal(m.hash,q.hash)
  assert.deepEqual([m.width,m.dim,m.token,m.capacity,m.unroll,m.horizons,m.odd],
    [width,dim,token,capacity,unroll,horizons,odd])
  assert.ok(m.frames<=q.frames&&m.frames>=m.groups&&m.frames<=m.groups*unroll)
  assert.ok(m.frames>=m.hidden&&m.frames>=m.withObjects)
  for(const key of ['sha256','lengths'])assert.match(m[key],/^[a-f0-9]{64}$/)
}
export function assemble(mixed=false){
  const entries={}
  let data,diagnostic
  for(const mode of (mixed?['both']:modes)){
    entries[mode]=[0,1].map(i=>{
      const q=read('runs/s7/kepler-fit-'+(mixed?'mixed-':'')+mode+'-'+i+'.json')
      assert.equal(q.mode,mode)
      assert.deepEqual(q.hp,hp)
      assert.deepEqual(q.data,data??=q.data)
      assert.deepEqual(q.diagnostic,diagnostic??=q.diagnostic)
      const {seed,state,report,curve,probes}=q
      return {seed,state,report,curve,probes}
    })
  }
  return {hp,data,diagnostic,entries}
}
export function audit(q,mixed=false){
  assert.deepEqual(q.hp,hp)
  assert.equal(q.data.length,mixed?2:1)
  q.data.forEach((s,i)=>source(s,['learn','regular'][i]))
  source(q.diagnostic,'tune')
  assert.deepEqual(Object.keys(q.entries),mixed?['both']:modes)
  let worst=0,frames=0
  const models={}
  for(const [mode,nets] of Object.entries(q.entries)){
    assert.equal(nets.length,2)
    models[mode]={mode,models:nets.map(({seed,state,curve,report,probes},i)=>{
      assert.equal(seed,hp.seed+i)
      assert.ok(curve.length===hp.epochs&&curve.every(v=>Number.isFinite(v)&&v>=0))
      assert.equal(report.all.count[0],q.diagnostic.frames)
      assert.equal(report.hidden.count[0],q.diagnostic.hidden)
      for(const part of ['all','hidden','visible'])for(const values of Object.values(report[part]))
        assert.ok(values.length===horizons.length&&values.every(v=>Number.isFinite(v)&&v>=0))
      const step=compile(mode,state)
      assert.deepEqual(probes.map(v=>v.x.length),[1,2,4,8,12,17,24,32])
      for(const {x,y} of probes){
        assert.equal(x.length,y.length)
        for(const [j,point] of x.entries()){
          const guess=step(point,j===0)
          assert.equal(guess.length,y[j].length)
          for(let k=0;k<guess.length;k++)worst=Math.max(worst,Math.abs(guess[k]-y[j][k]))
          frames++
        }
      }
      return state
    })}
  }
  assert.ok(worst<2e-5,'Numerical disagreement '+worst)
  return {models,worst,frames}
}
export const path=mixed=>'season7/kepler/'+(mixed?'mixed':'fit')+'.json'
export const load=(mixed=false)=>audit(read(path(mixed)),mixed)
if(import.meta.main){
  const [op,key='matched']=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op)&&['matched','mixed'].includes(key))
  const mixed=key==='mixed'
  const q=op==='export'?assemble(mixed):read(path(mixed))
  const {frames,worst}=audit(q,mixed)
  console.log('Verified',frames,'frames, maximum absolute difference',worst)
  for(const [mode,nets] of Object.entries(q.entries)){
    const list=nets.map(x=>x.report.all.lateral)
    console.log(mode,horizons.map((h,j)=>((list[0][j]+list[1][j])/2).toFixed(2)).join(' '))
  }
  if(op==='export')save(path(mixed),q)
}
