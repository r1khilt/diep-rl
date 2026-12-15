import {decide} from './critic.js'
import {valid,reward} from './fit.js'
import {path,analyze} from './validate.js'
import {config} from './config.js'
import {existsSync} from 'node:fs'
import {file,read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'

// Score all four interventions observed at the same decision. Keep seats
// together even when the camera gate opened in only one seat.
export function paired(rows,method,seed=1500400000){
 const groups=new Map(),actions=[0,0,0,0]
 let total=0,n=0
 for(const r of rows){
   if(Math.floor(r.seed/6)%5!==0)continue
   const i=typeof method==='number'?method:decide(method.net,r.features,method.threshold)
   const diff=reward(r.outcomes[i])-reward(r.outcomes[0])
   actions[i]++;total+=diff;n++
   const key=r.condition+'/'+r.enemy
   if(!groups.has(key))groups.set(key,new Map())
   const group=groups.get(key)
   if(!group.has(r.seed))group.set(r.seed,[])
   group.get(r.seed).push(diff)
 }
 const strata=[...groups.values()].map(g=>[...g.values()])
 const random=rng(seed),draws=[]
 for(let j=0;j<4000;j++){
   let total=0,n=0
   for(const group of strata)for(let k=0;k<group.length;k++){
     const block=group[Math.floor(random()*group.length)]
     for(const v of block){total+=v;n++}
   }
   draws.push(total/n)
 }
 draws.sort((a,b)=>a-b)
 return {n,actions,mean:total/n,lo:draws[100],hi:draws[3899]}
}
if(import.meta.main){
 const [stage='pilot',...panels]=process.argv.slice(2)
 const load=k=>read((existsSync(file(path+k+'.json'))?path:'runs/s7/helixmove-')+k+'.json')
 const data=load(stage),fit=load('fit-'+stage)
 const rows=valid(data,config(stage))
 console.log('Eligible',rows.length,'from',data.usage.jobs,'games')
 for(const [id,q] of Object.entries({Helix:fit.policy,Shuffled:fit.placebo,Brake:1,Inward:2,Outward:3}))
   console.log(id,paired(rows,q))
 for(const panel of panels){
   const data=load(panel+'-'+stage)
   const result=analyze(data,fit)
   console.log(panel,data.usage)
   for(const [id,r] of Object.entries(result)){
     console.log(id,r.Helix.wdl,r.Helix.score,r.Solstice.score,r.Solstice.delta)
     if(id==='all')console.log(r)
   }
 }
}
