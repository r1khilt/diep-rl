import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file,read,save} from '../../season6/common.js'
import {job} from '../league.js'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {width,window,names} from './index.js'

export const signature=c=>createHash('sha256').update(JSON.stringify({width,window,names,c})).digest('hex')
export function schedule(c,start,n){
  assert.ok(c.version===1&&[c.seed,c.starts,c.limit,start,n].every(Number.isSafeInteger)&&start>=0&&n>0&&
    start+n<=c.starts&&c.seed>=1220000000&&c.seed+c.starts<=1228000000&&c.limit>c.start+window&&c.limit<=1500)
  const enemies=Object.keys(c.train)
  assert.ok(enemies.length===4&&enemies.every(k=>!c.held[k]))
  const actors=names.map((_,code)=>({...c.pilot,contact:{start:c.start,code,collect:true}}))
  const out=[]
  for(let j=start;j<start+n;j++){
    const seed=c.seed+j,enemy=enemies[j%4],mode=c.modes[Math.floor(j/4)%4]
    const random=rng(seed^0x9a4fc5e)
    for(const seat of [0,1]){
      const proposal=1+Math.floor(random()*(actors.length-1))
      for(const k of [0,proposal])out.push(job(actors[k],c.train[enemy],seed,seat,mode,c.limit))
    }
  }
  return out
}

const key=g=>[g.seed,g.seat,g.condition,g.limit]
const outcome=g=>[g.hp,g.hurt,g.result,g.ticks,g.timeout]
export function pair(c,job0,job1,g,h){
  assert.deepEqual(key(g),key(h))
  assert.deepEqual(key(g),key(job0))
  assert.deepEqual(key(h),key(job1))
  const a=g.sample,b=h.sample
  assert.ok(a&&b&&a.changed===0&&a.code===0)
  assert.equal(a.at,b.at)
  assert.deepEqual(a.x,b.x)
  assert.ok(!a.x||a.x.length===width&&a.x.every(Number.isFinite))
  if(!b.changed)assert.deepEqual(outcome(g),outcome(h),'Inactive arm diverged')
  const proposal=job1.policies[0].contact.code
  assert.ok(proposal>0&&proposal<names.length&&b.code===(a.x?proposal:0))
  const j=g.seed-c.seed
  return {seed:g.seed,seat:g.seat,mode:g.condition,enemy:Object.keys(c.train)[j%4],
    x:a.x??null,t:a.at,code:proposal,changed:b.changed,base:g.result,trial:h.result,ticks:g.ticks+h.ticks}
}
export async function collect(name,c,start,n){
  assert.match(name,/^contact-[a-z0-9-]+$/)
  const jobs=schedule(c,start,n),rows=[],hash=signature(c)
  await withPool(async(play,usage)=>{
    const count=Math.max(16,usage.workers*8)
    for(let i=0;i<jobs.length;i+=count){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const games=await play(jobs.slice(i,i+count))
      for(let j=0;j<games.length;j+=2)
        rows.push(pair(c,jobs[i+j],jobs[i+j+1],games[j],games[j+1]))
      const done=jobs.length===usage.jobs
      if(i%(count*4)===0||done){
        save('runs/s7/'+name+'.json',{hash,start,n,done,usage,rows})
        console.log(name,usage.jobs,usage.ticks,Math.round(usage.ms),rows.filter(q=>q.trial!==q.base).length)
      }
    }
  },Number(process.env.S4_MAX_WORKERS||3))
}
if(import.meta.main){
  const [name,input,start,n]=process.argv.slice(2)
  await collect(name,read(input),+start,+n)
}
