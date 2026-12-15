// Successive halving on selection seeds only. Opponents and initial states
// within each stage are identical across policies. Paired seats stay together.
import {withPool} from '../season4/pool.js'
import {read,save} from '../season6/common.js'
import {types} from './builds.js'
import {opponents,job,summarize,hp} from './league.js'
import {existsSync} from 'node:fs'
const [run,filename]=process.argv.slice(2)
const spec=read(filename),path='runs/s7/'+run+'.json'
const {seed,stages,roster,bench}=spec
const player=v=>typeof v==='string'?opponents[v]:v
const entries=Object.entries(bench)
const reports=[]
let ids=Object.keys(roster)
await withPool(async(play,usage)=>{
 for(const [stage,s] of stages.entries()){
  const modes=s.modes||['standard']
  const schedule=[]
  for(let k=0;k<s.repeat;k++)for(let j=0;j<entries.length;j++){
    const [other,q]=entries[j],mode=modes[(j+k)%modes.length]
    const start=seed+stage*100000+(k*entries.length+j)
    for(let seat=0;seat<=1;seat++)schedule.push([other,player(q),start,seat,mode])
  }
  const n=schedule.length,rows=[]
  const chunk=Math.max(1,Math.ceil(400/n))
  for(let i=0;i<ids.length;i+=chunk){
    if(existsSync('runs/s7/STOP'))throw Error('stop')
    const group=ids.slice(i,i+chunk)
    const games=await play(group.flatMap(id=>schedule.map(([,q,start,seat,m])=>job(roster[id],q,start,seat,m,s.limit))))
    group.forEach((id,j)=>{
      const g=games.slice(n*j,n*(j+1)),p=roster[id]
      const h=g.reduce((total,x,k)=>total+x.hp[0]/hp(p)-x.hp[1]/hp(schedule[k][1]),0)/n
      const stats=summarize(g)
      const rank=stats.points+.02*h
      const by=entries.map(([enemy])=>summarize(g.filter((_,k)=>schedule[k][0]===enemy)))
      rows.push({id,tank:p.build.tank,...stats,rank,by:by.map(({w,l,d})=>[w,l,d])})
    })
    if(i%Math.max(chunk,10*chunk)===0)save(path,{seed,usage,reports,stage,done:rows.length,total:ids.length})
  }
  rows.sort((a,b)=>b.rank-a.rank)
  reports.push({stage,n,rows})
  const per=new Map()
  ids=rows.filter(x=>{
    const count=(per.get(x.tank)||0)+1
    per.set(x.tank,count)
    return count<=s.each
  }).map(x=>x.id)
  save(path,{seed,usage,reports,stage,done:rows.length,total:rows.length,ids})
  console.log(stage,usage.jobs,usage.ticks,Math.round(usage.ms/1000),ids.length,rows.slice(0,5).map(r=>[r.id,types[r.tank].name,r.points.toFixed(3)].join(':')).join(' '))
 }
},Number(process.env.S4_MAX_WORKERS||5))
