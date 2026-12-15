// Paired search. Every contender sees the same two seats per sampled start.
// Tournament selection, rechecks and the final panel draw disjoint starts.
import {existsSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,brief,summarize} from '../league.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'
import {defaults} from './index.js'

const [name='breakwater-pilot',path='runs/s7/'+name+'-in.json']=process.argv.slice(2)
const c=read(path)
if(c.family==='towline'){
  if(!/^breakwater-towline-(?:smoke|pilot|train|more|varied|check|shift)-[0-9]+$/.test(name)||
    name!=='breakwater-towline-'+c.stage+'-'+c.part||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Towline training task')
  const {run}=await import('../towline/tree.js')
  const {digest}=await import('../matched.js')
  const weights=read('runs/s7/towline-'+c.stage+'-roster.json')
  if(digest(weights)!==c.rosterHash)throw Error('Changed Towline pilots')
  const {rosterHash,...rest}=c
  await run({...rest,...weights},'runs/s7/'+name+'.json')
}else if(c.family==='fjord'){
  if(!/^breakwater-fjord-(?:smoke|pilot|dev|train|check|hold|adapt)-[0-9]+$/.test(name)||
    name!=='breakwater-fjord-'+c.stage+'-'+c.part||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Fjord collection')
  const {hydrate,run}=await import('../tandem/collect.js')
  await run(hydrate(c,read('runs/s7/fjord-'+c.stage+'-roster.json')),'runs/s7/'+name+'.json')
}else if(c.family==='veer'){
  if(!/^breakwater-veer-(?:smoke|pilot|train|scale)-[0-9]+$/.test(name)||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Veer search name')
  const {search}=await import('../veer/search.js')
  const {digest}=await import('../matched.js')
  const roster=read('runs/s7/veer-league.json')
  if(digest(roster)!==c.rosterHash)throw Error('Changed Veer roster')
  delete c.rosterHash
  await search({...c,...roster},'runs/s7/'+name+'.json')
}else if(c.family==='relay'){
  if(!/^breakwater-relay-(?:smoke|pilot|dev|risk|train|fast|familiar|transfer|shift)-[0-9]+$/.test(name)||
    name!=='breakwater-relay-'+c.stage+'-'+c.part||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Relay collection')
  const {hydrate,run}=await import('../tandem/collect.js')
  await run(hydrate(c,read('runs/s7/relay-'+c.stage+'-roster.json')),'runs/s7/'+name+'.json')
}else if(c.family==='luff'){
  if(!/^breakwater-luff-(?:pilot|train|scale|heavy|long|dev|transfer)-[0-9]+$/.test(name)||
    name!=='breakwater-luff-'+c.stage+'-'+c.part||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Luff collection')
  const {hydrate,run}=await import('../tandem/collect.js')
  await run(hydrate(c,read('runs/s7/luff-'+c.stage+'-roster.json')),'runs/s7/'+name+'.json')
}else if(c.family==='tandem'){
  if(!/^breakwater-tandem-(?:smoke|pilot|train|scale)-[0-9]+$/.test(name)||
    name!=='breakwater-tandem-'+c.stage+'-'+c.part||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Tandem collection')
  const {hydrate,run}=await import('../tandem/collect.js')
  await run(hydrate(c,read('runs/s7/tandem-'+c.stage+'-roster.json')),'runs/s7/'+name+'.json')
}else if(c.family==='gyre'){
  if(!/^breakwater-gyre-(?:smoke|pilot|train|scale|neap|neapcheck)-[0-9]+$/.test(name)||path!=='runs/s7/'+name+'-in.json')
    throw Error('Invalid Gyre search name')
  const equipped=name.startsWith('breakwater-gyre-neap')
  if(equipped!==(c.loadout==='Vortex'))throw Error('Gyre build mismatch')
  const {search}=await import('../gyre/league.js')
  if(c.bench===null){
    const {digest}=await import('../matched.js')
    c.bench=read(equipped?'runs/s7/neap-league.json':'runs/s7/gyre-league.json')
    if(digest(c.bench)!==c.rosterHash)throw Error('Changed Gyre opponents')
    delete c.rosterHash
  }
  await search(c,'runs/s7/'+name+'.json')
}else await original()

async function original(){
const {family,seed,starts,recheck,keep,candidates,generations,initial,rivals,test,limit}=c
const hold=seed+50000,holdEnd=hold+test*c.panel.length
if(!/^breakwater-[\w.-]+$/.test(name)||![seed,starts,recheck,keep,candidates,generations,test,limit].every(n=>n>0&&Number.isInteger(n))||
 seed%100000||seed<1021000000||seed>=1029000000||generations*(starts+recheck)>50000||holdEnd>seed+100000||
 keep>candidates||!initial.length)throw Error('Invalid Breakwater search')
const random=rng(seed),pick=list=>list[Math.floor(random()*list.length)]
const delta=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(Math.PI*2*random())
const ranges={
 warm:[16,150,25],future:[2,16,3],incoming:[.15,1,.2],own:[.1,1,.2],lead:[-.35,1.8,.35],
 bias:[0,1,.25],rate:[.22,1,.12],floor:[0,.55,.13],inertia:[-1,5,1],avoid:[0,8,1.5],
 drift:[0,1.7,.32],width:[15,65,8],protect:[0,5,.85],block:[0,1,.15],tie:[0,.25,.04],
 momentum:[-2,4,.85],intercept:[0,1,.3],couple:[0,1,.25],
 gap:[170,470,50],drive:[.1,6,.8],slide:[0,4,.6],turn:[10,125,16],margin:[5,44,5],
 danger:[.4,19,3],hold:[0,2,.34],attack:[-1,3.5,.8]
}
if(family==='short')ranges.future=[1,5,1]
if(family==='clear')for(const k of ['future','incoming','own','lead','bias'])delete ranges[k]
const steering=new Set(['couple','gap','drive','slide','turn','margin','danger','hold','attack'])
function mutate(a,b,scale){
 const w=structuredClone(a),p=w.breakwater={...defaults,...w.breakwater}
 if(family!=='aim'&&family!=='sweep'&&random()<.15)p.move=1-p.move
 const keys=Object.keys(ranges).filter(k=>p.move||!steering.has(k))
 const n=3+Math.floor(random()*7)
 for(let i=0;i<n;i++){
   const key=pick(keys),[lo,hi,sd]=ranges[key]
   const proposed=random()<.18?b.breakwater[key]??defaults[key]:p[key]+sd*delta()*scale
   const v=Math.max(lo,Math.min(hi,proposed))
   p[key]=['turn','future','warm'].includes(key)?Math.round(v):v
 }
 return w
}
let next=seed,elite=initial
const history=[],stop=()=>existsSync('runs/s7/STOP')
function permute(input){
 const a=[...input]
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1)),tmp=a[i]
   a[i]=a[j];a[j]=tmp
 }
 return a
}
const schedule=n=>{
 let enemy=[],mode=[]
 return Array.from({length:n},()=>{
   if(!enemy.length)enemy=permute(c.enemies)
   if(!mode.length)mode=permute(c.modes)
   return {seed:next++,condition:mode.pop(),enemy:enemy.pop()}
 })
}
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
   const pool=elite.slice(0,candidates)
   while(pool.length<candidates){
     const a=pick(random()<.21?initial:elite),b=pick(elite)
     pool.push(mutate(a,b,(.5+random())*(1-.5*g/generations)))
   }
   const first=await rank(pool,schedule(starts),limit)
   if(stop())return
   // Reserve one seat for the incumbent so a poor first draw alone cannot retire it.
   const shortlist=first.slice(0,keep).map(q=>q.policy)
   if(g&&!shortlist.includes(elite[0]))shortlist[keep-1]=elite[0]
   const deep=await rank(shortlist,schedule(recheck),limit)
   elite=deep.slice(0,Math.ceil(keep/2)).map(q=>q.policy)
   history.push(deep[0])
   console.log(g+1,usage.jobs,usage.ticks,deep[0].w,deep[0].l,deep[0].d)
   savePoint('training')
   if(usage.ms>c.seconds*1000)break
 }
 const best=elite[0],control={...best,breakwater:{...best.breakwater,future:family==='clear'?10:0}}
 const tasks=c.panel.map(([enemy,condition],i)=>({enemy,condition,seed:hold+i*test}))
 const plans=tasks.flatMap(q=>Array.from({length:test},(_,i)=>({...q,seed:q.seed+i})))
 const records={},reports={}
 for(const [id,w] of Object.entries({Tidal:rivals.Tidal,[family==='clear'?'Forecast':'Static']:control,Trained:best})){
   if(stop())return
   const games=await play(jobs(w,plans,limit))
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
}
