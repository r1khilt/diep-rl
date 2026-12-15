import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {read,save,file} from '../../season6/common.js'
import {path,validate,panels} from './collect.js'
import {width,history,horizons,odd} from './motion.js'

export function features(side,obs){
  const track=history(side),out=[]
  for(const [i,row] of obs.entries()){
    const q=track(row)
    if(!q||i<18||!q.X[12])continue
    const {a,b,X,nx,ny}=q
    assert.equal(X.length,width)
    const targets=[]
    for(const h of horizons){
      const p=obs[i+h/2]
      if(p?.length===5){
        assert.equal(p[0],row[0]+h)
        const u=p[1]+p[3]-a,v=p[2]+p[4]-b
        targets.push((u*nx+v*ny)/(8*h),(v*nx-u*ny)/(8*h),1)
      }else targets.push(0,0,0)
    }
    if(targets[2])out.push([...X,...targets])
  }
  return out
}
if(import.meta.main){
  const manifest=read('season7/monsoon/manifest.json'),parts={}
  for(const k of Object.keys(panels)){
    const p=read(path(k))
    assert.deepEqual(validate(k,p),manifest[k])
    const columns=width+3*horizons.length
    const data=new Float32Array(columns*manifest[k].visible)
    let n=0
    for(const {side,obs} of p.rows)for(const v of features(side,obs)){
      assert.ok(v.length===columns&&v.every(Number.isFinite))
      data.set(v,n++*columns)
    }
    const bytes=Buffer.from(data.buffer,0,n*columns*4)
    const sha256=createHash('sha256').update(bytes).digest('hex')
    parts[k]={n,columns,sha256}
    writeFileSync(file('runs/s7/monsoon-'+k+'.bin'),bytes)
    console.log(k,n,sha256)
  }
  save('runs/s7/monsoon-features.json',{manifest,parts,width,horizons,odd})
}
