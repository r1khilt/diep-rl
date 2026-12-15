import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import {train,schedule,model} from './run.js'
import {game} from './game.js'
const ranges={
  lead:[1,.23,.45,1.65],follow:[.65,.26,0,1.32],extra:[0,1.65,-1.9,5],
  preview:[3,9,-12,30],speed:[6,1.25,3,8.5],stale:[12,10,0,48],
  half:[3,.85,2,5],uncertain:[5,1,2,8],pair:[1,.9,0,4],scatter:[2,1.25,0,4]
}
const names=Object.keys(ranges)
const integer=['stale','half','uncertain','pair','scatter']
export function policy(v){
  const aim={start:1,window:0}
  for(const [i,k] of names.entries()){
    const [,,lo,hi]=ranges[k]
    const q=Math.max(lo,Math.min(hi,v[i]))
    aim[k]=integer.includes(k)?Math.round(q):+q.toFixed(3)
  }
  return model(undefined,{aim})
}
if(import.meta.main){
  const random=rng(1911300000)
  const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(random(),1e-9)))*Math.sin(2*Math.PI*random())
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
  let mean=names.map(k=>ranges[k][0]),std=names.map(k=>ranges[k][1])
  const log=[]
  for(let k=0;k<10;k++){
    const pool=[mean,...Array.from({length:9},()=>mean.map((x,i)=>x+std[i]*gaussian()))]
      .map(v=>({v,score:0,ticks:0,reward:0,player:policy(v)}))
    const tasks=schedule(1911310000+k*1000,1,train)
    for(const task of tasks)for(const arm of pool){
      const [result,ticks]=game(arm.player,train[task.enemy],task)
      arm.score+=(1+result)/2
      arm.ticks+=ticks
      arm.reward+=result*(1-.08*ticks/1500)
    }
    pool.sort((a,b)=>b.reward-a.reward)
    const elite=pool.slice(0,4)
    mean=mean.map((x,i)=>x*.25+.75*avg(elite.map(q=>q.v[i])))
    std=std.map((x,i)=>.4*x+.6*Math.sqrt((.17*ranges[names[i]][1])**2+avg(elite.map(q=>(q.v[i]-mean[i])**2))))
    log.push({mean,std,pool:pool.map(({player,...q})=>q)})
    console.log(k,pool.map(q=>q.score),policy(mean).school.aim)
    save('runs/s7/school-fit.json',{log})
  }
}
