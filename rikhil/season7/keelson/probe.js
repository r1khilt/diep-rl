import {primary} from './bench.js'
import {game} from './game.js'
import {writeFileSync} from 'node:fs'
const rows=[]
let seed=2144500000
for(const mode of ['standard','open'])for(const [enemy,rival] of Object.entries(primary)){
  const counts=[]
  for(let j=0;j<3;j++,seed++)for(const seat of [0,1]){
    const task={mode,seed,seat,enemy},trace=[]
    const g=game(rival,task,a=>f=>{
      if(f?.alive&&f.tick%150===0){
        const q=f.entities.find(x=>!x.self&&x.color===15&&x.radius===34&&x.sides===1)
        trace.push([f.tick,f.healthFraction,q?Math.round(Math.hypot(q.x,q.y)):null])
      }
      return a(f)
    })
    rows.push([task,g.slice(0,4),trace])
    counts.push([g[0],g[1]])
  }
  console.log(mode,enemy,counts)
  writeFileSync(new URL('./probe.json',import.meta.url),JSON.stringify(rows))
}
