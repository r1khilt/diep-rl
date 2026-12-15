import {read,save} from '../../season6/common.js'
import {rival} from '../bastion/roster.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {game} from './game.js'
export const pilot=read('models/windrose.json'),Factory=read('season7/wild/first-wave.json').roster[52]
const wild=i=>mutate(Factory,familyOf(52),rng(1749000000+i),.92)
const {Quay,Formation,Scaled,Pincer,Shield,Citadel}=rival
export const modes=['center','open','physics','sampled','half','burst','uneven','jitter','clean','near','far','loss']
const stage=process.argv[2]
export const train={Factory,Quay,Formation,Scaled,A:wild(0),B:wild(1)}
export const test={Pincer,Shield,Citadel,C:wild(2),D:wild(3),E:wild(4)}
const params={gap:90,width:45,close:115,lock:20,trust:.25,slide:1.55}
const screen=[null,params,{...params,gap:0,slide:.68},{...params,gap:220,slide:2.5},{...params,width:20,close:72,lock:9}]
const aim=[null,...[0,.4,1,2,5].map(focus=>({aim:true,lead:.68,focus}))]
const press=[null,...[[0,0],[1,.5],[2,0],[2,1.5],[.25,1],[-1,.5]].map(([strength,evade])=>({strength,evade,range:190,cap:1.2,blend:.27}))]
const rush=[null,...[[0,0,.27],[-1,.5,.27],[-2,0,0],[-1,-.8,.2],[-1,1.6,.1],[-.5,.5,.7]].map(([strength,evade,blend])=>({strength,evade,range:190,cap:1.2,blend}))]
const wake=[null,...[[.7,0],[2,0],[5,0],[1.2,2],[3,3],[1,-1]].map(([risk,unit])=>({risk,unit,stale:25,horizon:24,cut:.09,speed:.88,chase:1,trust:.22}))]
const scout=[null,...[[0,6],[1,6],[-1,6],[2,6],[0,90]].map(([move,age])=>({move,age,lead:.75}))]
const mix=[null,rush[2],scout[5],{...rush[2],...scout[5]},{...rush[2],...scout[5],age:35}]
const fence=[null,...[[300,220],[500,400],[250,450],[200,130],[550,210]].map(([depth,reach])=>({...scout[5],depth,reach}))]

const fan=[null,...[[.4,.4],[1,.4],[2,.4],[1,.1],[.4,.1],[.8,.72]].map(([focus,margin])=>({focus,margin,bias:.08,lead:.72,sharp:1.25,noClean:true}))]
const studies={
  fan:[1745000000,5,train,fan],
  screen:[1740000000,1,train,screen],
  aim:[1740100000,2,train,aim],
  press:[1740200000,1,train,press],
  rush:[1740300000,3,train,rush],
  wake:[1740400000,2,train,wake],
  scout:[1740500000,4,train,scout],
  mix:[1740600000,5,train,mix],
  fence:[1740700000,3,train,fence]
}
function panel(key){
  if(Object.hasOwn(studies,key))return studies[key]
  if(key==='select'){
    const {log}=read('runs/s7/marlin-fit.json')
    if(log.length!==10)throw Error('Run fit.js first')
    const w=log.at(-1).mean,early=log[4].mean
    return [1740900000,7,train,[null,mix[3],{w},{w:early},{w,gated:true,...scout[5]},{w,...scout[5]}]]
  }
  const pair=[null,read('season7/marlin/local.json')]
  if(key==='fresh')return [1741000000,12,train,pair]
  if(key==='novel')return [1742000000,12,test,pair]
  if(key==='kite')return [1743000000,36,{Kitehawk:read('season7/kitehawk/local.json')},pair]
  throw Error('Unknown panel')
}
export function design(key){
  const [start,n,bench,arms]=panel(key)
  const conditions=key==='fan'?['sampled','half','burst','uneven','jitter','near','far','loss']:key==='scout'?['sampled','clean','burst','far','open']:modes
  const tasks=[]
  for(let i=0;i<n*conditions.length;i++){
    for(const [j,enemy] of Object.keys(bench).entries()){
      const mode=conditions[(i+j*5)%conditions.length],seed=start+i*6+j
      for(const seat of [0,1])tasks.push({mode,seed,seat,enemy})
    }
  }
  return {spec:{pilot,limit:1500,bench},arms,tasks}
}
if(import.meta.main){
  const {spec,arms,tasks}=design(stage)
  const rows=[],sum=arms.map(()=>0)
  for(const task of tasks){
    const games=arms.map((p,k)=>{
      const g=game(spec,task,p)
      sum[k]+=(1+g[0])/2
      return g
    })
    rows.push([task,games])
    if(rows.length%144===0||rows.length===tasks.length)console.log(stage,rows.length,sum)
  }
  save('runs/s7/marlin-'+stage+'.json',{arms,rows})
}
