// Paired test of the exported ensemble and Monsoon on the same usable
// camera observations. True future positions are read only for scoring.
import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {compile as prior,vector} from '../monsoon/index.js'
import {history} from '../monsoon/motion.js'
import {Lumen} from '../lumen/recipe.js'
import {observe,horizons} from './vision.js'
import {predict} from './index.js'
import {compile} from './network.js'
import {readChunk} from './collect.js'
import {load} from './fit.js'

function ensemble({mode,models}){
  const nets=models.map(w=>compile(mode,w))
  return q=>{
    const out=new Float64Array(3*horizons.length)
    for(const f of nets){
      const v=f(q.X,q.reset)
      for(let i=0;i<v.length;i++)out[i]+=v[i]/nets.length
    }
    return out
  }
}
export function paired(){
  const {models}=load(),mixed=load(true).models.both
  const variants={Flat:models.flat,Pool:models.pool,Attention:models.attention,Memory:models.memory,Kepler:models.both,Mixed:mixed}
  const steps=Object.fromEntries(Object.entries(variants).map(([id,v])=>[id,ensemble(v)]))
  const old=prior(Lumen.lumen.motion)
  const stats={}
  const manifest=read('season7/kepler/tune-traces.json')
  for(let j=0;j<manifest.jobs;j+=16){
    const chunk=readChunk('tune',j)
    assert.equal(manifest.checks[j/16],digest(chunk))
    for(const {side,obs,labels} of chunk.rows){
      const track=observe(side),past=history(side)
      for(const row of obs){
        const [t,x,y,,items]=row,body=items.find(o=>o[2]===34&&o[3]===1&&o[4])
        const ref=past(body?[t,x,y,body[0],body[1]]:[t,x,y]),q=track(row)
        if(!q)continue
        const est=Object.fromEntries(Object.entries(steps).map(([id,f])=>[id,f(q)]))
        if(!ref?.X[12]||t-obs[0][0]<36)continue
        const pv=old(ref.X)
        for(const h of [4,8,16,24,32,40,48,56]){
          const truth=labels[t+h]
          if(!truth)continue
          const bucket=stats[h]??={}
          function add(id,z){
            const u=z.x-truth[2],v=z.y-truth[3],lateral=Math.abs(q.nx*v-q.ny*u)
            const r=bucket[id]??={n:0,lateral:0,distance:0,within:0}
            r.n++;r.lateral+=lateral;r.distance+=Math.hypot(u,v);r.within+=+(lateral<44)
          }
          add('Monsoon',vector(ref,pv,h))
          for(const [id,pred] of Object.entries(est))add(id,predict(q,pred,h))
        }
      }
    }
  }
  for(const [h,bucket] of Object.entries(stats)){
    for(const [id,r] of Object.entries(bucket)){
      for(const k of ['lateral','distance','within'])r[k]/=r.n
      assert.ok(r.n===bucket.Monsoon.n&&r.n>0&&Number.isFinite(r.lateral))
    }
    console.log(h,bucket.Monsoon.n,...Object.values(bucket).map(r=>r.lateral.toFixed(2)))
  }
  return {source:digest(manifest),stats}
}
if(import.meta.main)save('season7/kepler/diagnostic.json',paired())
