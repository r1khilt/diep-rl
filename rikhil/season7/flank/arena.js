import {read} from '../../season6/common.js'
import {pairs,summarize,hp} from '../league.js'
import {interval} from '../stats.js'
import {build} from '../builds.js'
export const Tidal=read('models/tidal.json'),Tempest=read('models/tempest.json')
export const Squall=read('models/squall.json')
export function player(tank=39,move=5,p={},body=3){
  return {build:build(tank,[move,7,7,7,7,Math.min(5-move,body),Math.max(0,5-move-body),0]),flank:p}
}
export function jobs(pilot,seed,n,limit,modes=['standard'],roster={Tidal}){
  if(!Number.isInteger(seed)||seed<1030000000||!Number.isInteger(n)||n<1||
    seed+n*modes.length>1040000000)throw Error('Invalid Flank schedule')
  const out=[]
  for(const condition of modes){
    for(const [enemy,rival] of Object.entries(roster)){
      for(const j of pairs(pilot,rival,seed,n,condition,limit))out.push({...j,enemy})
    }
    seed+=n
  }
  return out
}
export async function evaluate(play,players,...args){
  const jobsByPlayer=Object.values(players).map(p=>jobs(p,...args))
  const all=await play(jobsByPlayer.flat()),n=jobsByPlayer[0].length
  return Object.entries(players).map(([id,player],i)=>{
    const rows=all.slice(i*n,(i+1)*n).map((r,j)=>({...r,enemy:jobsByPlayer[i][j].enemy}))
    const stats=summarize(rows)
    const margin=rows.reduce((s,r,j)=>s+r.hp[0]/hp(player)-r.hp[1]/hp(jobsByPlayer[i][j].policies[1]),0)/n
    const efficiency=rows.reduce((s,r)=>s+r.result*(1-r.ticks/r.limit),0)/n
    const fitness=stats.points+.33*margin+.05*efficiency
    return {id,player,stats,fitness,margin,rows}
  }).sort((a,b)=>b.fitness-a.fitness)
}
export function describe(rows,base){
  const groups={}
  const subset=(name,p)=>{
    const a=rows.filter(p),b=base?.filter(p)
    if(a.length)groups[name]={...summarize(a),interval:interval(a),...(b?{delta:interval(a,b)}:{})}
  }
  subset('total',()=>true)
  for(const key of ['enemy','condition'])for(const x of new Set(rows.map(r=>r[key])))subset(x,r=>r[key]===x)
  return groups
}
