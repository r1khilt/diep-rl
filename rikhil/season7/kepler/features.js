// The teacher supplies future positions only after the current camera has
// been encoded. Each example sequence starts at an actual inference reset.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {closeSync,openSync,writeSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {plan} from '../polar/bench.js'
import {panels,readChunk,validate} from './collect.js'
import {observe,width,horizons,capacity,token,dim,unroll,odd} from './vision.js'

export const columns=width+3*horizons.length
export function label(q,labels){
  const Y=[]
  for(const h of horizons){
    const row=labels[q.t+h]
    if(!row)Y.push(0,0,0)
    else{
      const x=row[2]-q.a,y=row[3]-q.b,b=8*(h+q.age)
      Y.push((x*q.nx+y*q.ny)/b,(y*q.nx-x*q.ny)/b,1)
    }
  }
  return Y
}
export function encode(row){
  const {side,obs,labels}=row,step=observe(side),groups=[]
  let seq
  for(const frame of obs){
    const q=step(frame)
    if(!q)continue
    assert.equal(q.X.length,width)
    const Y=label(q,labels)
    if(!Y[2])break
    if(q.reset){seq=[];groups.push(seq)}
    seq.push([...q.X,...Y])
    assert.ok(seq.length<=unroll)
  }
  return groups
}
export function prepare(k){
  const manifest=read('season7/kepler/'+k+'-traces.json')
  const jobs=plan(panels[k]),hash=digest(panels[k])
  assert.equal(manifest.jobs,jobs.length)
  assert.equal(manifest.hash,hash)
  const sum=createHash('sha256'),fd=openSync(file('runs/s7/kepler-'+k+'.bin'),'w')
  const lengths=[]
  let frames=0,hidden=0,withObjects=0
  try{
    for(let j=0;j<jobs.length;j+=16){
      const q=readChunk(k,j)
      assert.equal(digest(q),manifest.checks[j/16])
      assert.deepEqual(q.group,jobs.slice(j,j+16))
      for(const [i,row] of q.rows.entries()){
        assert.deepEqual(validate(panels[k],jobs[j+i],row),manifest.summary[j+i])
        for(const seq of encode(row)){
          const array=new Float32Array(seq.length*columns)
          for(const [t,r] of seq.entries()){
            assert.ok(r.length===columns&&r.every(Number.isFinite))
            array.set(r,t*columns)
            hidden+=+(r[13]>0)
            withObjects+=+(r[dim]>0)
          }
          const bytes=Buffer.from(array.buffer)
          assert.equal(writeSync(fd,bytes),bytes.length)
          sum.update(bytes)
          frames+=seq.length
          lengths.push(seq.length)
        }
      }
    }
  }finally{closeSync(fd)}
  save('runs/s7/kepler-'+k+'-lengths.json',lengths)
  const meta={key:k,source:digest(manifest),hash,frames,hidden,withObjects,groups:lengths.length,
    lengths:digest(lengths),columns,width,dim,token,capacity,unroll,odd,horizons,sha256:sum.digest('hex')}
  save('runs/s7/kepler-'+k+'-meta.json',meta)
  console.log(k,frames,hidden,withObjects,lengths.length,meta.sha256)
}
if(import.meta.main)for(const key of process.argv.slice(2)){
  assert.ok(Object.hasOwn(panels,key))
  prepare(key)
}
