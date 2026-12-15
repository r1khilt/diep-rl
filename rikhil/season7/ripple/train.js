// Tune only the parameters above a frozen Summit. The input contains every
// controller and opponent so each shard can run entirely offline.
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {pairs,summarize,brief} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {defaults} from './index.js'

const [name='ripple-scan',input='runs/s7/'+name+'-in.json']=process.argv.slice(2)
const c=read(input),{seed,controls,rivals,population,starts,keep,recheck,generations,limit,test}=c
if(!/^ripple[\w.-]+$/.test(name)||seed%100000||seed<901000000||seed>=909000000||
 ![seed,population,starts,keep,recheck,generations,limit,test].every(v=>Number.isInteger(v)&&v>0)||
 keep>population||generations*(starts+recheck)>50000||test*c.testPanel.length>50000)throw Error('Invalid Ripple shard')
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(Math.PI*2*random())
const ranges={gap:[172,490,55],turn:[10,105,14],drive:[.4,5,.7],orbit:[.12,3.3,.49],hold:[0,1.55,.27],
  follow:[-.2,.55,.1],margin:[8,39,4],danger:[1,19,3],burst:[0,5,.82],need:[-.2,1.8,.3],linger:[1,24,4],
  aim:[0,2.4,.6],rate:[.2,1,.15],shield:[0,.65,.1],warm:[25,260,36],reserve:[0,.98,.21],
  withdraw:[60,360,56],guard:[-.5,3,.48]}
const keys=Object.keys(ranges)
const policy=ripple=>({...controls.Summit,ripple})
function mutate(parent,donor,scale){
  const q={...defaults,...parent}
  const cross=random()<.28
  const n=2+Math.floor(random()*7)
  for(let i=0;i<n;i++){
    const k=pick(keys),[min,max,sigma]=ranges[k]
    const v=cross&&random()<.5?donor[k]??defaults[k]:q[k]+sigma*scale*normal()
    q[k]=Math.max(min,Math.min(max,['turn','warm','linger'].includes(k)?Math.round(v):v))
  }
  return q
}
const started=Date.now(),history=[]
let next=seed,elite=c.initial
function schedule(n){
  const offset=Math.floor(random()*c.train.length)
  return Array.from({length:n},(_,i)=>({enemy:c.train[(i+offset)%c.train.length],
    condition:pick(['standard','standard','arena','arena','open']),seed:next++}))
}
const jobs=(w,tasks,max)=>tasks.flatMap(q=>pairs(w,rivals[q.enemy],q.seed,1,q.condition,max))
const hold=seed+50000,holdEnd=hold+test*c.testPanel.length
const cap=c.size==='smoke'?220:1500
const stop=()=>existsSync('runs/s7/STOP')
await withPool(async(play,usage)=>{
  const checkpoint=(phase,other={})=>save('runs/s7/'+name+'.json',{
    seed,next,hold,holdEnd,style:c.style,usage,history,best:policy(elite[0]),phase,...other})
  async function rank(pool,tasks,max){
    const games=await play(pool.flatMap(q=>jobs(policy(q),tasks,max)))
    return pool.map((q,i)=>{
      const rows=games.slice(i*tasks.length*2,(i+1)*tasks.length*2)
      const {w,l,d}=summarize(rows)
      const score=(w-c.loss*l)/rows.length
      return {q,w,l,d,score}
    }).sort((a,b)=>b.score-a.score||b.w-a.w)
  }
  for(let g=0;g<generations;g++){
    if(stop())return
    if(g&&Date.now()-started>1000*c.seconds)break
    const pool=elite.slice(0,population)
    const unique=new Set(pool.map(q=>JSON.stringify({...defaults,...q})))
    while(pool.length<population){
      const base=pick(random()<.18?c.initial:elite)
      const q=mutate(base,pick(elite),(.45+random())*(1-.55*g/generations))
      const key=JSON.stringify(q)
      if(!unique.has(key)){pool.push(q);unique.add(key)}
    }
    const shallow=await rank(pool,schedule(starts),limit)
    if(stop())return
    const deep=await rank(shallow.slice(0,keep).map(z=>z.q),schedule(recheck),cap)
    elite=deep.slice(0,Math.ceil(keep/2)).map(z=>z.q)
    history.push(deep[0])
    console.log(g+1,usage.jobs,usage.ticks,deep[0].w,deep[0].l,deep[0].d)
    checkpoint('train')
  }
  const cases=c.testPanel.flatMap((enemy,i)=>Array.from({length:test},(_,k)=>({
    enemy,condition:['standard','arena','open'][k%3],seed:hold+i*test+k})))
  const records={},reports={}
  for(const [id,w] of Object.entries({...controls,Trained:policy(elite[0])})){
    if(stop())return
    const rows=await play(jobs(w,cases,cap))
    records[id]=rows.map((g,i)=>({...brief(g),enemy:cases[i>>1].enemy}))
    reports[id]={...summarize(rows),by:Object.fromEntries(c.testPanel.map(k=>[k,summarize(records[id].filter(r=>r.enemy===k))]))}
    checkpoint('evaluation',{records,reports})
  }
  for(const id of Object.keys(controls))reports.Trained[id]=transitions(records.Trained,records[id],seed)
  console.log('holdout',usage.jobs,reports.Trained.Kestrel.points,reports.Trained.Duelist.points)
  checkpoint('complete',{records,reports})
},Number(process.env.S4_MAX_WORKERS||2))
