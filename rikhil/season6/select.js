// Shortlist on dedicated seeds. Every policy faces identical tasks in both seats.
import {withPool} from '../season4/pool.js'
import {fixed,read,save,report,count} from './common.js'
import {prior} from './tempo.js'
const generations=[4,12,20,28,36,40]
const candidates={Orbit:{tempo:{...prior,spin:1.2,distance:330}}}
for(const g of generations)candidates['G'+g]=read('runs/s6/g'+g+'.json')
const rivals={Vanguard:fixed.Vanguard,Captain2:fixed.Captain2,Commander:fixed.Commander,
  G16:read('runs/s6/g16.json'),G32:read('runs/s6/g32.json')}
const panel=[],ranks=[]
const n=6, each=n*2*Object.keys(rivals).length
await withPool(async(play,usage)=>{
  const status=()=>report('Snapshot selection',usage,{target:each*Object.keys(candidates).length})
  status()
  for(const [player,w] of Object.entries(candidates)){
    const jobs=[]
    for(const [opponent,b] of Object.entries(rivals)) for(let k=0;k<n;k++)for(const seat of [0,1]){
      jobs.push({kind:'endgame',player,opponent,seat,seed:8000000+k,policies:[w,b],
        condition:['standard','lag','physics'][k%3],limit:1000})
    }
    const games=(await play(jobs)).map((g,i)=>({...g,player,opponent:jobs[i].opponent}))
    const {w:win,l,d}=count(games)
    const score=(win-l- .08*d)/games.length
    ranks.push({player,...count(games),score})
    console.log(player,win,l,d,score)
    panel.push(...games)
    status()
  }
},5)
ranks.sort((a,b)=>b.score-a.score)
const pick=ranks[0].player
save('models/tempo-qualifier.json',{pick,candidates,rivals})
save('dashboard/s6-selection.json',{pick,ranks,panel})
save('models/tempo-base.json',candidates[pick])
report('Snapshot selected',{jobs:panel.length,workers:0},{target:panel.length,pick})
