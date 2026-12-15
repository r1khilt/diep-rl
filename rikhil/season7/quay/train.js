// Evolve legal stat allocations and camera tactics. Training opponents are
// Helm and one off-build Spread Shot. Validation has separate seeds and pilots.
import {availableParallelism} from 'node:os'
import {read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {quay,defaults} from './index.js'
import {pool,schedule,Helm,verify} from './panel.js'
import {summarize} from '../league.js'

const ranges={
  lead:[.3,1.55,.16],extra:[-3,4,1],smooth:[.12,.96,.16],precision:[10,85,10],volley:[1,30,4],
  guard:[0,.8,.14],pressure:[.1,3,.4],follow:[-.3,2,.42],flank:[-160,270,46],depth:[-160,290,54],
  brake:[-4,18,3],look:[0,25,4],avoid:[0,3,.5],spin:[-3,3,.8],cross:[-2,4,.8],
  range:[250,790,100],hold:[0,6,1],wall:[0,7,1.1],horizon:[10,33,4],escape:[-1,5,1],trust:[0,4,.65],
  walk:[.5,16,3]
}
const baseRanges={
  gap:[300,1130,90,820],orbit:[-2,3,.7,1.35],swap:[22,163,23,63],drive:[.4,5,.9,3],
  avoid:[1,16,2.3,7],margin:[-3,40,8,12],center:[-1,3,.5,.4],vision:[0,4,.65,1.2]
}
const keys=Object.keys(ranges),baseKeys=Object.keys(baseRanges)
const strategies=['57777000','77775000','57775020','77773020','37774050','47771070','27773070',
  '07775070','67774020','27777030','17777040','47777010','77771040','37777020']
export const training={Helm,Bolt:read('models/bolt.json')}
export function stock(){
  return strategies.map((digits,i)=>quay(Array.from(digits,Number),i<2?{}:
    i===2?{depth:142,flank:135,brake:10}:{depth:111,flank:122,brake:8}))
}
export function mutate(draw,parents,temp){
  const pick=a=>a[Math.floor(draw()*a.length)],a=pick(parents),b=pick(parents)
  const q=structuredClone(a.quay),stats=[...(draw()<.2?b:a).build.stats]
  if(draw()<.39){
    const slots=[0,0,0,4,4,4,6,6,6,...(draw()<.18?[1,2,3,5]:[])]
    const from=pick(slots.filter(i=>stats[i]>0)),to=pick(slots.filter(i=>i!==from&&stats[i]<7))
    if(from!==undefined&&to!==undefined){
      const amount=Math.min(1+Math.floor(draw()**2*3),stats[from],7-stats[to])
      stats[from]-=amount;stats[to]+=amount
    }
  }
  const n=1+Math.floor(draw()**1.5*7)
  for(let j=0;j<n;j++){
    const body=draw()<.27
    const table=body?baseRanges:ranges,k=body?pick(baseKeys):pick(keys.slice(0,q.walk?keys.length:13))
    const params=body?(q.base??={}):q,source=body?b.quay.base:b.quay
    const [lo,hi,sigma,v]=table[k]
    const prior=(draw()<.3?source?.[k]:undefined)??params[k]??v??defaults[k]
    const z=Math.sqrt(-2*Math.log(1-draw()))*Math.sin(2*Math.PI*draw())
    const value=Math.max(lo,Math.min(hi,prior+z*sigma*temp))
    params[k]=['horizon','swap'].includes(k)?Math.round(value):value
  }
  if(draw()<.1)q.walk=q.walk?0:3+draw()*8
  if(draw()<.1)q.observe=q.observe===false
  if(draw()<.08)q.window=q.window?0:1
  return quay(stats,q)
}

export function grade(rows){
  const stats=summarize(rows)
  const subset=name=>{
    const games=rows.filter(r=>r.enemy===name)
    return games.length?summarize(games).points:stats.points
  }
  const margin=rows.reduce((sum,g)=>sum+(g.hp[0]-g.hp[1])/210,0)/rows.length
  const speed=rows.reduce((sum,g)=>sum+g.result*(1-g.ticks/1500),0)/rows.length
  const helm=subset('Helm'),bolt=subset('Bolt')
  const fitness=.62*stats.points+.27*helm+.11*Math.min(helm,bolt)+.075*margin+.01*speed
  return {...stats,helm,bolt,margin,fitness}
}

export async function search(args,{deadline=Infinity,checkpoint=()=>{},log=console.error,experiment}={}){
  const [seed=925150000,gen=3,width=12,screen=6,depth=10]=args.map(Number)
  if(![seed,gen,width,screen,depth].every(Number.isInteger)||gen<1||width<6||screen<3||depth<3||
     seed<925100000||seed+gen*(screen+depth)>926000000)throw Error('Expected a Quay training seed and positive sizes')
  verify()
  const draw=rng(seed),modes=['standard','arena','open','physics','standard','arena'],history=[]
  const create=experiment?.stock??stock,change=experiment?.mutate??mutate,rate=experiment?.grade??grade
  const opponents=experiment?.training??training,order=experiment?.order??['Bolt','Helm','Helm','Helm']
  let cursor=seed,elite=create()
  function panel(n,limit){
    const jobs=[],shift=Math.floor(draw()*modes.length),offset=Math.floor(draw()*4)
    for(let j=0;j<n;j++){
      const enemy=order[(j+offset)%order.length]
      jobs.push(...schedule({[enemy]:opponents[enemy]},[modes[(shift+j)%modes.length]],cursor++,1,limit))
    }
    return jobs
  }
  const workers=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||2),Number(process.env.S4_WORKERS||Infinity))
  return pool(async(play,usage)=>{
    const state=stage=>({stage,...(experiment?{scheme:experiment.name}:{}),usage:{...usage},seed,gen,width,screen,depth,cursor,history,
      completed:history.length,best:elite[0],elite,cutoff:stage==='cutoff'})
    const report=(stage,i)=>{
      log('Quay',stage,i,'jobs',usage.jobs,'ticks',usage.ticks,'ms',Math.round(usage.ms),'best',elite[0].build.stats.join(''))
      checkpoint(state(stage))
    }
    for(let i=0;i<gen;i++){
      const players=elite.slice(0,width)
      while(players.length<width)players.push(change(draw,elite,1-.55*i/gen))
      const first=await play(players,panel(screen,720))
      if(!first)break
      const ranks=players.map((_,j)=>({j,...rate(first[j])})).sort((a,b)=>b.fitness-a.fitness)
      report('screen',i+1)
      const ids=[...new Set([0,...ranks.slice(0,Math.ceil(width/5)).map(r=>r.j),ranks.reduce((a,b)=>a.helm>b.helm?a:b).j])]
      const second=await play(ids.map(j=>players[j]),panel(depth,1500))
      if(!second)break
      const final=ids.map((j,k)=>{
        const trial=rate(second[k])
        return {j,...trial,total:.76*trial.fitness+.24*ranks.find(r=>r.j===j).fitness}
      }).sort((a,b)=>b.total-a.total)
      elite=final.slice(0,Math.max(2,Math.ceil(width/10))).map(r=>players[r.j])
      history.push({i,cursor,ranks,final,elite})
      report('selected',i+1)
    }
    const stage=history.length===gen?'finished':'cutoff'
    report(stage,history.length)
    return state(stage)
  },{workers,deadline})
}
if(import.meta.main)console.log(JSON.stringify(await search(process.argv.slice(2))))
