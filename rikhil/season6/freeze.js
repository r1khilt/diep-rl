import {withPool} from '../season4/pool.js'
import {count,read,save,report,fixed} from './common.js'
const {archive,pick}=read('dashboard/s6-overtime.json')
if(archive.length!==6)throw Error('Finish the burst search first')
const {candidates}=read('models/tempo-qualifier.json')
const rivals={Vanguard:fixed.Vanguard,Captain2:fixed.Captain2,Base:archive[0],G28:candidates.G28}
const games=[],ranks=[]
await withPool(async(play,usage)=>{
  const status=()=>report('Choosing finalist',usage,{target:archive.length*64,pick})
  status()
  for(const [j,w] of archive.entries()){
    const player=j?'Pulse'+j*4:'Base'
    const jobs=[]
    for(const [opponent,b] of Object.entries(rivals))for(let k=0;k<8;k++)for(const seat of [0,1]){
      jobs.push({kind:'endgame',opponent,seat,seed:8200000+k,policies:[w,b],
        condition:k%4===2?'lag':k%4===3?'physics':'standard',limit:1000})
    }
    const panel=(await play(jobs)).map((g,i)=>({...g,player,opponent:jobs[i].opponent}))
    const c=count(panel)
    ranks.push({player,j,...c,score:c.w-1.25*c.l-.16*c.d})
    games.push(...panel)
    status()
  }
},5)
const base=ranks[0]
const qualify=c=>c.score>base.score && c.w>base.w && c.d<base.d && c.l<=base.l+2
const best=ranks.filter(qualify).sort((a,b)=>b.score-a.score)[0]??base
console.log(ranks,best.player)
save('dashboard/s6-freeze.json',{ranks,games,choice:best.player,pick})
save('models/tempo.json',archive[best.j])
save('dashboard/tempo.json',archive[best.j])
report('Weights frozen',{jobs:games.length,workers:0},{pick,choice:best.player})
