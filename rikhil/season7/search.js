// Population training with common random numbers. Within each generation
// every proposal faces the same starts, opponents and perturbations.
import {withPool} from '../season4/pool.js'
import {save,read,count} from '../season6/common.js'
import {rng} from '../sim/engine.js'
import {build,types,preset} from './builds.js'
import {defaults,prior} from './pilot.js'
import {make,opponents,job,hp,fast,agile} from './league.js'
import {existsSync} from 'node:fs'

const settings={
 gap:[-100,700,125], drive:[.3,5,.85], orbit:[-3,3,.9], switch:[9,200,42],
 chase:[-1.4,3.6,.8], center:[-.8,4,1], wall:[0,6,1.3],
 avoid:[0,9,1.5], horizon:[7,29,5], margin:[-18,58,15], early:[-425,330,145],
 retreat:[0,.9,.23], escape:[0,560,115], smooth:[.13,1,.22],
 lead:[-.2,2.1,.39], extra:[-6,9,3], arc:[-.23,.23,.068],
 stack:[.2,1.35,.2], cycle:[-1,1,.85], weave:[-.26,.26,.08], period:[2,57,13]
}
const ids=[49,25,42,14,52,12,39,24,10,2,55,28,29,23,22,43,51,50]
const base=['Tempo','Spread','Hybrid','Annihilator','Factory','Penta','Fusion','Gunner','Overlord','Ranger','Spike','Ram','Triplet','Fighter','Rocketeer']
const modes=['standard','standard','arena','standard','lag','physics','wide','open']
const [name='start',list='49,25,42,14,52,12',gen='30',pop='14',duels='12',begin='22000000',file='-']=process.argv.slice(2)
const input=file==='-'?{}:read(file)
const teachers=input.teachers||[],tags=input.focus||base
const seed=+begin,random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
const bounds=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const tanks=list==='all'?ids:list.split(',').map(Number),population=+pop,generations=+gen,n=+duels
const archive=[],history=[]
function mutant(a,b,factor) {
  const tank=a.build.tank,stats=[...a.build.stats]
  const options=types[tank].stats
  if(random()<.6)for(let i=0,k=1+Math.floor(4*random()**2);i<k;i++){
    const from=pick(stats.flatMap((s,j)=>s>0?[j]:[]))
    const to=pick(stats.flatMap((s,j)=>s<options[j].max&&from!==j?[j]:[]))
    if(to!==undefined){stats[from]--;stats[to]++}
  }
  const pilot={...defaults,...prior(tank),...a.pilot}
  for(const [k,[lo,hi,sd]] of Object.entries(settings)){
    let mean=pilot[k]
    if(b?.pilot&&random()<.35)mean=b.pilot[k]??mean
    if(random()<.48)mean+=normal()*sd*factor
    pilot[k]=bounds(mean,lo,hi)
  }
  return {...a,build:build(tank,stats),pilot}
}
const init=tank=>{
  const a=[...(input.initial||[]).filter(w=>w.build.tank===tank),make(tank)]
  if(types[tank].stats[1].max===7)for(const stats of [fast,agile,[7,7,7,7,0,3,2,0],[7,4,7,7,6,0,2,0],[1,7,7,7,7,2,2,0],[7,7,7,5,7,0,0,0],[0,7,7,7,7,0,5,0]])a.push(make(tank,stats))
  return a
}
let groups=tanks.map(init)
const path='runs/s7/'+name+'.json'
const fitness=(r,a,b)=>r.result*(1.1-.12*r.ticks/r.limit)+.22*(r.hp[0]/hp(a)-r.hp[1]/hp(b))+.035*Math.tanh((r.hurt[1]-r.hurt[0])/100)
await withPool(async(play,usage)=>{
 const start=Date.now()
 for(let g=0;g<generations;g++){
  if(existsSync('runs/s7/STOP'))throw Error('stop')
  const opponentsForRound=Array.from({length:n},(_,k)=>{
    const i=k%6
    let rival
    if(teachers.length&&(i<2||input.target&&i===2))rival=pick(teachers)
    else if(i===3)rival=pick(groups)[0]
    else if(i===4&&archive.length)rival=pick(pick(archive))
    else rival=opponents[pick(tags)]
    const condition=pick(input.modes??modes)
    return [rival,seed+100*g+k,k%2,condition,g<generations*.5?500:875]
  })
  const variants=groups.map(group=>Array.from({length:population},(_,j)=>{
    if(j<group.length)return group[j]
    const sigma=(.35+.7*random())*(1-.63*g/generations)
    return mutant(pick(group),pick(group),sigma)
  }))
  const jobs=variants.flat(1).flatMap(a=>opponentsForRound.map(args=>job(a,...args)))
  const rows=await play(jobs)
  const summary=[]
  groups=variants.map((candidates,i)=>{
    const order=candidates.map((w,j)=>{
      const k=(i*population+j)*n,r=rows.slice(k,k+n)
      const score=r.reduce((s,row,l)=>s+fitness(row,w,opponentsForRound[l][0]),0)/n
      return {w,score,record:count(r)}
    }).sort((a,b)=>b.score-a.score)
    const best=order[0]
    summary.push([tanks[i],best.score,best.record.w,best.record.l,best.record.d])
    return order.slice(0,Math.max(3,Math.ceil(population*.22))).map(x=>x.w)
  })
  history.push(summary)
  if((g+1)%5===0||g===generations-1)archive.push(groups.map(group=>group[0]))
  if(g%4===0||g===generations-1){
    save(path,{tanks,seed,g:g+1,usage,archive,groups,history,ms:Date.now()-start})
    console.log(g+1,usage.jobs,usage.ticks,Math.round(usage.ms/1000),summary.map(([t,s])=>t+'='+s.toFixed(2)).join(' '))
  }
 }
},Number(process.env.S4_MAX_WORKERS||5))
