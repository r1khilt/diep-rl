// One frozen architecture study. No validation-based checkpoint selection.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {file,read,save,count} from '../../season6/common.js'
import {recipe,training,held} from './recipe.js'
import {checked,digest,design} from '../matched.js'
import {interval} from '../stats.js'
import {latency} from '../memory/arena.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'

export const bench={...training,...held}
export const config=recipe(),pilot=config.pilot
export const arms=['pilot','control','both','double','pulse','ported']
export const modes=['standard','arena','open','physics','lag','arrival']
export const primary={bench,modes,seed:626000000,n:20,limit:1500}
export const away={bench,modes:['native','settled'],seed:847000000,n:24,limit:2250}
const stem=id=>'runs/s7/flux-test-'+id
const native=id=>'runs/s7/flux-away-'+id
for(const v of Object.values(held))assert.ok(!config.rivals.some(w=>isDeepStrictEqual(w,v)))

export function checkpoint(id){
  assert.ok(arms.includes(id),'Unknown Flux arm')
  if(id==='pilot')return {model:pilot,size:0}
  if(id==='pulse'||id==='ported'){
    // Reuse only the network, on the same Summit pilot as the new arms.
    const {memory}=read('models/pulse.json')
    assert.equal(memory.scheme,'pulse')
    const model={...pilot,memory:{...memory,scheme:id==='pulse'?'pulse':'flux'}}
    return {model,size:read('dashboard/s7-pulse.json').summary.both.size}
  }
  const path='runs/s7/flux-'+id+'.json'
  if(existsSync(file(path)))return validate(id,read(path))
  const metadata=read('dashboard/s7-flux.json').models[id]
  const model=read('season7/flux/'+id+'.json')
  assert.equal(metadata.hash,digest(model))
  return {model,...metadata}
}
export function validate(id,r){
  assert.ok(['control','both','double'].includes(id))
  assert.deepEqual(r.spec,config)
  assert.equal(r.iter,config.updates)
  assert.equal(r.history.length,config.updates)
  assert.equal(r.usage.jobs,config.updates*config.batch)
  assert.equal(r.variant,id==='double'?'both':id)
  const {memory,...base}=r.model
  assert.deepEqual(base,pilot)
  assert.deepEqual(r.archive.at(-1),r.model)
  assert.equal(memory.scheme,'flux')
  assert.equal(memory.explore,undefined)
  if(id==='double'){
    assert.equal(r.algorithm,'double')
    assert.deepEqual(memory.q,{epsilon:0})
  }else assert.equal(memory.q,undefined)
  return r
}
export const input=id=>({players:{[id]:checkpoint(id).model},bench,modes,detail:true})
export function prepare(id){
  save(stem(id)+'-in.json',input(id))
  console.log('node season7/cross.js flux-test-'+id,stem(id)+'-in.json',primary.seed,primary.n,primary.limit)
}
export function homeRows(id){
  const r=read(stem(id)+'.json')
  return checked(r,read(stem(id)+'-in.json'),{...primary,...input(id)})[id]
}
export async function awayPanel(id){
  const {model}=checkpoint(id)
  const {pool,schedule}=await import('../formation/matches.js')
  const {seed,n,modes,limit}=away
  const jobs=schedule(seed,n,Object.keys(bench),modes,limit)
  for(const j of jobs)if(j.condition==='settled')j.seed-=n
  await pool(bench,modes,async(play,usage)=>{
    const [rows]=await play([model],jobs)
    save(native(id)+'.json',{id,policy:digest(model),schema:design(away),roster:digest(bench),rows,usage})
    console.log(id,...modes.map(q=>count(rows.filter(r=>r.condition===q))),usage)
  })
}
export function checkRemote(id,r,reference){
  const {rows,usage}=r
  assert.equal(r.id,id)
  assert.equal(r.policy,digest(checkpoint(id).model))
  assert.equal(r.roster,digest(bench))
  assert.deepEqual(r.schema,design(away))
  let index=0
  const {modes,n,seed,limit}=away
  for(const condition of modes)for(let s=seed;s<seed+n;s++)
    for(const enemy of Object.keys(bench))for(const seat of [0,1]){
      const {seed,enemy:e,condition:c,seat:a,starts,side,result,ticks}=rows[index]
      assert.deepEqual([seed,e,c,a],[s,enemy,condition,seat])
      assert.ok([-1,0,1].includes(result)&&ticks>0&&ticks<=limit&&ticks%2===0)
      if(!reference.has(s))reference.set(s,[side,starts])
      assert.deepEqual([side,starts],reference.get(s))
      index++
    }
  assert.deepEqual([rows.length,usage.jobs,usage.ticks],[index,index,count(rows).ticks])
  return rows
}

// Fixed full-camera and regular two-tick streams. Timings exclude loading.
export function traces(stride){
  const make=duelWorker()
  return Object.values(bench).map((enemy,i)=>{
    const sim=make({seed:627000000+i,side:3000},'center',[pilot.build,enemy.build])
    const a=createAgent(pilot,3000),b=createAgent(enemy,3000),frames=[]
    let [f,g]=sim.observe(),pair
    for(let t=0;t<900&&f.alive&&g.alive;t++){
      if(t%stride===0){
        frames.push(f)
        pair=[a(f),b(g)]
      }
      ;[f,g]=sim.step(pair)
    }
    return frames
  })
}
export function estimates(rows){
  const reports={}
  const filters={all:()=>true,seen:g=>Object.hasOwn(training,g.enemy),
    held:g=>Object.hasOwn(held,g.enemy),arrival:g=>g.condition==='arrival',
    native:g=>g.condition==='native',settled:g=>g.condition==='settled'}
  for(const [label,test] of Object.entries(filters)){
    const select=id=>rows[id].filter(test)
    if(!select('pilot').length)continue
    if(label==='all'&&select('pilot')[0].condition==='native')continue
    // The two secondary conditions share starts. Never pool them as
    // independent observations in a bootstrap.
    if(['held','seen'].includes(label)&&select('pilot')[0].condition==='native')continue
    reports[label]=compare(select)
  }
  if(rows.pilot[0].condition==='native'){
    for(const mode of away.modes)for(const [key,roster] of Object.entries({held,seen:training}))
      reports[key+'-'+mode]=compare(id=>rows[id].filter(g=>g.condition===mode&&Object.hasOwn(roster,g.enemy)))
  }
  return reports
}
function compare(select){
  return Object.fromEntries(arms.map(id=>{
    const g=select(id)
    return [id,{...count(g),score:interval(g),vsPilot:interval(g,select('pilot')),
      vsControl:interval(g,select('control')),vsBoth:interval(g,select('both')),vsPulse:interval(g,select('pulse'))}]
  }))
}
export function report(){
  const reference=new Map(),home={},second={},models={}
  const full=traces(1),half=traces(2)
  for(const id of arms){
    const {model,usage,size,decisions,device,history,ms}=checkpoint(id)
    home[id]=homeRows(id)
    second[id]=checkRemote(id,read(native(id)+'.json'),reference)
    models[id]={hash:digest(model),usage,size,decisions,device,ms,
      maxError:!history?checkpoint(id).maxError??null:history[0].error==null?null:Math.max(...history.map(x=>x.error)),
      full:latency(full,model,7,pilot),sampled:latency(half,model,7,pilot),
      home:home[id].map(g=>g.result),away:second[id].map(g=>g.result)}
  }
  const stats={...estimates(home),...estimates(second)}
  for(const [name,panel] of Object.entries(stats))
    console.log(name,arms.map(id=>id+' '+(panel[id].score.mean*100).toFixed(2)).join('   '))
  save('runs/s7/flux-timing.json',{arms,primary:design(primary),away:design(away),
    training:Object.keys(training),held:Object.keys(held),models,stats})
}
if(import.meta.main){
  const [cmd,...ids]=process.argv.slice(2)
  if(cmd==='prepare')ids.forEach(prepare)
  else if(cmd==='native')for(const id of ids)await awayPanel(id)
  else if(cmd==='report')report()
  else throw Error('Use prepare, native or report')
}
