import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {rng} from '../../sim/engine.js'
import {job} from '../league.js'
import {window} from './index.js'
import {width} from './network.js'
import {actor,recipe,digest} from './config.js'
export const threads=()=>process.env.S4_DEDICATED==='1'?Number(process.env.S4_MAX_WORKERS||3):3
export function schedule(c,offset,n){
  assert.ok(c.version===1&&[c.seed,c.starts,offset,n].every(Number.isSafeInteger)&&n>0&&offset>=0&&
    offset+n<=c.starts&&c.seed>=1370000000&&c.seed+c.starts<=1374000000)
  const rivals=Object.keys(c.train)
  assert.ok(rivals.length===4&&rivals.every(k=>!c.held[k])&&c.modes.length===4)
  const tasks=[]
  for(let j=offset;j<offset+n;j++){
    const seed=c.seed+j,enemy=c.train[rivals[j%4]],mode=c.modes[(j>>2)%4]
    const start=64+48*Math.floor(rng(1374000000+seed-1370000000)()*6)
    for(const seat of [0,1])for(const fixed of [0,1,2]){
      const w=actor(c,{start,fixed,collect:true})
      tasks.push(job(w,enemy,seed,seat,mode,start+192))
    }
  }
  return tasks
}
export const same=g=>[g.result,g.ticks,g.hp,g.hurt,g.first,g.timeout]
export function reduce(games,tasks){
  assert.ok(games.length===tasks.length&&games.length%3===0)
  const out=[]
  for(let i=0;i<games.length;i+=3){
    const ref=games[i],{first}=ref.sample
    const {seed,seat,condition,limit}=ref
    const branches=games.slice(i,i+3).map((g,k)=>{
      const task=tasks[i+k],p=task.policies[0].cascade
      assert.equal(p.fixed,k)
      assert.deepEqual([g.seed,g.seat,g.condition,g.limit],[task.seed,task.seat,task.condition,task.limit])
      assert.deepEqual([seed,seat,condition,limit],[g.seed,g.seat,g.condition,g.limit])
      assert.deepEqual(g.sample.first,first)
      const {picks,reaction,changed,lastChange}=g.sample
      assert.equal(g.sample.frames,g.ticks)
      assert.ok([-1,0,1].includes(g.result)&&g.ticks>0&&g.ticks<=limit)
      assert.deepEqual(picks,[0,1,2].map(j=>+(j===k&&!!first)))
      if(first)assert.ok(first.x.length===width&&first.x.every(Number.isFinite)&&first.t>=p.start&&first.t<p.start+64)
      if(!k||!first)assert.equal(changed,0)
      if(!changed){
        assert.equal(lastChange,null)
        assert.deepEqual(same(g),same(ref))
        assert.equal(reaction,ref.sample.reaction)
      }else assert.ok(lastChange>=first.t&&lastChange<first.t+window)
      const balance=g.hurt[1]-g.hurt[0]
      assert.ok(Number.isFinite(balance)&&(reaction===null||Number.isFinite(reaction)))
      return {ticks:g.ticks,changed,reaction,result:g.result,balance}
    })
    out.push({seed,seat,condition,limit,first,branches})
  }
  return out
}
export async function collect(c,offset,n,output){
  const hash=digest(c),groups=[]
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(4,usage.workers*2)
    for(let j=0;j<n;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const tasks=schedule(c,offset+j,Math.min(n-j,batch))
      groups.push(...reduce(await play(tasks),tasks))
      const done=groups.length===n*2
      if(done||j%(batch*4)===0){
        console.log(usage.jobs,usage.ticks,Math.round(usage.ms))
        if(output)save(output,{hash,done,offset,n,groups,usage})
      }
    }
  },threads())
  return {hash,done:true,offset,n,groups,usage}
}
if(import.meta.main){
  const [name,config,offset,n]=process.argv.slice(2)
  if(name==='smoke'||name==='pilot'){
    const c=recipe(name),dir='season7/cascade/work/'
    save(dir+name+'-in.json',c)
    await collect(c,0,c.starts,dir+name+'.json')
  }else{
    assert.match(name,/^cascade-[a-z0-9-]+$/)
    await collect(read(config),+offset,+n,'runs/s7/'+name+'.json')
  }
}
