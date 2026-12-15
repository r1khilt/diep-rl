// Paired population search, with two independently sampled rounds per
// generation. The second round ranks only the shortlist on fresh starts.
import {existsSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {pairs,opponents,hp,summarize} from '../league.js'
import {base,striker} from './index.js'
import {breach} from './breaker.js'

const [name='striker',begin='310000000',gens='30',pop='24',n='8',source='-',limit='875',seconds='3600']=process.argv.slice(2)
const seed=+begin,size=+pop,rounds=+gens,pairCount=+n,cap=+limit
if(![seed,size,rounds,pairCount,cap].every(Number.isInteger)||seed<300000000||
   seed+rounds*3*pairCount>400000000||size<4||rounds<1||pairCount<1||cap<1||!(+seconds>0))
  throw RangeError('Invalid Striker search settings')
const external=source==='-'?{}:read(source)
const scope={...opponents,Prism:read('models/prism.json'),Pioneer:read('models/pioneer.json'),
  Orbit:read('models/orbit.json'),...external.bench,...external.players}
const names=external.focus??['Prism','Prism','Orbit','Tempo','Pioneer','Factory','Spike',
  ...['talonG','Pcurl19o','Wcurl19','Bow','Bastion','Stone','Talon'].filter(k=>scope[k])]
const roster=names.map(k=>typeof scope[k]==='string'?opponents[scope[k]]:scope[k])
if(roster.some(x=>!x)||!roster.length)throw Error('Unknown or empty opposition')
const modes=external.conditions??['standard','standard','standard','arena','physics','lag','open']
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
const ranges={
  gap:[60,890,145],orbit:[-3,3,.8],turn:[6,200,24],chase:[-2,3.6,.75],
  center:[-1.5,3,.95],border:[0,6,1.2],lead:[-.3,1.9,.31],extra:[-9,15,3],
  smooth:[.1,1,.2],arc:[-.2,.2,.045],avoid:[0,14,2],horizon:[6,33,5],
  margin:[-8,56,12],stack:[.7,1.3,.072],weave:[-.18,.18,.05],period:[2,36,6],press:[-200,540,115]
}
const droneRanges={...ranges,guard:[120,540,65],retreat:[0,5,.85],curve:[-.4,2,.4],intercept:[.35,1.5,.24]}
const armor={gap:530,orbit:.9,margin:27,avoid:5,lead:.7,extra:-1,center:-.3}
const armorStats=[0,7,7,7,7,2,3,0]
let elite=[...(external.initial??[]),striker(armorStats,armor),striker(undefined,{...armor,swarm:base}),
  striker([2,7,7,7,6,0,4,0],{gap:640,orbit:1,margin:33,avoid:4,lead:.55,extra:0,center:-.3,stack:.94}),striker()]
// Optional specialist search keeps the seed policy, stats, and all
// non-selected profiles frozen. The same final policy plays every mode.
const focus=external.tuneBreaker
if(focus){
  if(!['factory','volley','both'].includes(focus)||!external.initial?.length)
    throw Error('Breaker search needs initial policies and a valid profile')
  elite=external.initial
}
const factoryRanges={...ranges,gap:[0,200,34],orbit:[-.8,.8,.18],chase:[0,2.5,.31],
  center:[-.55,.55,.14],border:[0,1,.15],avoid:[0,1,.1],stack:[.83,1.16,.03],
  arc:[-.07,.07,.018],weave:[-.09,.09,.02],press:[-110,110,28]}
function specialist(a,b,sigma){
  const child=structuredClone(a.striker)
  const strategy=child.breaker??={}
  const kind=focus==='both'?pick(['factory','volley','volley']):focus
  const space=kind==='factory'?factoryRanges:ranges
  const params=strategy[kind]??={}
  if(random()<.18)Object.assign(params,b.striker.breaker?.[kind])
  const update=(x,lo,hi,sd)=>Math.max(lo,Math.min(hi,x+sigma*sd*normal()))
  if(kind==='volley'){
    if(random()<.45)strategy.start=update(strategy.start??700,0,1100,180)
    if(random()<.45)strategy.health=update(strategy.health??.45,0,.9,.2)
    if(random()<.2)strategy.range=update(strategy.range??950,250,1200,170)
  }
  for(let i=0,n=1+Math.floor(8*random()**1.5);i<n;i++){
    const key=pick(Object.keys(space))
    const fallback=kind==='factory'?breach[key]:undefined
    params[key]=update(params[key]??fallback??child[key]??base[key],...space[key])
  }
  return striker(a.build.stats,child)
}
const history=[],archive=[]
function mutate(a,b,sigma){
  if(focus)return specialist(a,b,sigma)
  const stats=a.build.stats.slice()
  if(random()<.4){
    const from=pick(stats.flatMap((v,i)=>v>0&&i!==1?[i]:[]))
    const to=pick(stats.flatMap((v,i)=>v<7&&i!==from&&i!==7?[i]:[]))
    stats[from]--;stats[to]++
  }
  const child=structuredClone(a.striker)
  const kind=pick(['main','main','main','swarm','heavy'])
  const params=kind==='main'?child:(child[kind]??={})
  const space=kind==='swarm'?droneRanges:ranges
  const donor=kind==='main'?b.striker:b.striker[kind]??{}
  if(random()<.2)Object.assign(params,donor)
  const steps=1+Math.floor(random()**1.25*10)
  for(let j=0;j<steps;j++){
    const key=pick(Object.keys(space)),[lo,hi,scale]=space[key]
    const x=params[key]??child[key]??base[key]
    params[key]=Math.max(lo,Math.min(hi,x+sigma*scale*normal()))
  }
  return striker(stats,child)
}
let next=seed
function schedule(k){
  return Array.from({length:k},()=>({
    rival:random()<(external.self??.15)?pick(archive.length?archive:elite):pick(roster),
    seed:next++,mode:pick(modes)
  }))
}
const path='runs/s7/'+name+'.json',started=Date.now()
await withPool(async(play,usage)=>{
  async function rank(group,tests){
    const rows=await play(group.flatMap(a=>tests.flatMap(q=>pairs(a,q.rival,q.seed,1,q.mode,cap))))
    const games=2*tests.length
    return group.map((w,i)=>{
      const batch=rows.slice(i*games,(i+1)*games)
      const score=batch.reduce((s,g,j)=>{
        const h=g.hp[0]/hp(w)-g.hp[1]/hp(tests[j>>1].rival)
        return s+g.result*(1-.08*g.ticks/g.limit)+(g.result===0?-(external.drawCost??.095):0)+.21*h
      },0)/games
      return {w,score,record:summarize(batch)}
    }).sort((a,b)=>b.score-a.score)
  }
  for(let g=0;g<rounds;g++){
    if(existsSync('runs/s7/STOP')||Date.now()-started>1000*+seconds)break
    const group=Array.from({length:size},(_,i)=>elite[i]??mutate(pick(elite),pick(elite),(.4+random())*(1-.6*g/rounds)))
    const quick=await rank(group,schedule(pairCount))
    const finalists=quick.slice(0,Math.max(3,Math.ceil(size*.28))).map(r=>r.w)
    const deep=await rank(finalists,schedule(2*pairCount))
    elite=deep.slice(0,Math.max(2,Math.ceil(size*.16))).map(r=>r.w)
    if(g%4===0||g+1===rounds)archive.push(elite[0])
    const {record,score}=deep[0]
    history.push({generation:g+1,score,record})
    save(path,{name,seed,rounds,size,pairCount,cap,source,names,modes,usage,history,archive,elite,best:elite[0],next})
    console.log(g+1,usage.jobs,usage.ticks,Math.round(usage.ms/1000),record.w,record.l,record.d,score.toFixed(3))
  }
},Number(process.env.S4_MAX_WORKERS||4))
