// Freeze the last checkpoint, play both seats on identical fresh starts
// and time complete controllers on an independent stream of cameras.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {read,save,count} from '../../season6/common.js'
import {recipe,pilot} from './recipe.js'
import {interval} from '../stats.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {compile,sample} from '../memory/network.js'
import {original} from '../memory/legacy.js'
import {tracker} from '../memory/observe.js'
import {latency} from '../memory/arena.js'
const load=id=>read('models/'+id+'.json')
const {Sparrow,Bow,Prism}=read('season7/recipes/elite.json').bench
const config=recipe()
export const modes=['standard','arena','lag','open','physics']
export const seen={Sparrow,Dance:load('dance'),Bolt:load('bolt'),RookPhase:pilot,Breach:load('breach'),VTrace:read('season7/vtrace/local.json')}
export const held={Kestrel:load('kestrel'),Bow,Prism,Lake:load('lake'),Echo:load('echo'),Cover:read('season7/phase/cover.json')}
for(const w of Object.values(held))assert.ok(!config.rivals.some(p=>isDeepStrictEqual(w,p)),'Repeated pilot in held set')
for(const w of Object.values(seen))assert.ok(config.rivals.some(p=>isDeepStrictEqual(w,p)))
export const bench={...seen,...held},arms=['pilot','control','mlp','gru','both']
export const seed=622000000,n=32,limit=1500
const stem=id=>'runs/s7/pulse-test-'+id
export function checkpoint(id){
  assert.ok(arms.includes(id))
  if(id==='pilot')return {model:pilot,size:0}
  const r=read('runs/s7/pulse-'+id+'.json')
  assert.deepEqual(r.spec,config)
  assert.equal(r.iter,config.updates)
  assert.equal(r.usage.jobs,config.batch*config.updates)
  assert.equal(r.variant,id)
  const {memory,...base}=r.model
  assert.deepEqual(base,pilot)
  assert.deepEqual(r.archive.at(-1),r.model)
  assert.equal(memory.scheme,'pulse')
  assert.equal(memory.explore,undefined)
  return r
}
const input=id=>({players:{[id]:checkpoint(id).model},bench,modes,detail:true})
export function prepare(id){
  save(stem(id)+'-in.json',input(id))
  console.log('node season7/cross.js pulse-test-'+id,stem(id)+'-in.json',seed,n,limit)
}
export function games(id){
  assert.deepEqual(read(stem(id)+'-in.json'),input(id))
  const r=read(stem(id)+'.json')
  assert.deepEqual([r.seed,r.n,r.limit],[seed,n,limit])
  const rows=[],keys=Object.keys(bench)
  assert.equal(r.rows.length,modes.length*keys.length)
  for(const [j,mode] of modes.entries())for(const [k,enemy] of keys.entries()){
    const cell=r.rows[j*keys.length+k]
    assert.deepEqual([cell.id,cell.m,cell.enemy,cell.rows.length],[id,mode,enemy,2*n])
    for(const [i,g] of cell.rows.entries()){
      assert.deepEqual([g.seed,g.condition,g.seat],[seed+10000*j+(i>>1),mode,i%2])
      rows.push({...g,enemy})
    }
  }
  assert.equal(r.usage.jobs,rows.length)
  assert.equal(r.usage.ticks,count(rows).ticks)
  return rows
}
export function frames(){
  const make=duelWorker(),episodes=[]
  for(const [k,enemy] of Object.values(bench).entries()){
    const sim=make({side:3000,seed:623000000+k},'center',[pilot.build,enemy.build])
    const a=createAgent(pilot,3000),b=createAgent(enemy,3000)
    let f=sim.observe()
    const series=[]
    for(let t=0;t<1000&&f[0].alive&&f[1].alive;t++){
      series.push(f[0])
      f=sim.step([a(f[0]),b(f[1])])
    }
    episodes.push(series)
  }
  return episodes
}
export function choices(episodes,{memory,build}){
  const histogram=Array(11).fill(0)
  for(const series of episodes){
    const act=memory.legacy?original(memory):compile(memory),ref=createAgent(pilot,3000)
    const track=tracker(build.tank,3000)
    let code=0,next=-Infinity
    for(const f of series){
      const decide=f.tick>=next,state=track(f,ref(f),code,decide)
      if(!decide)continue
      code=sample(act(state.obs).logits).code
      histogram[code]++
      next=f.tick+memory.stride
    }
  }
  return histogram
}
export function report(){
  const rows=Object.fromEntries(arms.map(id=>[id,games(id)]))
  const series=frames(),summary={}
  for(const id of arms){
    const {model,size,usage,decisions,device,ms,history}=checkpoint(id)
    const stats={}
    for(const [group,list] of Object.entries({overall:bench,seen,held})){
      const select=k=>rows[k].filter(x=>Object.hasOwn(list,x.enemy))
      const g=select(id)
      stats[group]={...count(g),score:interval(g),vsControl:interval(g,select('control')),
        vsPilot:interval(g,select('pilot')),vsMLP:interval(g,select('mlp')),vsGRU:interval(g,select('gru'))}
    }
    const histogram=model.memory?choices(series,model):null
    const time=latency(series,model,9,pilot)
    const outcomes=Object.keys(bench).map(enemy=>rows[id].filter(x=>x.enemy===enemy).map(x=>x.result))
    const maxError=history?.[0]?.error==null?null:Math.max(...history.map(h=>h.error))
    summary[id]={size,usage,device,ms,decisions,maxError,time,histogram,stats,outcomes}
    console.log(id,stats.overall.score.mean,stats.held.score.mean,stats.overall.vsPilot,time.mean,time.changed,histogram)
  }
  save('dashboard/s7-pulse.json',{seed,n,limit,modes,seen:Object.keys(seen),held:Object.keys(held),summary})
}
if(import.meta.main){
  const [mode,...ids]=process.argv.slice(2)
  if(mode==='prepare')ids.forEach(prepare)
  else if(mode==='report')report()
  else if(mode==='inspect'){
    const series=frames()
    for(const id of ids){
      const {model}=checkpoint(id)
      console.log(id,choices(series,model),latency(series,model,3,pilot))
    }
  }else throw Error('Expected prepare <arms...>, inspect <arms...> or report')
}
