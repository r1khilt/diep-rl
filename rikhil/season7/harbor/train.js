// Optional larger search. Evolve the camera override around a fixed Summit,
// never the build or detector signature. Held-out opponents stay closed.
import {rng} from '../../sim/engine.js'
import {build} from '../builds.js'
import {defaults} from './index.js'
import {pool,training,schedule,Summit} from './arena.js'
import {summarize} from '../league.js'
import {read} from '../../season6/common.js'

const ranges={
  focus:[.1,1.8,.26],lead:[.2,1.6,.24],save:[0,.65,.12],tilt:[0,1,.23],min:[1,4,.92],
  range:[55,550,90],dodge:[0,2,.27],horizon:[8,24,3],body:[.2,1.3,.18],
  offset:[-1.5,4,.9],feint:[0,1.15,.24],period:[8,36,5]
}
const keys=Object.keys(ranges),modes=['open','standard','lag','arena','physics']
export function mutate(draw,parents,temperature){
  const pick=a=>a[Math.floor(draw()*a.length)]
  const p={...pick(parents)},donor=pick(parents)
  const n=1+Math.floor(draw()**2*7)
  for(let i=0;i<n;i++){
    const k=pick(keys),[lo,hi,sd]=ranges[k]
    const noise=Math.sqrt(-2*Math.log(1-draw()))*Math.cos(2*Math.PI*draw())
    const value=((draw()<.27?donor:p)[k]??defaults[k])+sd*temperature*noise
    const v=Math.max(lo,Math.min(hi,value))
    p[k]=['min','horizon','period'].includes(k)?Math.round(v):v
  }
  if(draw()<.15)p.drag=p.drag?0:1
  if(draw()<.17)p.feint=0
  if(draw()<.17)p.dodge=0
  return p
}

export const field={Formation:training.Formation,Citadel:training.Citadel,
  Dash:{...training.Formation,build:build(52,[6,7,7,7,6,0,0,0])},
  Flex:{...training.Citadel,build:build(52,[3,7,7,7,7,1,1,0])}}

export function grade(rows){
  const stats=summarize(rows)
  const hp=rows.reduce((n,g)=>n+(g.hp[0]-g.hp[1])/200,0)/rows.length
  const points=Object.keys(field).map(id=>rows.filter(r=>r.enemy===id)).filter(a=>a.length).map(a=>summarize(a).points)
  return {...stats,fitness:.88*stats.points+.12*Math.min(...points)+.035*hp}
}

export async function train(args,{checkpoint=()=>{},workers,deadline=Infinity,log=console.error}={}){
  const [s='925000000',g='2',w='8',a='8',b='12']=args
  const seed=+s,generations=+g,width=+w,first=+a,second=+b
  if(![seed,generations,width,first,second].every(Number.isInteger)||generations<1||width<5||first<4||second<4||
     seed<920000000||seed+generations*(first+second)>930000000)throw Error('Invalid training size or seed')
  const draw=rng(seed),local=read('season7/harbor/local.json').harbor
  let elite=[local,{...local,drag:1,body:.9,lead:1,offset:0},{...local,feint:.35,period:13}],cursor=seed
  const history=[]
  const panel=(size,limit)=>{
    const jobs=[]
    const start=Math.floor(draw()*modes.length),offset=Math.floor(draw()*4)
    for(let i=0;i<size;i++){
      const enemy=Object.keys(field)[(i+offset)%4]
      jobs.push(...schedule({[enemy]:field[enemy]},[modes[(i+start)%modes.length]],cursor++,1,limit))
    }
    return jobs
  }
  return pool(async(play,usage)=>{
    const record=()=>({seed,generations,width,first,second,usage:{...usage},history,
      completed:history.length,cutoff:history.length<generations&&performance.now()>=deadline,
      best:{...Summit,harbor:elite[0]}})
    const report=(stage,generation)=>{
      const state=record()
      checkpoint({...state,stage})
      log('Harbor',stage,generation,'jobs',usage.jobs,'ticks',usage.ticks,'ms',Math.round(usage.ms))
    }
    for(let k=0;k<generations;k++){
      const list=[...elite]
      while(list.length<width)list.push(mutate(draw,elite,1-.5*k/generations))
      const pilots=ids=>Object.fromEntries(ids.map(i=>[i,{...Summit,harbor:list[i]}]))
      const initial=await play(pilots(list.map((_,i)=>i)),panel(first,800))
      if(!initial)break
      report('screen',k+1)
      const ranked=list.map((_,i)=>({i,...grade(initial[i])})).sort((a,b)=>b.fitness-a.fitness)
      const picks=[...new Set([0,...ranked.slice(0,Math.ceil(width/4)).map(e=>e.i)])]
      const replay=await play(pilots(picks),panel(second,1500))
      if(!replay)break
      const results=picks.map(i=>{
        const stats=grade(replay[i])
        return {i,...stats,value:.75*stats.fitness+.25*ranked.find(r=>r.i===i).fitness}
      }).sort((a,b)=>b.value-a.value)
      elite=results.slice(0,Math.max(2,Math.ceil(width/8))).map(({i})=>list[i])
      history.push({k,cursor,ranked,results,elite})
      report('selected',k+1)
    }
    report(history.length===generations?'finished':'cutoff',history.length)
    return record()
  },{workers,deadline})
}
if(import.meta.main)console.log(JSON.stringify(await train(process.argv.slice(2))))
