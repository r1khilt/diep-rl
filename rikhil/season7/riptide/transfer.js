// Follow-up after the Gauntlet result. Both rivals were released after
// development started and neither was used to choose Riptide's settings.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {compact} from '../gauntlet/run.js'
import {tally} from '../gauntlet/report.js'
import {interval} from '../stats.js'
import {pool,profiles} from '../lee/panel.js'
import {Jetty} from './screen.js'

const file='season7/riptide/transfer.json',local='runs/s7/riptide-transfer.json'
const actors={Jetty,Riptide:read('models/riptide.json')}
const rivals={Aurora:read('models/aurora.json'),Pincer:read('season7/pincer/early.json')}
const modes=['clean','combined']
const maps=['open','standard','arena','danny']
export const jobs=Object.entries(rivals).flatMap(([enemy,rival],i)=>modes.flatMap((mode,j)=>maps.flatMap((map,k)=>
  Array.from({length:16},(_,a)=>({enemy,rival,mode,map,seed:1902970000+i*1000+j*100+k*10+(a>>1),seat:a%2,limit:1500})))))
const lock=hash({players:Object.entries({...actors,...rivals}).map(([k,p])=>[k,hash(p)]),
  modes:modes.map(k=>profiles[k]),schedule:jobs.map(({rival,...job})=>job)})
export function summarize(archive){
  const {digest,...body}=archive
  assert.equal(digest,hash(body))
  assert.equal(lock,body.lock)
  const players=Object.keys(actors)
  assert.deepEqual(Object.keys(body.results),players)
  function rows(id){
    const data=body.results[id]
    assert.equal(data.length,jobs.length)
    return jobs.map(({seed,seat,mode,map,enemy,limit},i)=>{
      const [result,ticks]=data[i]
      assert.ok(data[i].length===2&&[-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=limit)
      return {seed,seat,mode,enemy,result,condition:[enemy,mode,map].join('/')}
    })
  }
  const jetty=rows('Jetty'),riptide=rows('Riptide')
  const group=fn=>{
    const j=jetty.filter(fn),r=riptide.filter(fn)
    return {Jetty:tally(j),Riptide:tally(r),delta:interval(r,j)}
  }
  const output={all:group(()=>true)}
  for(const id of Object.keys(rivals)){
    output[id]=group(r=>r.enemy===id)
    for(const mode of modes)output[id+'/'+mode]=group(r=>r.enemy===id&&r.mode===mode)
  }
  return output
}
if(import.meta.main){
  const action=process.argv[2]
  if(action==='run')await pool(async(play,usage)=>{
    const games=await play(actors,jobs)
    const results=Object.fromEntries(Object.entries(games).map(([id,rows])=>[id,compact(jobs,rows)]))
    const body={lock,results}
    save(local,{...body,digest:hash(body)})
    console.log(usage)
  })
  const archive=read(action==='publish'||action==='run'?local:file)
  console.log(summarize(archive))
  if(action==='publish')save(file,archive)
  if(action==='replay')assert.deepEqual(archive,read(local))
}
