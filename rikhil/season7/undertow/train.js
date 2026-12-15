// Paired adversarial search. Score only terminal outcomes and independently
// recheck finalists. No policy receives a seed, schedule or opponent label.
import {existsSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {build} from '../builds.js'
import {pairs,brief,summarize} from '../league.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'
import {defaults} from './index.js'

const [name='undertow-pilot',path='runs/s7/'+name+'-in.json']=process.argv.slice(2)
const c=read(path),{family,seed,starts,recheck,keep,population,generations,initial,rivals,test,limit}=c
const hold=seed+50000,holdEnd=hold+test*c.panel.length
if(!/^undertow[\w.-]+$/.test(name)||![seed,starts,recheck,keep,population,generations,test,limit].every(n=>n>0&&Number.isInteger(n))||
 seed%100000||seed<975100000||seed>=980000000||generations*(starts+recheck)>50000||holdEnd>seed+100000||
 keep>population||!initial.length)throw Error('Invalid Undertow search')
const random=rng(seed),pick=list=>list[Math.floor(random()*list.length)]
const delta=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(Math.PI*2*random())
const ranges={
 gap:[120,480,50],drive:[.1,6,.8],orbit:[0,4,.6],turn:[10,125,16],margin:[6,44,5],
 danger:[.4,19,3],hold:[0,2,.34],follow:[-.35,.6,.15],wall:[-.8,2.6,.55],
 center:[-1.5,2,.5],shield:[0,.7,.15],rate:[.21,1.1,.14],lock:[4,35,5],
 trigger:[-2,4.5,.85],pursuit:[-3,3,1],brake:[-2,4,.8],snap:[-2,4,.8],
 cut:[-2.4,2.4,.7],trap:[-2.5,3.5,.9],guard:[-1.5,3.5,.75],warm:[12,155,25],
 retreat:[0,420,100],recover:[.15,.95,.18]
}
function mutate(a,b,scale){
 const w=structuredClone(a),p=w.undertow={...defaults,...w.undertow}
 const keys=Object.keys(ranges),n=3+Math.floor(random()*7)
 for(let i=0;i<n;i++){
   const key=pick(keys),[lo,hi,sd]=ranges[key]
   const proposed=random()<.18?b.undertow[key]??defaults[key]:p[key]+sd*delta()*scale
   const v=Math.max(lo,Math.min(hi,proposed))
   p[key]=['turn','lock','warm'].includes(key)?Math.round(v):v
 }
 if(random()<.12)p.spin*=-1
 if(random()<.1)p.aim=p.aim?0:.5
 if(family!=='move'&&random()<.42){
   const stats=[...w.build.stats]
   const low=family==='speed'?[0,7,7,7,0,0,0,0]:[0,7,4,4,0,0,0,0]
   const from=pick(stats.flatMap((v,i)=>v>low[i]?[i]:[]))
   const to=pick(stats.flatMap((v,i)=>v<7&&i!==from?[i]:[]))
   stats[from]--;stats[to]++
   w.build=build(42,stats)
 }
 return w
}
const history=[],stop=()=>existsSync('runs/s7/STOP')
let next=seed,elite=initial
const schedule=n=>Array.from({length:n},()=>({seed:next++,condition:pick(c.modes),enemy:pick(c.enemies)}))
const jobs=(w,plans,cap)=>plans.flatMap(g=>pairs(w,rivals[g.enemy],g.seed,1,g.condition,cap))
await withPool(async(play,usage)=>{
 const savePoint=(phase,more={})=>save('runs/s7/'+name+'.json',{phase,seed,hold,holdEnd,next,family,history,usage,best:elite[0],...more})
 async function rank(pool,plans,cap){
   const games=await play(pool.flatMap(w=>jobs(w,plans,cap)))
   return pool.map((policy,i)=>{
     const sub=games.slice(i*plans.length*2,(i+1)*plans.length*2)
     const {w,l,d}=summarize(sub)
     return {policy,w,l,d,score:(w-c.loss*l)/sub.length}
   }).sort((a,b)=>b.score-a.score||b.w-a.w)
 }
 for(let g=0;g<generations;g++){
   if(stop())return
   const pool=elite.slice(0,population)
   while(pool.length<population){
     const a=pick(random()<.21?initial:elite),b=pick(elite)
     pool.push(mutate(a,b,(.5+random())*(1-.5*g/generations)))
   }
   const shallow=await rank(pool,schedule(starts),limit)
   if(stop())return
   const deep=await rank(shallow.slice(0,keep).map(q=>q.policy),schedule(recheck),c.size==='smoke'?275:1500)
   elite=deep.slice(0,Math.ceil(keep/2)).map(q=>q.policy)
   history.push(deep[0])
   console.log(g+1,usage.jobs,usage.ticks,deep[0].w,deep[0].l,deep[0].d)
   savePoint('training')
   if(usage.ms>c.seconds*1000)break
 }
 const best=elite[0]
 const passive={...best,undertow:{...best.undertow,adaptive:0}}
 const tasks=c.panel.map(([enemy,condition],i)=>({enemy,condition,seed:hold+i*test}))
 const plans=tasks.flatMap(q=>Array.from({length:test},(_,i)=>({...q,seed:q.seed+i})))
 const records={},reports={}
 for(const [id,w] of Object.entries({Helm:rivals.Helm,Cover:rivals.Cover,Passive:passive,Trained:best})){
   if(stop())return
   const games=await play(jobs(w,plans,c.size==='smoke'?300:1500))
   const rows=records[id]=games.map((g,i)=>({...brief(g),enemy:plans[i>>1].enemy}))
   const by=Object.fromEntries(tasks.map((q,i)=>{
     const sub=rows.slice(i*test*2,(i+1)*test*2)
     return [q.enemy+'/'+q.condition,{...summarize(sub),ci:interval(sub,null,4000,seed)}]
   }))
   const result=reports[id]={...summarize(rows),by}
   for(const [ref,prior] of Object.entries(records))if(ref!==id)result[ref]=transitions(rows,prior,seed)
   console.log(id,result.w,result.l,result.d,result.by['Tidal/standard']?.points)
   savePoint(id==='Trained'?'complete':'evaluation',{tasks,n:test,records,reports})
 }
},Number(process.env.S4_MAX_WORKERS||2))
