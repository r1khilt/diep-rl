import {withPool} from '../season4/pool.js'
import {bySeed,interval} from '../season4/panel.js'
import {count,read,report,save} from './common.js'
const tempo=read('models/tempo.json')
const screen=[], ranks=[], games=[]
await withPool(async(play,usage)=>{
  const status=()=>report('Cycle timing study',usage,{review:true,counter:true,long:true,target:352})
  status()
  const tasks=(startDelay,first,n)=>Array.from({length:n*2},(_,k)=>({
    kind:'endgame',policies:[{...tempo,startDelay},tempo],limit:1500,seat:k%2,seed:first+(k>>1)
  }))
  for(let i=0;i<8;i++){
    const batch=await play(tasks(i,9300000,12))
    screen.push(...batch.map(g=>({...g,startDelay:i})))
    const c=count(batch)
    const score=c.w-c.l+.2*batch.reduce((s,g)=>s+(g.hurt[1]-g.hurt[0])/138,0)/batch.length
    ranks.push({...c,startDelay:i,score})
    console.log(i,c.w,c.l,c.d,score.toFixed(3))
    status()
  }
  const pick=ranks.slice(1).sort((a,b)=>b.score-a.score)[0].startDelay
  for(const i of [0,pick]){
    const batch=await play(tasks(i,9400000,40))
    games.push(...batch.map(g=>({...g,startDelay:i})))
    console.log('confirm',i,count(batch))
    status()
  }
  const direct=interval([...bySeed(games.slice(80)).values()])
  save('dashboard/s6-phase.json',{pick,ranks,screen,games,direct,usage})
  report('Series 06 complete',{...usage,workers:0},{review:true,counter:true,long:true,finished:true,phase:true,target:352})
},5)
