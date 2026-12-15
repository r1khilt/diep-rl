// Run from rikhil. Each generation screens on identical starts then
// reranks finalists (including the incumbent) with paired seats.
import {existsSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {job,hp,summarize} from '../league.js'
import {roster as loadRoster} from './roster.js'
import {model,defaults,adapt} from './index.js'

const [name='flock',seedText='210000000',focus='mixed',...args]=process.argv.slice(2)
const [generations=80,pop=32,quick=14,depth=24,seconds=1200]=args.slice(0,5).map(Number)
const seed=Number(seedText),stopAfter=Number(process.env.FLOCK_GENERATIONS??generations)
if(![stopAfter,generations,pop,quick,depth,seconds].every(x=>Number.isInteger(x)&&x>0)||
    !/^flock[\w-]*$/.test(name)||!Number.isInteger(seed)||seed<200000000||
    seed+generations*1000>=300000000||quick>500||depth>500||quick<2||depth<2||pop<3)
  throw Error('Expected flockNAME seed focus generations population quick depth seconds [initial.json]')
const roster=loadRoster(args[6])
const mirror=['P','W','Pcurl19o','Wcliff19o','talon','snow','talonG','snowG','Speed','Feral','Wing']
const wall=['Striker','Striker','Striker','Bow','Prism','Spread','Tempo']
const heavy=['ember','moon','Orbit','Stone','Arc','Hybrid','Annihilator']
const rush=['Ram','Spike','Booster','Fighter','Danny']
const pools={mirror,wall,heavy,rush,mixed:[...mirror,...wall,...heavy.slice(0,3),...rush.slice(0,2),'Bastion','Forge']}
if(!pools[focus])throw Error('Unknown focus '+focus)
const modes=['standard','standard','standard','arena','physics','lag','open']
const initial=args[5]&&args[5]!=='-'?read(args[5]):null
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(Math.PI*2*random())
const settings={
  gap:[100,1030,180],drive:[.05,5,1],orbit:[-4,4,1.5],swap:[10,245,55],center:[-2,4,1.2],
  shadow:[-2,4,1.3],avoid:[0,16,3],margin:[-18,82,20],horizon:[7,36,6],
  pursuit:[0,1.5,.43],forecast:[-5,32,7],sticky:[0,3,.5],vision:[0,6,1.3],
  lead:[-4,17,4],anticipate:[-12,23,8],smooth:[.06,1,.25],trim:[-1,2,.57],
  flank:[-750,750,260],release:[60,640,165],opener:[-600,600,230]
}
const wallKeys={gather:[0,8,2],standoff:[220,670,105],bearing:[-3.1,3.1,1],commit:[20,140,26]}
const rushKeys={pace:[8,18,2],ahead:[-4,24,6],round:[1,15,3]}
const stats=['07777320','07777140','17777220','47777010','73777110','55777020','27777120','35777310']
const candidates=stats.map(s=>model({},Array.from(s,Number)))
let elite=initial?.elite??(initial?[initial]:candidates)
const archive=[],history=[],start=Date.now()
function mutate(a,b,g){
  const stat=a.build.stats.slice()
  if(random()<.4&&!initial){
    const from=pick([0,1,5,6,0,1].filter(k=>stat[k]>0))
    const to=pick([0,1,5,6,0,1].filter(k=>stat[k]<7&&k!==from))
    const n=Math.min(stat[from],7-stat[to],1+Math.floor(4*random()**2))
    stat[from]-=n;stat[to]+=n
  }
  const mode=focus==='mirror'?'base':focus==='mixed'?pick(['base','base','base','wall','wall','heavy','rush']):focus
  const limits={...settings,...(mode==='wall'?wallKeys:mode==='rush'?rushKeys:{})}
  const params={...defaults,...a.flock.base,...adapt[mode],...a.flock[mode]}
  const patch={...a.flock[mode]}
  const sigma=(.25+1.15*random())*(1-.5*g/generations)
  const keys=Object.keys(limits)
  for(let j=0,n=2+Math.floor(10*random()**1.25);j<n;j++){
    const k=pick(keys),[lo,hi,step]=limits[k]
    const x=(random()<.35?b.flock[mode]?.[k]:undefined)??params[k]
    patch[k]=Math.max(lo,Math.min(hi,x+normal()*sigma*step))
  }
  if(mode==='wall'&&random()<.23)patch.gather=0
  if(random()<.16)patch.flank=0
  return model({...a.flock,[mode]:patch},stat)
}
function panel(s,n,paired){
  const out=[]
  while(out.length<n){
    const id=pick(pools[focus]),mode=pick(modes)
    const self=(focus==='mirror'||focus==='mixed')&&random()<.16
    const w=self?pick([...elite,...archive]):roster[id]
    if(!w)throw Error('Missing opponent '+id)
    const seat=random()<.5?0:1
    out.push([w,s,seat,mode,paired?835:515])
    if(paired&&out.length<n)out.push([w,s,1-seat,mode,835])
    s++
  }
  return out
}
await withPool(async(play,usage)=>{
  async function race(list,tests){
    const rows=await play(list.flatMap(w=>tests.map(t=>job(w,...t))))
    const n=tests.length
    return list.map((w,i)=>{
      const games=rows.slice(i*n,(i+1)*n)
      const score=games.reduce((sum,r,k)=>sum+r.result*(1-.065*r.ticks/r.limit)
        +.24*(r.hp[0]/hp(w)-r.hp[1]/hp(tests[k][0]))+.06*Math.tanh((r.hurt[1]-r.hurt[0])/120),0)/n
      return {model:w,score,...summarize(games)}
    }).sort((a,b)=>b.score-a.score)
  }
  for(let g=0;g<generations;g++){
    if(existsSync('runs/s7/STOP'))throw Error('stop')
    const variants=Array.from({length:pop},(_,i)=>elite[i]??mutate(pick(elite),pick(elite),g))
    const screen=await race(variants,panel(seed+1000*g,quick,false))
    const top=screen.slice(0,Math.ceil(pop/5)).map(x=>x.model)
    if(!top.includes(elite[0]))top.push(elite[0])
    const final=await race(top,panel(seed+1000*g+500,depth,true))
    for(const row of final)row.rank=.72*row.score+.28*screen.find(x=>x.model===row.model).score
    final.sort((a,b)=>b.rank-a.rank)
    elite=final.slice(0,Math.max(2,Math.ceil(pop/9))).map(r=>r.model)
    const {model:best,...report}=final[0]
    history.push({...report,g:g+1,stats:best.build.stats})
    const ms=Date.now()-start,done=g+1>=Math.min(stopAfter,generations)||ms>=seconds*1000
    if(done||g%5===0)archive.push(best)
    save('runs/s7/'+name+'.json',{seed,focus,g:g+1,usage,ms,elite,archive,history,argv:process.argv.slice(2)})
    console.log(name,g+1,usage.jobs,usage.ticks,Math.round(ms/1000),report.points.toFixed(3),best.build.stats.join(''))
    if(done)break
  }
})
