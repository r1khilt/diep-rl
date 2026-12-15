// Evaluation only. Use the existing isolated native adapter, never export
// simulator code or training trajectories from the sibling repository.
import assert from 'node:assert/strict'
import {pool} from '../formation/matches.js'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {ids,coast,solstice} from './engine.js'
import {digest} from './fit.js'
import {estimate} from '../polar/score.js'
import {types} from '../builds.js'

const wave=read('season7/wild/first-wave.json').roster
export const players={Solstice:solstice,Coast:coast,CompassAim:{...solstice,compassAim:read('season7/compassaim/pilot.json').model}}
export function roster(){
 const result={}
 for(const id of [...ids,19,39,43,28,40]){
   const name=types[id].name.replace(/[^a-zA-Z0-9]/g,'')
   const r=rng(1499940000+id)
   const w=mutate(wave[id],familyOf(id),r,1.25)
   assert.notDeepEqual(w,wave[id])
   result[name+'Wild']=w
   result[name+'Pilot']={build:w.build,pilot:{gap:160+470*r(),orbit:.4+1.6*r(),switch:20+Math.round(52*r()),
     lead:.4+.6*r(),drive:1+1.8*r(),avoid:1+6*r(),center:r()-.4,stack:.8+.25*r()}}
 }
 return result
}
export function plan(bench,n,settled,limit,seed=1499950000){
 assert.ok(Number.isInteger(n)&&n>0&&n<=128&&Number.isInteger(settled)&&settled>=0&&settled<=n)
 const rows=[]
 for(const enemy of Object.keys(bench))for(let i=0;i<n;i++,seed++){
   for(const condition of i<settled?['native','settled']:['native'])
     for(const seat of [0,1])rows.push({enemy,seed,condition,seat,limit})
 }
 return rows
}
export function report(raw){
 const {bench,n,settled,limit,seed,records,usage}=raw
 const jobs=plan(bench,n,settled,limit,seed),names=Object.keys(players)
 const starts=new Map()
 let ticks=0
 const groups=names.map(name=>{
   assert.equal(records[name].length,jobs.length)
   return jobs.map((job,i)=>{
     const [result,t,timeout,start]=records[name][i]
     assert.ok([-1,0,1].includes(result)&&t%2===0&&t>0&&t<=limit)
     assert.equal(timeout,Number(!result&&t===limit))
     if(!starts.has(job.seed))starts.set(job.seed,start)
     assert.equal(start,starts.get(job.seed))
     ticks+=t
     return {...job,result,tank:bench[job.enemy].build.tank}
   })
 })
 assert.deepEqual([usage.jobs,usage.ticks],[names.length*jobs.length,ticks])
 const panel=filter=>{
   const [a,b,c]=groups.map(g=>g.filter(filter))
   return {games:a.length,scores:[a,b,c].map(x=>estimate(x,null,true,seed)),
     vsSolstice:estimate(c,a,true,seed),vsCoast:estimate(c,b,true,seed)}
 }
 const native=panel(g=>g.condition==='native')
 const sensitivity=settled?panel(g=>g.condition==='settled'):null
 const byFamily=['Wild','Pilot'].map(k=>panel(g=>g.condition==='native'&&g.enemy.endsWith(k)))
 return {names,n,settled,limit,seed,usage,benchDigest:digest(bench),playersDigest:digest(players),
   native,sensitivity,byFamily,records}
}
if(import.meta.main){
 const smoke=process.argv[2]==='smoke'
 const [n,settled,limit,seed]=smoke?[1,0,100,1499960000]:[8,2,2250,1499950000]
 const bench=roster(),jobs=plan(bench,n,settled,limit,seed),names=Object.keys(players)
 assert.equal(typeof createAgent(players.CompassAim,6000).choice,'function')
 const path='runs/s7/compassaim-sibling'+(smoke?'-smoke':'')
 const records=Object.fromEntries(names.map(k=>[k,[]]))
 process.env.S4_MAX_WORKERS='2'
 await pool(bench,['native','settled'],async(play,usage)=>{
   for(let i=0;i<jobs.length;i+=16){
     const batch=jobs.slice(i,i+16),games=await play(Object.values(players),batch)
     for(const [j,name] of names.entries())for(const [k,g] of games[j].entries()){
       for(const key of ['seed','seat','enemy','condition','limit'])assert.equal(g[key],batch[k][key])
       records[name].push([g.result,g.ticks,+g.timeout,digest([g.side,g.starts]).slice(0,16)])
     }
     console.log(usage.jobs,usage.ticks,Math.round(usage.ms))
     save(path+'.json',{bench,n,settled,limit,seed,records,usage})
   }
 })
 const out=report(read(path+'.json'))
 save(path+'-report.json',out)
 console.log(out.native)
}
