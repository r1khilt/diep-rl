// The entire roster is passed to the worker once. Only indices and
// environment settings travel across the message channel during a match.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {file,read,save} from '../../season6/common.js'
import {duel} from '../../season6/duel.js'
import {stress,profile} from '../transfer/stress.js'
import {digest} from '../matched.js'
import {build} from '../builds.js'
import {soloFeeds} from '../orion/feeds.js'
import {delayed} from '../tern/feeds.js'

export const modes={
  center:{condition:'standard'},arena:{condition:'arena'},open:{condition:'open'},physics:{condition:'physics'},
  short:{condition:'standard',transport:{inputTicks:1,viewTicks:1,jitterTicks:1}},
  jitter:{condition:'standard',transport:{inputTicks:2,viewTicks:2,jitterTicks:2}},
  half:{condition:'standard',transport:{stride:2}},
  sampled:{condition:'danny',transport:{stride:2,inputTicks:2}},
  near:{condition:'standard',transport:{stride:2,inputTicks:2}},
  far:{condition:'open',transport:{stride:2,inputTicks:2}},
  loss:{condition:'standard',transport:{inputTicks:2,viewTicks:2,drop:.2}},
  burst:{condition:'danny',transport:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4}},
  uneven:{condition:'arena',transport:{inputTicks:3,viewTicks:1,jitterTicks:1,drop:.08,burst:2}},
  clean:{condition:'danny',transport:{}}
}
export function plan(spec){
  const {seed,n,limit,players,bench,conditions}=spec
  const ids=Object.keys(players),enemies=Object.keys(bench)
  assert.ok([seed,n,limit].every(Number.isSafeInteger)&&n>0&&n<=512&&limit>0&&limit<=3000)
  assert.ok(ids.length>0&&enemies.length>0&&conditions.length>0)
  assert.equal(new Set(conditions).size,conditions.length)
  const end=seed+n*enemies.length*conditions.length
  assert.ok((seed>=1340000000&&end<=1350000000)||(seed>=1440000000&&end<=1450000000)||
    (seed>=1510000000&&end<=1520000000)||(seed>=1570000000&&end<=1580000000)||
    (seed>=1616000000&&end<=1618000000)||
    (seed>=1660000000&&end<=1670000000)||(seed>=1680000000&&end<=1690000000)||
    (seed>=1710000000&&end<=1720000000)||
    (seed>=1730000000&&end<=1740000000)||
    (seed>=1760000000&&end<=1770000000)||
    (seed>=1780000000&&end<=1790000000)||
    (seed>=1790000000&&end<=1800000000)||
    (seed>=1918000000&&end<=1920000000)||
    (seed>=1955000000&&end<=1958000000)||
    (seed>=1980000000&&end<=1981000000)||
    (seed>=1991000000&&end<=1999000000)||
    (seed>=2001000000&&end<=2010000000)||
    (seed>=2027000000&&end<=2029000000)||
    (seed>=2029300000&&end<=2029800000)||
    (seed>=2080000000&&end<=2090000000)||
    (seed>=2090000000&&end<=2100000000)||
    (seed>=2135000000&&end<=2139000000)||
    (seed>=2139000000&&end<=2142000000))
  for(const items of [bench,players]){
    const names=Object.keys(items)
    assert.equal(new Set(Object.values(items).map(digest)).size,names.length)
    for(const [k,w] of Object.entries(items)){
      assert.match(k,/^[A-Z][A-Za-z0-9]*$/)
      assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
      assert.ok(!w.booster)
    }
  }
  let next=seed
  const rows=[]
  for(const condition of conditions){
    assert.ok(Object.hasOwn(modes,condition)||Object.hasOwn(delayed,condition)||Object.hasOwn(soloFeeds,condition))
    const transport=modes[condition]??delayed[condition]??soloFeeds[condition]
    profile(transport.transport)
    if(transport.rivalTransport!==undefined)profile(transport.rivalTransport)
    for(const enemy of enemies)for(let j=0;j<n;j++,next++){
      for(const seat of [0,1])rows.push({seed:next,seat,enemy,condition,tank:bench[enemy].build.tank})
    }
  }
  return rows
}
export function encode(g){
  const {result,ticks,hp,timeout}=g
  assert.equal(result,Number(hp[0]>0)-Number(hp[1]>0))
  assert.equal(timeout,hp[0]>0&&hp[1]>0)
  return [result,ticks,+timeout,...hp]
}
export function match({players,bench,limit},{seed,seat,condition,enemy},id){
  const options=modes[condition]??delayed[condition]??soloFeeds[condition],policies=[players[id],bench[enemy]]
  const play=options.transport?stress:duel
  return encode(play({seed,seat,limit,policies,...options}))
}
if(!isMainThread&&workerData?.polar){
  const spec=workerData.polar
  parentPort.on('message',({task,id})=>parentPort.postMessage(match(spec,task,id)))
}
export function check(spec,out){
  const jobs=plan(spec),ids=Object.keys(spec.players)
  assert.equal(out.hash,digest(spec))
  assert.equal(out.done,true)
  assert.deepEqual(Object.keys(out.records),ids)
  let sum=0
  const games={}
  for(const id of ids){
    assert.equal(out.records[id].length,jobs.length)
    games[id]=jobs.map((q,j)=>{
      const row=out.records[id][j]
      assert.equal(row.length,5)
      const [result,ticks,timeout,hp,opp]=row
      assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=spec.limit)
      assert.ok(Number.isFinite(hp)&&Number.isFinite(opp))
      assert.equal(result,Number(hp>0)-Number(opp>0))
      assert.equal(timeout,Number(hp>0&&opp>0))
      if(timeout)assert.equal(ticks,spec.limit)
      sum+=ticks
      return {...q,result,ticks,timeout}
    })
  }
  assert.equal(out.usage.jobs,jobs.length*ids.length)
  assert.equal(out.usage.ticks,sum)
  return games
}
export async function run(spec,path){
  const jobs=plan(spec),ids=Object.keys(spec.players),total=jobs.length*ids.length
  const workers=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||4),total)
  assert.ok(Number.isInteger(workers)&&workers>0)
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{polar:spec}}))
  const usage={jobs:0,ticks:0,workers,ms:0},start=performance.now()
  const records=Object.fromEntries(ids.map(id=>[id,[]]))
  const output={hash:digest(spec),done:false,usage,records}
  let next=0
  try{
    await Promise.all(pool.map(async w=>{
      while(next<total){
        const i=next++,j=Math.floor(i/ids.length),id=ids[i%ids.length]
        w.postMessage({task:jobs[j],id})
        const [row]=await once(w,'message')
        records[id][j]=row
        usage.jobs++
        usage.ticks+=row[1]
        if(usage.jobs%128===0||usage.jobs===total){
          if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
          usage.ms=Math.round(performance.now()-start)
          console.log('Polar jobs',usage.jobs,'ticks',usage.ticks,'ms',usage.ms)
        }
      }
    }))
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  output.done=true
  check(spec,output)
  if(path)save(path,output)
  return output
}
// Both the offline packager and the standalone worker must accept each
// new family. Older jobs have their own packaging scripts.
export const panelFamilies=Object.freeze(['halyard','windrose','zephyr','gust','compass','gyre','ballast','tiller',
  'sirocco','school','luff','skiff','yawl','sundial','veer','downbeat','refraction','overlook','gannet','foil',
  'stride','tern','plover','kelp','shoal','monsoon','strand','towline','undertow2','swash','auriga','lumen','selene','kepler','ternion','vega','lyra','pulsar','orion','quasar','aster','helios','briar','zenith','cinder','rollout','cassini','juno','eclipse','azimuth','vesper','parhelion','caldera','metagame','overtime','mosaic'])
const legacy=['polar','solstice','facets','lodestar','equinox','sextant','orrery','capstan','trellis']
export function validateTag(tag){
  assert.match(tag,/^[a-z][a-z0-9]*-[a-z0-9-]+$/)
  const group=tag.split('-')[0]
  assert.ok(panelFamilies.includes(group)||legacy.includes(group),'Unknown panel family')
}
if(isMainThread&&import.meta.main){
  const [tag,path]=process.argv.slice(2)
  validateTag(tag)
  await run(read(path),'runs/s7/'+tag+'.json')
}
