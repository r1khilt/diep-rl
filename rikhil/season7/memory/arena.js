// Frozen ablation protocol. Only the final checkpoint of each arm is scored.
import {read,save} from '../../season6/common.js'
import {opponents} from '../league.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {interval} from '../stats.js'
import {performance} from 'node:perf_hooks'
import {isDeepStrictEqual} from 'node:util'
import {schedule} from './schedule.js'
const load=id=>read('models/'+id+'.json')
const reference=read('season7/recipes/memory.json')
export const modes=['standard','arena','lag','open','physics']
export const seen={Lake:load('lake'),Talon:load('talon'),Prism:load('prism'),Tempo:opponents.Tempo,
  Factory:opponents.Factory,Ram:opponents.Ram,Orbit:load('orbit'),Snow:load('snow')}
export const held={Dance:load('dance'),Breach:load('breach'),Citadel:read('season7/citadel/adaptive.json'),
  Student:read('season7/student/local.json'),Oracle:load('oracle'),Flock:read('season7/flock/local.json'),
  Fighter:opponents.Fighter,Ranger:opponents.Ranger}
export const arms=['pilot','control','mlp','attention','gru','both','depth']
export const start=611000000,n=20,limit=1500
const output=id=>'runs/s7/ablate-'+id
const {pilot}=schedule(reference)
function checkpoint(id){
  if(id==='pilot')return {model:pilot,size:0}
  if(!arms.includes(id))throw Error('Unknown arm')
  const result=read('runs/s7/echo-'+id+'.json')
  if(!isDeepStrictEqual(reference,result.spec)||result.iter!==reference.updates||
    result.usage.jobs!==reference.updates*reference.batch||result.variant!==id)throw Error('Unmatched or incomplete training run')
  const {memory,...base}=result.model
  if(!isDeepStrictEqual(base,pilot)||memory.explore!==undefined)throw Error('Pilot changed or sampling still enabled')
  return result
}
const bench={...seen,...held}
export function prepare(id){
  const {model}=checkpoint(id)
  save(output(id)+'-in.json',{players:{[id]:model},bench,modes,detail:true})
  console.log('S4_MAX_WORKERS=5 node season7/cross.js ablate-'+id,output(id)+'-in.json',start,n,limit)
}
export function frames(){
  // Replay the very same frames for each policy. Keep initialization and
  // simulation outside the measured section. Both sides use their own view.
  const make=duelWorker(),episodes=[]
  for(const [k,enemy] of Object.values(bench).entries()){
    const sim=make({side:3000,seed:612000000+k},'center',[pilot.build,enemy.build])
    const a=createAgent(pilot,3000),b=createAgent(enemy,3000)
    const frames=[]
    let f=sim.observe()
    for(let t=0;t<600&&f[0].alive&&f[1].alive;t++){
      frames.push(f[0])
      f=sim.step([a(f[0]),b(f[1])])
    }
    episodes.push(frames)
  }
  return episodes
}
export function latency(episodes,policy,repeats=7,reference=pilot){
  let calls=0,total=0,noop=0
  const times=[]
  for(let i=-2;i<repeats;i++)for(const frames of episodes){
    const agent=createAgent(policy,3000),ref=createAgent(reference,3000)
    for(const f of frames){
      const t=performance.now(),a=agent(f)
      if(i<0)continue
      const us=(performance.now()-t)*1000
      times.push(us)
      total+=us;calls++
      if(!i){
        const p=ref(f)
        if(p.dx===a.dx&&p.dy===a.dy&&p.aimX===a.aimX&&p.aimY===a.aimY)noop++
      }
    }
  }
  times.sort((a,b)=>a-b)
  return {calls,mean:total/calls,p50:times[Math.floor(calls*.5)],p95:times[Math.floor(calls*.95)],
    p99:times[Math.floor(calls*.99)],changed:1-noop*repeats/calls}
}
export function summarize(){
  const by={},times=frames()
  for(const id of arms){
    const result=read(output(id)+'.json')
    if(result.seed!==start||result.n!==n||result.limit!==limit||result.rows.length!==modes.length*Object.keys(bench).length)throw Error('Unexpected schedule')
    by[id]=result.rows.flatMap(r=>r.rows.map(row=>({...row,enemy:r.enemy})))
  }
  const summary={}
  for(const id of arms){
    const {model,size,usage,decisions,device,ms,history}=checkpoint(id)
    const stats={}
    for(const [split,list] of Object.entries({overall:bench,held,seen})){
      const select=rows=>rows.filter(r=>Object.hasOwn(list,r.enemy))
      const rows=select(by[id])
      stats[split]={w:rows.filter(r=>r.result===1).length,l:rows.filter(r=>r.result===-1).length,
        d:rows.filter(r=>!r.result).length,score:interval(rows),delta:interval(rows,select(by.control)),
        pilot:interval(rows,select(by.pilot)),mlp:interval(rows,select(by.mlp))}
    }
    const per=Object.keys(bench).map(enemy=>{
      const matches=by[id].filter(r=>r.enemy===enemy)
      return {enemy,score:matches.reduce((s,r)=>s+.5*(1+r.result),0)/matches.length}
    })
    summary[id]={size,usage,device,decisions,ms,maxError:history?.[0]?.error!=null?Math.max(...history.map(h=>h.error)):null,
      latency:latency(times,model),stats,per}
    const {w,l,d,score,delta}=stats.overall
    console.log(id,w,l,d,score.mean.toFixed(4),'vs JS PPO',delta.mean.toFixed(4),[delta.lo,delta.hi],'held',stats.held.score.mean.toFixed(4),'µs',summary[id].latency.mean.toFixed(2))
  }
  save('dashboard/s7-memory.json',{modes,start,n,limit,summary})
}
if(import.meta.main){
  const [mode,...ids]=process.argv.slice(2)
  if(mode==='report')summarize()
  else if(mode==='prepare')for(const id of ids)prepare(id)
  else throw Error('Expected prepare <arms...> or report')
}
