import {withPool} from '../season4/pool.js'
import {read,save,count} from './common.js'
import {rng} from '../sim/engine.js'
const trap=read('models/trap.json'),tempo=read('models/tempo.json'),pivot=read('models/pivot.json')
const long=read('runs/horizon/long.json'),short=read('runs/horizon/short.json')
const file='dashboard/s6-horizon.json'
const data=read(file),before=data.usage
const random=rng(14100000)
const policy=(bias,net=long)=>({...trap,horizon:{...net,bias}})
const job=(p,q,seed,seat)=>({kind:'endgame',policies:[p,q],seed,seat,limit:1500})
const snapshots=[],league=[],selection=[],results={}
const zero=Array(7).fill(0)
let mean=zero
await withPool(async(play,usage)=>{
 function log(stage,extra={}){
   save(file,{...data,stage,updated:Date.now(),league,selection,results,...extra,
     usage:{workers:usage.workers,...Object.fromEntries(['jobs','ticks','ms'].map(k=>[k,before[k]+usage[k]]))}})
 }
 for(let gen=1;gen<=20;gen++){
  const pop=Array.from({length:12},(_,i)=>i?mean.map(x=>x+(.14-.004*gen)*Math.cos(6.283*random())*Math.sqrt(-2*Math.log(1-random()))):mean)
  const games=await play(pop.flatMap(b=>{
    const p=policy(b)
    return Array.from({length:6},(_,i)=>job(p,i<4?tempo:i===4?p:policy(mean),14100000+gen*10+(i>>1)+(i===5?1:0),i%2))
  }))
  const score=pop.map((_,i)=>games.slice(i*6,i*6+6).reduce((s,g,j)=>{
    if(j===4)return s+.6*Math.abs(g.result)
    return s+(j===5?.35:1)*(g.result*(2.6-.5*g.ticks/1500)+
      .7*(g.hp[0]-g.hp[1])/138+.35*Math.tanh((g.hurt[1]-g.hurt[0])/100)+.2*Math.min(1,g.hurt[1]/138))
  },0))
  const top=pop.map((_,i)=>i).sort((a,b)=>score[b]-score[a]).slice(0,4)
  mean=mean.map((_,k)=>top.reduce((s,i)=>s+pop[i][k],0)/4)
  if(gen%4===0)snapshots.push({name:'G'+gen,bias:mean})
  league.push({gen,vs:count(games.filter((_,i)=>i%6<4)),mirror:count(games.filter((_,i)=>i%6===4))})
  log('Self-play league')
 }
 const panel=(p,q,n,start)=>Array.from({length:n},(_,i)=>job(p,q,start+(i>>1),i%2))
 const candidates=[{name:'Raw',bias:zero},...snapshots]
 for(const {name,bias} of candidates){
  const p=policy(bias)
  const vs=count(await play(panel(p,tempo,64,14200000)))
  const mirror=count(await play(panel(p,p,64,14200000).filter(g=>!g.seat)))
  selection.push({name,bias,...vs,mirror,score:vs.w-vs.l+.25*(mirror.w+mirror.l)})
  log('Selection')
 }
 const best=selection.slice().sort((a,b)=>b.score-a.score)[0]
 const pick=policy(best.bias)
 save('models/horizon.json',pick)
 save('models/horizon-short.json',policy(zero,short))
 for(const [name,p] of Object.entries({Horizon:pick,Pivot:pivot,Trap:trap,Short:policy(zero,short),Raw:policy(zero)})){
  const rows=await play(panel(p,tempo,192,14300000))
  results[name+' vs Tempo']=rows
  log('Frozen evaluation',{best:best.name})
  results[name+' mirror']=await play(panel(p,p,192,14300000).filter(g=>!g.seat))
  log('Frozen evaluation',{best:best.name})
 }
 results['Horizon vs Pivot']=await play(panel(pick,pivot,192,14300000))
 log('Complete',{best:best.name})
},1)
