// Coevolve legal Factory builds, cursor control and movement, with an
// optional second-stage specialist pass against drones or rushing shooters.
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {job,hp,summarize} from '../league.js'
import {base,citadel,escort} from './index.js'
import {loadLeague} from './league.js'

const [name='citadel',seedText='270000000',focus='mixed',...args]=process.argv.slice(2)
const [generations=60,pop=24,n=12,depth=24,seconds=1200]=args.slice(0,5).map(Number)
const seed=+seedText,until=Number(process.env.CITADEL_GENERATIONS??generations)
if(!/^citadel[\w-]*$/.test(name)||![generations,pop,n,depth,seconds,seed,until].every(k=>Number.isInteger(k)&&k>0)||
    seed<210000000||seed+generations*1000>=300000000||pop<4||n>500||depth>500)
  throw Error('Expected citadelNAME seed focus generations population screen finalists seconds [start.json] [league.json]')
const initial=args[5]&&args[5]!=='-'?read(args[5]):null
const added=args[6]?read(args[6]):{}
const league={...loadLeague(),...added.players}
const shooters=['Sieve','Lake','Bolt','Breach','Bolt','Breach','Prism','Tempo']
const swarm=['Talon','Flock','Snow','Pioneer','Overlord']
const rush=['Ram','Spike','Booster','Fighter']
const mixed=[...shooters,...swarm,...rush.slice(0,2),'Orbit','Factory']
const names=added.focus??{shooters,swarm,mixed,rush,escort:swarm}[focus]
if(!names?.length||names.some(k=>!league[k]))throw Error('Invalid roster')
const modes=added.modes??['standard','standard','lag','arena','physics','open']
const rand=rng(seed),pick=a=>a[Math.floor(a.length*rand())]
const normal=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.sin(Math.PI*2*rand())
const ranges={
  gap:[225,1100,175],drive:[.2,6,1.3],orbit:[-4,4,1.2],swap:[8,245,60],avoid:[0,17,3],
  horizon:[8,36,7],margin:[-16,67,17],sticky:[0,2,.5],center:[-2.5,4,1.3],vision:[0,6,1.3],
  shadow:[-2,4,1.25],smooth:[.05,1,.24],lead:[-.2,2,.45],extra:[-7,12,3],
  guard:[0,800,190],pressure:[0,3,.72],ram:[0,4,1.2],trim:[-1,1.5,.55],volley:[0,20,5]
}
let elite=initial?.elite??(initial?[initial]:['07777230','17777220','57777000','37777110','17777220','07777230','16776240','57777000',
   '27777210','47777010','46777020'].map((s,i)=>citadel(Array.from(s,Number),
     i<3?{pressure:.05,volley:10,guard:0}:{})))
if(focus==='escort'){
  ranges.gap=[70,810,90]
  ranges.screen=[0,5,.8]
  ranges.radius=[35,315,47]
  ranges.pulse=[0,5,1.3]
  ranges.phase=[0,7,1]
  ranges.minimum=[1,6,1.6]
  for(const policy of elite)policy.citadel.swarm={...escort,...policy.citadel.swarm}
}
const keys=Object.keys(ranges)
function mutate(g){
  const a=pick(elite),b=pick(elite),stats=[...a.build.stats]
  if(!initial&&rand()<.51){
    const pool=[0,0,0,1,4,5,6,6,5,...(rand()<.21?[2,3,7]:[])]
    const i=pick(pool.filter(k=>stats[k]))
    const j=pick(pool.filter(k=>k!==i&&stats[k]<7))
    if(i!==undefined&&j!==undefined){
      const move=Math.min(stats[i],7-stats[j],1+Math.floor(4*rand()**2))
      stats[i]-=move;stats[j]+=move
    }
  }
  const special=focus==='escort'||focus==='swarm'||focus==='mixed'&&rand()<.25
  const patch={...a.citadel}
  const params=special?patch.swarm={...patch.swarm}:patch
  const other=special?b.citadel.swarm??{}:b.citadel
  const scale=(.25+rand()*1.15)*(1-.53*g/generations)
  for(let j=0,n=2+Math.floor(10*rand()**1.4);j<n;j++){
    const k=pick(keys),[lo,hi,sigma]=ranges[k]
    const x=(rand()<.3?other[k]:undefined)??params[k]??patch[k]??base[k]
    params[k]=Math.max(lo,Math.min(hi,x+scale*normal()*sigma))
    if(['pulse','phase','minimum'].includes(k))params[k]=Math.round(params[k])
  }
  if(rand()<.12)params.pressure=0
  if(special&&rand()<.18)params.guard=0
  if(rand()<.1)params.weave=!params.weave
  return citadel(stats,patch)
}
const panel=(s,k,paired)=>{
  const tasks=[]
  while(tasks.length<k){
    const enemy=league[pick(names)],mode=pick(modes),seat=rand()<.5?1:0
    tasks.push([enemy,s,seat,mode,paired?1050:620])
    if(paired&&tasks.length<k)tasks.push([enemy,s,1-seat,mode,1050])
    s++
  }
  return tasks
}
const archive=[],history=[],start=Date.now()
await withPool(async(play,usage)=>{
  async function rank(list,tests){
    const rows=await play(list.flatMap(w=>tests.map(t=>job(w,...t))))
    return list.map((player,i)=>{
      const games=rows.slice(i*tests.length,(i+1)*tests.length)
      const fitness=games.reduce((s,g,k)=>s+g.result*(1-.08*g.ticks/g.limit)+
        .22*(g.hp[0]/hp(player)-g.hp[1]/hp(tests[k][0]))-(g.timeout?.06:0),0)/tests.length
      return {player,fitness,...summarize(games)}
    }).sort((a,b)=>b.fitness-a.fitness)
  }
  for(let g=0;g<generations;g++){
    if(existsSync('runs/s7/STOP'))throw Error('stop')
    const batch=Array.from({length:pop},(_,i)=>elite[i]??mutate(g))
    const first=await rank(batch,panel(seed+1000*g,n,false))
    const finalists=first.slice(0,Math.ceil(pop/5)).map(r=>r.player)
    if(!finalists.includes(elite[0]))finalists.push(elite[0])
    const final=await rank(finalists,panel(seed+1000*g+500,depth,true))
    for(const row of final)row.score=.7*row.fitness+.3*first.find(r=>r.player===row.player).fitness
    final.sort((a,b)=>b.score-a.score)
    elite=final.slice(0,Math.max(2,Math.ceil(pop/10))).map(r=>r.player)
    const {player,...stats}=final[0]
    history.push({...stats,g:g+1,build:player.build})
    const ms=Date.now()-start,done=ms>=seconds*1000||g+1>=Math.min(generations,until)
    if(done||g%5===0)archive.push(player)
    save('runs/s7/'+name+'.json',{argv:process.argv.slice(2),seed,focus,g:g+1,usage,ms,elite,archive,history})
    console.log(name,g+1,usage.jobs,usage.ticks,Math.round(ms/1000),stats.points.toFixed(3),player.build.stats.join(''))
    if(done)break
  }
})
