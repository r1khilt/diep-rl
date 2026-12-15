import {roster,actors} from '../facets/panel.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {adapter} from '../facets/games.js'
import {build} from '../builds.js'
const make=duelWorker()
for(const name of process.argv.slice(2)){
 const players=[actors.Glint,roster[name]]
 const sim=make(options(1480000000),'center',players.map(w=>build(w.build.tank,w.build.stats)))
 const bots=players.map(p=>adapter(p,sim.profile.side))
 let f=sim.observe()
 console.log(name)
 for(let i=0;i<60;i++){
   const o=f[0].entities.filter(o=>o.color===15&&!o.self)
   if(o.length&&i<30)console.log(i,...o.map(q=>[q.radius,q.sides,Math.round(q.x),Math.round(q.y)].join('/')))
   f=sim.step(bots.map((b,j)=>b(f[j])))
 }
}
