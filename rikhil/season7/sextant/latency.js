import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {compile,modes,best} from './network.js'
import assert from 'node:assert/strict'

// Decision cost on precisely the same delivered frame histories. Every
// architecture accumulates the same inputs. Only its readout may differ.
export function latency(fit,data,pilot,rounds=7){
  const actors={OldGRU:pilot.actors.full,...fit.actors}
  assert.deepEqual(Object.keys(actors),['OldGRU',...modes])
  return measure(actors,data,rounds,compile)
}
export function measure(actors,data,rounds,compiler){
  const ids=Object.keys(actors)
  const samples=data.history.filter(Boolean)
  const records={},functions={}
  for(const id of ids){
    functions[id]=compiler(actors[id])
    records[id]={hash:digest(actors[id]),cpu:[],wall:[],order:[],checksum:null}
  }
  const times=Object.fromEntries(ids.map(k=>[k,[]]))
  for(let r=-1;r<rounds;r++)for(let i=0;i<ids.length;i++){
    const k=ids[(i+r+ids.length)%ids.length],fn=functions[k],raw=[]
    const begin=process.cpuUsage(),start=performance.now()
    let total=0
    for(const h of samples){
      const t=performance.now()
      total+=best(fn(h))
      raw.push(1000*(performance.now()-t))
    }
    const elapsed=performance.now()-start
    const {user,system}=process.cpuUsage(begin)
    if(r<0)continue
    const rec=records[k]
    rec.checksum??=total
    assert.equal(rec.checksum,total)
    rec.cpu.push((user+system)/samples.length)
    rec.wall.push(1000*elapsed/samples.length)
    rec.order.push(i)
    times[k].push(...raw)
  }
  const p=(v,q)=>v.toSorted((a,b)=>a-b)[Math.floor(v.length*q)]
  for(const id of ids){
    const rec=records[id]
    rec.medianCPU=p(rec.cpu,.5)
    rec.medianWall=p(times[id],.5)
    rec.p95=p(times[id],.95)
  }
  return {node:process.version,arch:process.arch,platform:process.platform,rounds,
    units:'microseconds per tactical decision',input:digest(data.history),n:samples.length,records}
}
if(import.meta.main){
  const get=k=>read('season7/sextant/'+k+'.json')
  const result=latency(get('scale'),get('scale-dev'),get('pilot'))
  save('season7/sextant/latency.json',result)
  for(const [k,r] of Object.entries(result.records))
    console.log(k,r.medianCPU.toFixed(2),r.medianWall.toFixed(2),r.p95.toFixed(2))
}
