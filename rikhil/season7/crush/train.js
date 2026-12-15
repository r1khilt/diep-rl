// Shared-start evolutionary screen, followed by paired fresh starts for
// the finalists. Only the Factory override changes. Dance stays frozen.
import {existsSync} from 'node:fs'
import {save,read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {rng} from '../../sim/engine.js'
import {job,hp,summarize} from '../league.js'
import {field,crush} from './league.js'
import {defaults} from './index.js'
const [name='crush',s='239000000',focus='mixed',...args]=process.argv.slice(2)
const [generations=90,pop=32,screen=20,depth=40,seconds=1200]=args.slice(0,5).map(Number)
const seed=+s,until=Number(process.env.CRUSH_GENERATIONS??generations)
if(!/^crush[\w-]*$/.test(name)||![generations,pop,screen,depth,seconds,seed,until].every(k=>Number.isInteger(k)&&k>0)||
    seed<230000000||seed+generations*1000>=250000000||pop<5||screen>500||depth>500||depth%2)
  throw Error('Expected crushNAME seed focus generations population screen depth seconds [checkpoint] [extra]')
const initial=args[5]&&args[5]!=='-'?read(args[5]):null
const extra=args[6]?read(args[6]):{}
const league={...field,...extra.players}
const names=extra.names??['Bastion','Citadel','Bastion','Citadel','Forge','Adaptive','Factory']
const modes=extra.modes??{
  sync:['standard','standard','arena','physics','lag','open'],
  mixed:['standard','standard','physics','lag','arena','open'],
  stock:['standard','standard','arena','open','physics'],
  lag:['lag'],space:['open','wide','danny']
}[focus]
if(!modes||names.some(k=>!league[k]))throw Error('Invalid field')
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.sin(Math.PI*2*random())
const ranges={
  gap:[-120,610,125],chase:[-1.5,3,.9],cut:[-2,2,.7],orbit:[-1,1,.24],
  smooth:[.06,1,.2],lead:[-.15,1.6,.25],extra:[-8,12,3.4],stack:[.55,1.35,.12],
  guard:[0,750,160],front:[-1,1,.62],minLead:[.2,1.7,.4],strafe:[0,6,.6],
  avoid:[0,7,.55],margin:[-16,54,16],horizon:[6,37,6],delay:[-3,9,2],fuzz:[0,.22,.055]
}
if(focus==='sync')Object.assign(ranges,{sync:[-1.6,1.6,.42],offset:[-8,8,3]})
let elite=initial?.elite??(initial?[initial]:[
  {},{guard:320,front:.5},{lead:.82,extra:0},{offhand:0},{gap:0,strafe:.01,avoid:.01,lead:.55},
  {guard:580,gap:450,front:-.2,strafe:1,avoid:.5},{lead:.32,extra:3,avoid:.2}
].map(crush))
function child(g){
  const a=pick(elite),b=pick(elite),params={...a.crush}
  const delayed=focus==='lag'||focus==='mixed'&&random()<.13
  const patch=delayed?params.lag={...params.lag}:params
  const other=delayed?b.crush.lag??{}:b.crush
  const keys=Object.keys(ranges),sigma=(.3+1.1*random())*(1-.65*g/generations)
  for(let j=0,n=1+Math.floor(9*random()**1.5);j<n;j++){
    const k=pick(keys),[lo,hi,scale]=ranges[k]
    const mu=(random()<.25?other[k]:undefined)??patch[k]??a.crush[k]??defaults[k]
    patch[k]=Math.max(lo,Math.min(hi,mu+normal()*sigma*scale))
  }
  if(random()<.13)patch.offhand=1-(patch.offhand??a.crush.offhand??1)
  if(random()<.15)patch.guard=0
  if(random()<.08)patch.stack=1
  return crush(params)
}
function panel(s,n,paired){
  const tasks=[]
  while(tasks.length<n){
    const enemy=league[pick(names)],mode=pick(modes),seat=random()<.5?0:1
    tasks.push([enemy,s,seat,mode,paired?1100:650])
    if(paired)tasks.push([enemy,s,1-seat,mode,1100])
    s++
  }
  return tasks
}
const archive=[],history=[],start=Date.now()
await withPool(async(play,usage)=>{
  async function evaluate(list,tests){
    const rows=await play(list.flatMap(a=>tests.map(t=>job(a,...t))))
    return list.map((player,i)=>{
      const games=rows.slice(i*tests.length,(i+1)*tests.length)
      const score=games.reduce((s,r,k)=>s+r.result*(1-.08*r.ticks/r.limit)+
        .19*(r.hp[0]/hp(player)-r.hp[1]/hp(tests[k][0]))-(r.timeout?.12:0),0)/games.length
      return {player,score,...summarize(games)}
    }).sort((a,b)=>b.score-a.score)
  }
  for(let g=0;g<generations;g++){
    if(existsSync('runs/s7/STOP'))throw Error('stop')
    const list=Array.from({length:pop},(_,i)=>elite[i]??child(g))
    const first=await evaluate(list,panel(seed+g*1000,screen,false))
    const qualified=first.slice(0,Math.ceil(pop/5)).map(r=>r.player)
    if(!qualified.includes(elite[0]))qualified.push(elite[0])
    const final=await evaluate(qualified,panel(seed+g*1000+500,depth,true))
    for(const row of final)row.rank=.73*row.score+.27*first.find(x=>x.player===row.player).score
    final.sort((a,b)=>b.rank-a.rank)
    elite=final.slice(0,Math.max(2,Math.ceil(pop/10))).map(r=>r.player)
    const {player,...summary}=final[0]
    history.push({g:g+1,...summary})
    const ms=Date.now()-start,done=g+1>=Math.min(generations,until)||ms>=1000*seconds
    if(done||g%5===0)archive.push(player)
    save('runs/s7/'+name+'.json',{argv:process.argv.slice(2),seed,focus,g:g+1,usage,ms,elite,archive,history})
    console.log(name,g+1,usage.jobs,usage.ticks,Math.round(ms/1000),summary.points.toFixed(3))
    if(done)break
  }
})
