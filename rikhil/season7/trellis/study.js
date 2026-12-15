import {run,check} from '../polar/bench.js'
import {screen} from './recipe.js'
import {read} from '../../season6/common.js'
if(import.meta.main){
  const name='runs/s7/trellis-screen.json'
  const games=check(screen,process.argv[2]==='run'?await run(screen,name):read(name))
  for(const k of ['all',...Object.keys(screen.bench),...screen.conditions]){
    const q=Object.entries(games).map(([id,rows])=>{
      const selected=rows.filter(r=>k==='all'||r.enemy===k||r.condition===k)
      return [id,selected.reduce((s,g)=>s+(1+g.result)/2,0)]
    })
    console.log(k,...q.map(r=>r.join('=')))
  }
}
