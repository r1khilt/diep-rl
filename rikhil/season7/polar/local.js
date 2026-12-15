// A resumable single-process runner for machines shared with other jobs.
// The duty limit is per process, averaged over completed games. The output
// is checked against the same schedule as the parallel worker.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check,match,plan} from './bench.js'

export function validatePrefix(spec,packet,tasks=plan(spec)){
  const ids=Object.keys(spec.players)
  assert.equal(packet.hash,digest(spec))
  assert.deepEqual(Object.keys(packet.records),ids)
  assert.equal(packet.usage.workers,1)
  assert.ok(Number.isFinite(packet.usage.ms)&&packet.usage.ms>=0)
  assert.ok(Number.isSafeInteger(packet.usage.jobs)&&packet.usage.jobs>=0&&packet.usage.jobs<=tasks.length*ids.length)
  let ticks=0
  for(const [i,id] of ids.entries()){
    const rows=packet.records[id]
    assert.equal(rows.length,Math.max(0,Math.ceil((packet.usage.jobs-i)/ids.length)))
    for(const [r,t,d,a,b] of rows){
      assert.ok(Number.isSafeInteger(t)&&t>0&&t<=spec.limit&&Number.isFinite(a)&&Number.isFinite(b))
      assert.equal(r,+(a>0)- +(b>0))
      assert.equal(d,+(a>0&&b>0))
      if(d)assert.equal(t,spec.limit)
      ticks+=t
    }
  }
  assert.equal(ticks,packet.usage.ticks)
  return packet
}

export function local(spec,dest,fraction=1){
  assert.ok(Number.isFinite(fraction)&&fraction>=.05&&fraction<=1)
  assert.match(dest,/^runs\/s7\/[a-z][a-z0-9-]+\.json$/)
  const tasks=plan(spec),ids=Object.keys(spec.players),total=tasks.length*ids.length
  const partial=dest+'.partial'
  if(existsSync(file(dest))){
    const out=read(dest)
    check(spec,out)
    return out
  }
  const packet=existsSync(file(partial))?validatePrefix(spec,read(partial),tasks):{
    hash:digest(spec),usage:{jobs:0,ticks:0,ms:0,workers:1},done:false,
    records:Object.fromEntries(ids.map(k=>[k,[]]))
  }
  const start=performance.now(),offset=packet.usage.ms,clock=process.cpuUsage()
  const lock=new Int32Array(new SharedArrayBuffer(4))
  for(let i=packet.usage.jobs;i<total;i++){
    const task=tasks[Math.floor(i/ids.length)],id=ids[i%ids.length]
    const row=match(spec,task,id)
    packet.records[id].push(row)
    packet.usage.ticks+=row[1]
    packet.usage.jobs++
    if(fraction<1){
      const {user,system}=process.cpuUsage(clock)
      const pause=(user+system)/(fraction*1000)-(performance.now()-start)
      if(pause>0)Atomics.wait(lock,0,0,pause)
    }
    if((i+1)%32===0||i+1===total){
      packet.usage.ms=offset+Math.round(performance.now()-start)
      save(partial,packet)
      console.log(dest,i+1,total,packet.usage.ticks,packet.usage.ms)
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
    }
  }
  packet.done=true
  check(spec,packet)
  save(dest,packet)
  return packet
}
if(import.meta.main){
  const [name,key,duty='1']=process.argv.slice(2)
  assert.ok(['lyra','vega','pulsar','orion','quasar','aster','helios','briar','zenith','cinder','rollout','cassini','juno','eclipse','azimuth','vesper','parhelion','caldera','metagame','overtime','mosaic'].includes(name)&&/^[a-z]+$/.test(key))
  const {panels}=await import('../'+name+'/recipe.js')
  assert.ok(Object.hasOwn(panels,key))
  const out=local(panels[key],'runs/s7/'+name+'-'+key+'.json',Number(duty))
  console.log(out.usage)
}
