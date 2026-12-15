import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file,read,save} from '../../season6/common.js'
import {job} from '../league.js'
import {withPool} from '../../season4/pool.js'
import {width} from './network.js'

export const bytes=width+10
export const signature=c=>createHash('sha256').update(JSON.stringify({bytes,c})).digest('hex')
export function schedule(c,start,n){
  assert.ok(c.version===1&&[c.seed,c.starts,c.limit,start,n].every(Number.isSafeInteger)&&
    start>=0&&n>0&&start+n<=c.starts&&c.seed>=1180000000&&c.seed+c.starts<=1188000000&&
    c.limit>100&&c.limit<=1500)
  const roster=Object.keys(c.train)
  assert.ok(roster.every(k=>!c.held[k]))
  const actor={...c.pilot,intercept:{mode:'record'}}
  return Array.from({length:n*2},(_,i)=>{
    const j=start+(i>>1),enemy=roster[j%roster.length],mode=c.modes[Math.floor(j/roster.length)%c.modes.length]
    return job(actor,c.train[enemy],c.seed+j,i%2,mode,c.limit)
  })
}
export function pack(g){
  const {rows,active,adjusted,changed}=g.sample
  assert.ok(!changed&&rows.length<=active)
  const data=Buffer.alloc(rows.length*bytes)
  for(const [i,q] of rows.entries()){
    assert.ok(q.x.length===width&&q.x.every(v=>Number.isInteger(v)&&Math.abs(v)<=120))
    assert.ok([q.offset,q.scale,q.r,q.base].every(Number.isFinite)&&q.scale>0&&q.g>=0&&q.g<=5)
    let k=i*bytes
    for(const v of q.x)data.writeInt8(v,k++)
    data.writeInt16LE(Math.round(q.offset*16),k)
    data.writeUInt16LE(Math.round(q.scale*256),k+2)
    data.writeUInt16LE(Math.round(q.r*16),k+4)
    data.writeInt16LE(Math.round(q.base*8192),k+6)
    data.writeUInt8(q.g,k+8);data.writeUInt8(q.h,k+9)
  }
  return {seed:g.seed,seat:g.seat,condition:g.condition,ticks:g.ticks,active,adjusted,n:rows.length,data:data.toString('base64')}
}
export async function collect(name,c,start,n){
  assert.match(name,/^intercept-[a-z0-9-]+$/)
  const jobs=schedule(c,start,n),games=[]
  const hash=signature(c)
  let labels=0
  await withPool(async(play,usage)=>{
    const batch=Math.max(12,usage.workers*4)
    for(let i=0;i<jobs.length;i+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const rows=await play(jobs.slice(i,i+batch))
      for(const [j,g] of rows.entries()){
        const task=jobs[i+j]
        assert.deepEqual([g.seed,g.seat,g.condition],[task.seed,task.seat,task.condition])
        const packed=pack(g)
        games.push(packed)
        labels+=packed.n
      }
      const done=games.length===jobs.length
      console.log(name,games.length,usage.ticks,labels,Math.round(usage.ms))
      if(done||i===0||i%(batch*8)===0)
        save('runs/s7/'+name+'.json',{done,hash,bytes,start,n,labels,usage,games})
    }
  },Number(process.env.S4_MAX_WORKERS||3))
}
if(import.meta.main){
  const [name,input,start,n]=process.argv.slice(2)
  await collect(name,read(input),Number(start),Number(n))
}
