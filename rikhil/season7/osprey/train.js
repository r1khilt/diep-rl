import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {run,survey} from './run.js'
import {warm} from './warm.js'
import {make} from './first.js'
import {wind} from './wind.js'
import {ordinary} from './index.js'
export const bounds={
 wind:{range:[510,1000],vertical:[440,800],drive:[.2,8],orbit:[-5,5],turn:[8,100],hold:[0,2],
   wall:[0,6],screen:[-1,8],cross:[-2,3],margin:[1,44],avoid:[.3,18],trail:[0,60],shield:[0,.95],stay:[-1,4],stick:[-.4,2]},
 quay:{depth:[-60,350],flank:[35,350],pulse:[0,300],split:[0,140],brake:[1,17],avoid:[0,6],lead:[.32,1.3],extra:[-4,6],look:[1,19],pressure:[.2,3],precision:[12,63]},
 launch:{arc:[-1.7,1.7],span:[1,12]}}
const defaults={wind,quay:{...ordinary,lead:.87,extra:0,look:8,pressure:1,precision:31},launch:{arc:0,span:1}}
const integer=new Set(['span','turn','trail'])
export function mutate(w,r,scale=.13){
 const p=structuredClone(w.osprey)
 for(const [group,params] of Object.entries(bounds)){
   if(group==='launch'&&!p.launch&&r()<.4)continue
   if(group==='wind'&&!p.wind&&r()<.65)continue
   if(group==='launch'&&r()<.12){delete p.launch;continue}
   const item=p[group]??={}
   for(const [key,[lo,hi]] of Object.entries(params)){
     if(r()>.31&&group!=='launch')continue
     const std=Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())
     const value=(item[key]??defaults[group][key])+std*scale*(hi-lo)
     item[key]=+Math.min(hi,Math.max(lo,value)).toFixed(integer.has(key)?0:3)
   }
 }
 const stats=r()<.13?['57777000','67776000','77775000','47777010','57776010','37777020'][Math.floor(r()*6)]:w.build.stats.join('')
 return make(p,stats)
}
export function rank(data,players){
 const score=Object.entries(data.rows).map(([id,list])=>{
   const w=players[id],hp=138+20*w.build.stats[6]
   const points=list.reduce((v,q)=>v+(1+q[0])/2,0)/list.length
   const damage=list.reduce((v,q)=>v+q[2]/hp-q[3]/178,0)/list.length
   const per=data.conditions.map((_,i)=>list.slice(i*2*data.n,(i+1)*2*data.n).reduce((s,q)=>s+(1+q[0])/2,0)/(2*data.n))
   const fitness=.9*points+.1*Math.min(...per)+.14*damage
   return {id,points,fitness,per}
 })
 return score.sort((a,b)=>b.fitness-a.fitness)
}
export function population(g,r,elite,size){
 const players={}
 for(let j=0;j<size;j++){
   const parent=elite[Math.floor(r()*elite.length)]
   if(j<elite.length)players['P'+j]=elite[j]
   else players['P'+j]=mutate(parent,r,g%3===1?.22:.105)
 }
 return players
}
export const initial=()=>[make(),warm.Wind,warm.Beat,warm.Trail,warm.Eject,make({launch:{span:1,arc:.85}})]
export async function train(generations=9,size=18,n=2,seed=1640300000,name='evolve'){
 const r=rng(seed),rounds=[]
 let elite=initial()
 for(let g=0;g<generations;g++){
   const players=population(g,r,elite,size)
   const data=await run(name+'-'+g,players,seed+1000*g,n,850,undefined,undefined,true)
   const ranking=rank(data,players)
   console.log(g,data.usage,ranking[0],players[ranking[0].id])
   elite=ranking.slice(0,5).map(q=>players[q.id])
   rounds.push({players,data,ranking})
   save('runs/s7/osprey-'+name+'.json',{seed,generations,size,n,rounds})
 }
}
if(import.meta.main)await train()
