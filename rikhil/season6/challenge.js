// One shot at the frozen Tempo, on different seeds from either selection.
import {withPool} from '../season4/pool.js'
import {interval,bySeed} from '../season4/panel.js'
import {read,save,report,count,fixed} from './common.js'
const tempo=read('models/tempo.json')
const {archive}=read('dashboard/s6-counter.json')
if(archive.length!==6)throw Error('Finish the counter league before testing')
const screen=[], records=[], ranks=[]
const target=archive.length*32+4*48
await withPool(async(play,usage)=>{
  const status=()=>report('Counter verification',usage,{target,review:true,counter:true})
  status()
  for(const [idx,{gen,weights}] of archive.entries()) {
    const jobs=[]
    for(let i=0;i<16;i++)for(const seat of [0,1])jobs.push({
      kind:'endgame',seed:8900000+i,seat,policies:[weights,i<12?tempo:fixed.Vanguard],
      limit:1500,condition:i<8?'standard':i<12?'arena':'lag'
    })
    const games=await play(jobs)
    screen.push(...games.map((g,k)=>({...g,gen,opponent:k<24?'Tempo':'Vanguard'})))
    // Prefer outright wins against Tempo. Use damage only to break ties.
    const direct=count(games.slice(0,24)),all=count(games)
    const score=2*(direct.w-direct.l)+all.w-all.l+.2*games.reduce((s,g)=>s+g.hurt[1]-g.hurt[0],0)/138/games.length
    ranks.push({gen,idx,score,direct,all})
    console.log(gen,direct.w,direct.l,direct.d,score.toFixed(3))
    status()
  }
  ranks.sort((a,b)=>b.score-a.score)
  const pick=archive[ranks[0].idx]
  save('models/counter.json',pick.weights)
  const panels=[['Tempo','standard',1500],['Tempo','arena',1500],['Tempo','standard',3000],['Vanguard','standard',1500]]
  for (const [j,[opponent,condition,limit]] of panels.entries()){
    const jobs=Array.from({length:48},(_,k)=>({kind:'endgame',seed:9000000+100*j+(k>>1),seat:k%2,
      policies:[pick.weights,opponent==='Tempo'?tempo:fixed.Vanguard],limit,condition}))
    const games=await play(jobs)
    records.push(...games.map(g=>({...g,opponent})))
    console.log(opponent,condition,limit,count(games))
    status()
  }
  const direct=interval([...bySeed(records.slice(0,48)).values()])
  save('dashboard/s6-challenge.json',{usage,pick:pick.gen,ranks,screen,records,direct})
  report('Series 06 complete',{...usage,workers:0},{review:true,counter:true,finished:true,target})
},5)
