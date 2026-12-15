import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job} from '../league.js'
import {width} from './network.js'
export const bytes=width+13
export const signature=c=>createHash('sha256').update(JSON.stringify({bytes,c})).digest('hex')
export const split=j=>['train','train','train','train','train','validation','calibration','test'][Math.floor(j/16)%8]
export function schedule(c,start,n){
  assert.ok(c.version===1&&[start,n,c.seed,c.starts,c.limit].every(Number.isSafeInteger)&&start>=0&&n>0&&
    start+n<=c.starts&&c.seed>=1270000000&&c.seed+c.starts<=1278000000&&c.limit>128&&c.limit<=1500)
  assert.ok([1,2].includes(c.wave)&&!!c.behavior===(c.wave===2))
  const enemies=Object.keys(c.train)
  assert.ok(enemies.length===4&&enemies.every(k=>!c.held[k]))
  return Array.from({length:n*2},(_,i)=>{
    const j=start+(i>>1),seat=i%2,mode=c.modes[(j>>2)%4]
    const varied=split(j)==='train'&&(j+(j>>2)+(j>>4))%2===0
    const explore=varied?1275000000+(c.wave-1)*1000000+2*(c.seed%1000000+j)+seat:undefined
    const actor={...c.pilot,orbitals:{record:true,...(c.behavior?{model:c.behavior}:{}),...(varied?{explore}:{})}}
    return job(actor,c.train[enemies[j%4]],c.seed+j,seat,mode,c.limit)
  })
}
export function pack(g,task){
  assert.deepEqual([g.seed,g.seat,g.condition,g.limit],[task.seed,task.seat,task.condition,task.limit])
  const {rows,active,randomized,changed}=g.sample
  const varied=task.policies[0].orbitals.explore!==undefined
  assert.ok(rows.length<=active&&(varied||!randomized))
  const data=Buffer.alloc(rows.length*bytes)
  for(const [i,q] of rows.entries()){
    const {x,action,intended,delta}=q.x
    assert.ok(x.length===width&&x.every(v=>Number.isInteger(v)&&Math.abs(v)<=120))
    assert.ok([action,intended,q.scale,q.r,q.offset,q.base].every(Number.isFinite)&&Math.abs(action)<=1&&Math.abs(intended)<=1)
    assert.ok(varied||!delta)
    let k=i*bytes
    for(const v of x)data.writeInt8(v,k++)
    data.writeInt8(Math.round(action*120),k)
    data.writeInt8(Math.round(intended*120),k+1)
    data.writeInt8(delta,k+2)
    data.writeInt16LE(Math.round(q.offset*16),k+3)
    data.writeUInt16LE(Math.round(q.scale*256),k+5)
    data.writeUInt16LE(Math.round(q.r*16),k+7)
    data.writeInt16LE(Math.round(q.base*8192),k+9)
    data.writeUInt8(q.g,k+11);data.writeUInt8(q.h,k+12)
  }
  return {seed:g.seed,seat:g.seat,condition:g.condition,ticks:g.ticks,active,randomized,changed,varied,n:rows.length,
    data:data.toString('base64')}
}
export async function collect(c,start,n,output){
  const hash=signature(c),jobs=schedule(c,start,n),games=[]
  let labels=0
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(12,usage.workers*4)
    for(let j=0;j<jobs.length;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const results=await play(jobs.slice(j,j+batch))
      for(const [i,g] of results.entries()){
        const row=pack(g,jobs[j+i])
        labels+=row.n
        games.push(row)
      }
      const done=games.length===jobs.length
      if(done||j%(8*batch)===0){
        console.log(c.wave,usage.jobs,usage.ticks,labels,Math.round(usage.ms))
        if(output)save(output,{hash,bytes,start,n,done,usage,labels,games})
      }
    }
  },process.env.S4_DEDICATED==='1'?Number(process.env.S4_MAX_WORKERS||3):3)
  return {hash,bytes,start,n,done:true,usage,labels,games}
}
if(import.meta.main){
  const [name,input,start,n]=process.argv.slice(2)
  assert.match(name,/^orbitals-[a-z0-9-]+$/)
  await collect(read(input),+start,+n,'runs/s7/'+name+'.json')
}
