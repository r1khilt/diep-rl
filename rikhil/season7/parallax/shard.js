// One fixed-size record per fan. Camera features are quantized by the actor
// before their first use. Only the evaluator reads true HP, for labels.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job} from '../league.js'
import {width,warm,step,scale,actions} from './index.js'
import {createHash} from 'node:crypto'
import {existsSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export const bytes=width+5
export const signature=spec=>createHash('sha256').update(JSON.stringify({spec,width,warm,step,scale,actions})).digest('hex')
export function schedule(spec,start,n,limit){
  const {seed,pilot,train,modes}=spec,rivals=Object.values(train)
  assert.ok([seed,start,n,limit].every(Number.isSafeInteger)&&seed===933000000&&start>=0&&n>0&&
    start+n<=1000000&&limit>warm&&limit<=1500&&limit%step===0)
  const jobs=[]
  for(let j=start;j<start+n;j++){
    const rival=rivals[j%rivals.length],mode=modes[Math.floor(j/rivals.length)%modes.length]
    for(const seat of [0,1]){
      const explore=(Math.imul(2*j+seat+1,0x9e3779b1)^0x75ab1409)>>>0
      jobs.push(job({...pilot,parallax:{explore}},rival,seed+j,seat,mode,limit))
    }
  }
  return jobs
}
export function pack(g){
  const d=g.decisions??[],data=Buffer.alloc(d.length*bytes)
  assert.equal(d.length,Math.max(0,Math.ceil((g.ticks-warm)/step)))
  for(const [i,r] of d.entries()){
    const after=d[i+1]?.hp??g.hp,offset=i*bytes
    assert.ok(r.t===warm+step*i&&r.x.length===width&&actions[r.code])
    for(let k=0;k<width;k++)data.writeInt8(r.x[k],offset+k)
    data.writeUInt8(r.code,offset+width)
    for(let k=0;k<2;k++){
      const delta=r.hp[k]-after[k]
      assert.ok(Number.isFinite(delta))
      data.writeInt16LE(Math.round(delta*64),offset+width+1+2*k)
    }
  }
  return {ticks:g.ticks,result:g.result,timeout:g.timeout,data:data.toString('base64')}
}
export async function collect(spec,start,n,limit){
  const jobs=schedule(spec,start,n,limit),rows=[]
  let transitions=0
  const usage=await withPool(async(play,usage)=>{
    const batch=Math.max(16,usage.workers*6)
    for(let i=0;i<jobs.length;i+=batch){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const results=await play(jobs.slice(i,i+batch))
      for(const [k,g] of results.entries()){
        const j=jobs[i+k]
        assert.deepEqual([g.seed,g.condition,g.seat],[j.seed,j.condition,j.seat])
        rows.push(pack(g))
        transitions+=g.decisions?.length??0
      }
      console.log('Parallax',usage.jobs,usage.ticks,transitions,Math.round(usage.ms))
    }
  },Number(process.env.S4_MAX_WORKERS||2))
  return {hash:signature(spec),seed:spec.seed,start,n,limit,bytes,scale,warm,step,usage,transitions,rows}
}
if(import.meta.main){
  const [name,source,start,n,cap]=process.argv.slice(2),spec=read(source)
  assert.match(name,/^parallax-[a-z0-9-]+$/)
  const result=await collect(spec,+start,+n,cap?+cap:spec.limit)
  if(process.env.PARALLAX_TEMP==='1')writeFileSync('/private/tmp/'+name+'.json',JSON.stringify(result),{flag:'wx'})
  else save('runs/s7/'+name+'.json',result)
}
