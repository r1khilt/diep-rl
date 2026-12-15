// Prefix collection is independent of both the outcome files and the fit.
// Require two independent replays to agree on the decision frame, camera
// sequence and all preceding commands. Never include a post-decision frame.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {plan,check,modes} from '../polar/bench.js'
import {digest} from '../matched.js'
import {panels} from '../gyre/paired.js'
import {game} from '../spindle/game.js'
import {fan} from '../prismarc/fan.js'
import {encode,channels,steps} from './observe.js'

export const ids=['rivalhalf','trainedhalf','nexthalf']
const path=k=>'season7/swash/'+k+'.json'
const halt=Symbol('end of prefix')
export function scan(c,task,id){
  assert.ok(['Rapid5','Dual5'].includes(id))
  const {seed,seat,condition:mode,enemy}=task
  const watch=fan(),side=options(seed,modes[mode].condition).side,prefix=[],commands=[]
  let first,previous,at,x
  try{
    const [r,t]=game(c.players[id],c.bench[enemy],{seed,seat,mode},c.limit,(f,a)=>{
      if(!f?.alive||previous===f.tick)return
      if(previous!==undefined)assert.equal(f.tick,previous+2)
      previous=f.tick
      const age=f.tick-(first??=f.tick)
      if(watch(f)&&age>=24){
        at=f.tick
        const raw=Int8Array.from(encode(prefix,f,side))
        x=Buffer.from(raw.buffer).toString('base64')
        throw halt
      }
      commands.push([f.tick,a.dx,a.dy,a.aimX,a.aimY,a.fire])
      prefix.push(f)
      if(prefix.length>64)prefix.shift()
    })
    return {frame:null,trace:digest(commands),end:[r,t]}
  }catch(e){
    if(e!==halt)throw e
    return {frame:[at,x],trace:digest(commands)}
  }
}
export function unpack(row){
  const [at,data]=row
  assert.ok(Number.isSafeInteger(at)&&at>=24&&typeof data==='string')
  const bytes=Buffer.from(data,'base64')
  assert.equal(bytes.toString('base64'),data)
  assert.equal(bytes.length,steps*channels.length)
  const v=Array.from(new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length))
  assert.ok(v.every(x=>Math.abs(x)<=120))
  return v
}
export function validate(k,q=read(path(k))){
  assert.ok(ids.includes(k))
  const c=panels[k],tasks=plan(c)
  assert.equal(q.source,digest(c))
  assert.deepEqual(q.channels,channels)
  assert.equal(q.steps,steps)
  assert.equal(q.frames.length,tasks.length)
  assert.match(q.trace,/^[a-f0-9]{64}$/)
  for(const v of q.frames)if(v)unpack(v)
  return q
}
export function outcomes(k){
  const c=panels[k],q=validate(k),frozen=read('season7/gyre/'+k+'.json')
  const {Rapid5:a,Dual5:b}=check(c,frozen)
  return a.map((g,i)=>{
    const v=q.frames[i]
    if(!v)assert.deepEqual(frozen.records.Rapid5[i],frozen.records.Dual5[i])
    else assert.ok(v[0]<Math.min(g.ticks,b[i].ticks))
    return {i,group:k,enemy:g.enemy,seed:g.seed,seat:g.seat,mode:g.condition,
      x:v?.[1]??null,y:b[i].result-g.result,base:g.result,alternate:b[i].result}
  })
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(keys.length&&keys.every(k=>ids.includes(k)))
  assert.ok(['run','check','smoke','targets'].includes(op))
  if(op==='targets'){
    assert.deepEqual(keys,ids.slice(0,2))
    const rows=keys.flatMap(outcomes)
    save('runs/s7/swash-training.json',{steps,channels,rows})
    console.log(rows.length,'examples',rows.filter(g=>g.y).length,'outcome changes')
  }else for(const k of keys){
    const c=panels[k],tasks=plan(c)
    if(op==='check'){validate(k);console.log('verified',k,tasks.length);continue}
    if(op==='run')assert.ok(!existsSync(file(path(k))))
    const frames=[],traces=[]
    for(const [i,task] of tasks.entries()){
      if(op==='smoke'&&i%Math.floor(tasks.length/4)>1)continue
      const a=scan(c,task,'Rapid5'),b=scan(c,task,'Dual5')
      assert.deepEqual(a,b)
      frames.push(a.frame)
      traces.push(a.trace)
      if(frames.length%192===0)console.log(k,frames.length,'matched camera prefixes')
    }
    console.log(k,frames.length,frames.filter(Boolean).length,'decisions')
    if(op==='run'){
      const q={source:digest(c),channels,steps,frames,trace:digest(traces)}
      save(path(k),validate(k,q))
    }
  }
}
