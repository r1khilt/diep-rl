// Search context-specific controller settings with paired, adaptive sampling.
// Every generation shortlists on one batch and challenges the survivors
// against a new batch. Older opponents prevent a single counter dominating.
import {read,save} from '../season6/common.js'
import {rng} from '../sim/engine.js'
import {withPool} from '../season4/pool.js'
import {job,hp,summarize,opponents} from './league.js'
import {build,types} from './builds.js'
import {defaults,prior} from './pilot.js'
import {existsSync} from 'node:fs'
const [name,filename]=process.argv.slice(2)
const config=read(filename)
const {seed,player,teachers,generations=130,pop=18,check=5,quick=12,depth=22,limit=675,seconds=1200}=config
const rand=rng(seed),pick=a=>a[Math.floor(rand()*a.length)]
const gaussian=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())
const bounds=(v,l,h)=>Math.max(l,Math.min(h,v))
const {tank}=player.build
const heavy=[49,25,10].includes(tank)
const spaces={
  gap:[-70,870,130],drive:[.2,6,1.1],orbit:[-4,4,1.2],switch:[5,210,40],
  chase:[-2.5,3.5,.95],center:[-2,4,1.1],wall:[0,6,1.4],
  avoid:[0,15,2.5],horizon:[6,32,5],margin:[-15,68,20],early:[-580,600,190],
  retreat:[0,.98,.27],escape:[0,590,150],smooth:[.08,1,.23],
  lead:[-.4,2,.42],extra:[-10,14,3.5],arc:[-.25,.25,.07],weave:[-.24,.24,.059],
  period:[2,65,15],stack:[.35,1.4,.18],cycle:[-1,1,.8],juke:[-4,4,1.85],
  squeeze:[-200,540,150],cut:[-68,68,25],flank:[-98,98,30],
  ...(config.arrival?{until:[3,100,14],rest:[0,34,9]}:{}),
  ...(player.guide&&tank===12?{bend:[0,780,240],release:[40,630,125],fade:[20,440,95],flip:[10,210,46],lock:[10,330,65]}:{}),
  ...(heavy?{commit:[-300,610,210],prepare:[0,35,11],delay:[0,12,4],range:[170,850,145],wait:[0,56,18]}:{})
}
const randomKeys=Object.keys(spaces).filter(k=>!player.guide||tank!==12||!['arc','weave','stack','period','cycle','flank'].includes(k))
const params={...defaults,...prior(tank),juke:0,squeeze:0,cut:0,flank:0,
              range:420,commit:0,prepare:12,delay:0,wait:0,...(config.arrival?{until:25,rest:0}:{}),...(player.guide?{bend:0,release:245,lock:60,fade:120,flip:90}:{}),...player.pilot}
const field=player.guide?'guide':'adapt'
const base={...player,pilot:params,[field]:player[field]||{}}
const league=teachers.map(t=>typeof t==='string'?opponents[t]:t)
const modes=config.modes??['standard','standard','arena','lag','physics','open']
const variants=['volley','heavy','swarm','minions','rush']
function mutate(a,b,magnitude) {
  const child={...a,pilot:{...a.pilot},[field]:{...a[field]}}
  const stat=a.build.stats.slice()
  if(rand()<(config.stats??.15))for(let j=0,n=rand()<.8?1:2;j<n;j++){
    const i=pick(stat.flatMap((x,i)=>x>0?[i]:[]))
    const k=pick(stat.flatMap((x,k)=>x<types[tank].stats[k].max&&k!==i?[k]:[]))
    if(k!==undefined){stat[i]--;stat[k]++}
  }
  child.build=build(tank,stat)
  const group=rand()<(config.baseRate??.57)?'base':pick(config.styles||variants)
  const target=group==='base'?child.pilot:child[field][group]={...a[field][group]}
  const other=group==='base'?b.pilot:b[field]?.[group]||{}
  if(rand()<.11)Object.assign(target,other)
  if(rand()<.09)target.track=!target.track
  if(player.guide&&a.brain){
    if(rand()<.12)target.lockAim=!target.lockAim
    if(rand()<.12)target.lockMove=!target.lockMove
  }
  if(player.guide&&rand()<.08)target.bend=0
  const edits=1+Math.floor(rand()**1.5*10)
  for(let j=0;j<edits;j++){
    const key=pick(randomKeys),[l,h,sd]=spaces[key]
    const x=target[key]??child.pilot[key]??params[key]
    target[key]=bounds(x+sd*gaussian()*magnitude,l,h)
  }
  return child
}
const archive=[],history=[],started=Date.now()
let elite=[base],older=[],difficulty=league.map(()=>.45)
const weighted=()=>{
  if(rand()<.35)return Math.floor(rand()*league.length)
  let r=rand()*difficulty.reduce((s,x)=>s+x,0)
  return difficulty.findIndex((v,i)=>(r-=v)<0||i===league.length-1)
}
function schedule(offset,n){
  const tasks=[]
  for(let j=0;j<n;j+=2){
    const k=weighted()
    const self=rand()<(config.self??.16)
    const q=self?(older.length&&rand()<.5?pick(older):pick(elite)):league[k]
    const mode=pick(modes)
    for(let seat=0;seat<2;seat++)tasks.push([q,offset+j/2,seat,mode,limit,self?-1:k])
  }
  return tasks
}
function score(g,w,v){
  const life=g.hp[0]/hp(w)-g.hp[1]/hp(v)
  const pain=Math.tanh((g.hurt[1]-g.hurt[0])/160)
  return g.result*(1.03-.08*g.ticks/g.limit)+(g.result===0?-.085:0)+.16*life+.04*pain
}
await withPool(async(play,usage)=>{
  const evaluate=async (list,tests)=>{
    const jobs=list.flatMap(w=>tests.map(([q,s,seat,m,cap])=>job(w,q,s,seat,m,cap)))
    const games=await play(jobs),n=tests.length
    return list.map((w,j)=>{
      const part=games.slice(j*n,(j+1)*n)
      const values=part.map((g,k)=>score(g,w,tests[k][0]))
      return {w,value:values.reduce((s,v)=>s+v,0)/n,stats:summarize(part),part}
    })
  }
  for(let g=0;g<generations;g++){
    if(existsSync('runs/s7/STOP'))throw Error('stop')
    const set=Array.from({length:pop},(_,i)=>{
      if(i<elite.length)return elite[i]
      const a=pick(elite),b=pick(elite)
      return mutate(a,b,(.25+.95*rand())*(1-.5*g/generations))
    })
    const search=await evaluate(set,schedule(seed+g*100,quick))
    search.sort((a,b)=>b.value-a.value)
    const list=search.slice(0,check).map(x=>x.w)
    if(!list.includes(elite[0]))list.push(elite[0])
    const panel=schedule(seed+g*100+40,depth)
    const results=await evaluate(list,panel)
    for(const res of results){
      const first=search.find(x=>x.w===res.w)
      res.rank=.29*first.value+.71*res.value
    }
    results.sort((a,b)=>b.rank-a.rank)
    const choice=results[0]
    for(let i=0;i<panel.length;i++){
      const k=panel[i][5]
      if(k>=0)difficulty[k]=.90*difficulty[k]+.10*(.15+.5*(1-choice.part[i].result))
    }
    elite=results.slice(0,3).map(r=>r.w)
    if(g%5===0)older.push(choice.w)
    history.push({g:g+1,score:choice.rank,...choice.stats})
    const last=g+1===generations||Date.now()-started>seconds*1000
    if((g+1)%10===0||last)archive.push(choice.w)
    if(g%5===0||last){
      const strip=p=>player.brain&&config.stats===0?{build:p.build,pilot:p.pilot,[field]:p[field]}:p
      save('runs/s7/'+name+'.json',{seed,g:g+1,usage,archive:archive.map(strip),elite:elite.map(strip),
        brain:player.brain&&config.stats===0?player.brain:undefined,history,ms:Date.now()-started})
      console.log(g+1,usage.jobs,usage.ticks,Math.round(usage.ms/1000),choice.rank.toFixed(3),choice.w.build.stats.join())
    }
    if(last)break
  }
},Number(process.env.S4_MAX_WORKERS||5))
