import {race} from './train.js'
import {experts,train} from './game.js'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
export function generate(n){
 const random=rng(1630200000),pick=a=>a[Math.floor(random()*a.length)]
 for(let i=0;i<n;i++){
   const cross={delay:pick([3,4,5,6]),gap:pick([255,345,455,530,600]),slide:pick([.15,.4,.8,1.2]),
     margin:pick([8,16,24,32]),turn:pick([19,32,48,64,96]),track:pick([0,.1,.2]),hold:pick([.15,.5,1,2]),avoid:pick([2,5,12,20])}
   experts['C'+i]={cross}
 }
}
export function ranking(records){
 return Object.entries(records).map(([name,gs])=>{
  const q=summarize(gs)
  const reward=gs.reduce((s,g)=>s+g.result+.12*(g.hp[0]-g.hp[1])/178,0)/gs.length
  return {name,reward,...q}
 }).sort((a,b)=>b.reward-a.reward)
}
if(import.meta.main){
 generate(10)
 const initial=['Keep','Orbit',...Object.keys(experts).filter(k=>k.startsWith('C'))]
 const report={},rules={},selected={}
 for(const [i,domain] of ['gaps','regular'].entries()){
   const modes=i?['center','physics','open']:['short','half','burst']
   const seed=1631000000+i*1000000
   const raw=race(seed,1,train,modes,initial)
   const prelim=ranking(raw)
   const top=prelim.filter(x=>x.name!=='Keep').slice(0,3).map(x=>x.name)
   const check=race(seed+10000,4,train,modes,['Keep',...top])
   const final=ranking(check)
   const best=final[0]
   const baseline=final.find(x=>x.name==='Keep')
   const id=best.points>baseline.points+.02?best.name:'Keep'
   if(id!=='Keep')selected[id]=experts[id]
   rules[domain]=id
   report[domain]={prelim,final,id}
   save('season7/prismarc/training.json',report)
 }
 save('season7/prismarc/local.json',{experts:selected,rules})
}
