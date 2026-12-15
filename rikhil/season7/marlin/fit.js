import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import {pilot,train,modes} from './run.js'
import {game} from './game.js'
const random=rng(1740800000)
const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,random())))*Math.sin(2*Math.PI*random())
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
let mean=[1,0,0,0,.66,0,0,0,.66,.5,0,0,.27,0]
let std=[.5,.55,.32,.38,.35,.34,.4,.32,.42,.4,.45,.45,.25,.32]
const spec={pilot,limit:1500,bench:train}
const log=[]
const rounds=10,starts=42
for(let k=0;k<rounds;k++){
  const pool=[mean,...Array.from({length:9},()=>mean.map((x,i)=>x+std[i]*gaussian()))]
    .map(w=>({w,score:0,ticks:0,reward:0}))
  for(let i=0;i<starts;i++){
    const j=k*starts+i,enemy=Object.keys(train)[j%6],mode=modes[(Math.floor(j/6)+j%6*5)%12]
    for(const seat of [0,1])for(const arm of pool){
      const [result,ticks]=game(spec,{seed:1740800001+j,mode,seat,enemy},arm)
      arm.score+=(1+result)/2
      arm.ticks+=ticks
      arm.reward+=result*(1-.1*ticks/spec.limit)
    }
  }
  pool.sort((a,b)=>b.reward-a.reward)
  const elite=pool.slice(0,4)
  mean=mean.map((x,i)=>x*.2+.8*avg(elite.map(q=>q.w[i])))
  std=std.map((x,i)=>.45*x+.55*Math.sqrt(.008+avg(elite.map(q=>(q.w[i]-mean[i])**2))))
  log.push({mean,std,pool})
  console.log(k,pool.map(q=>q.score))
  save('runs/s7/marlin-fit.json',{starts,log})
}
