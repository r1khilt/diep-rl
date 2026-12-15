import {read,save,count} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {createSurge,width} from './index.js'
import {rng} from '../../sim/engine.js'
import assert from 'node:assert/strict'
const pilot=read('models/facets.json')
const enemies={Aurora:read('models/aurora.json'),Quay:read('season7/quay/local.json'),Orbitals:read('season7/orbitals/local.json'),Balanced:read('season7/quay/balanced.json'),Polar:read('models/polar.json'),Facets:pilot}
let make
export function game({seed,seat,enemy,condition},w,limit){
 assert.ok(seed>=1460000000&&seed<1470000000)
 const order=xs=>seat?xs.reverse():xs
 const rival=enemies[enemy],settings=options(seed,condition)
 const sim=(make??=duelWorker())(settings,'center',order([pilot.build,rival.build]))
 const base=createAgent(pilot,settings.side)
 const bots=order([w?createSurge({surge:w},settings.side,base):base,createAgent(rival,settings.side)])
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(q=>q.health>0)){
   frames=sim.step([bots[0](frames[0]),bots[1](frames[1])])
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(q=>q.health))
 const result=Number(hp[0]>0)-Number(hp[1]>0)
 return {seed,seat,enemy,condition,ticks,result,hp,timeout:hp.every(x=>x>0)}
}
export function train(family,batch,gens,pairs){
 const factory=family==='factory',offset=factory?6:0
 const start=1460000000+batch*100000+(factory?40000:0)
 assert.ok(gens*pairs<40000)
 const rand=rng(start)
 let w=Array(width).fill(0)
 const history=[]
 for(let g=0;g<gens;g++){
   const grad=w.map(()=>0),games=[]
   const sigma=.24/Math.sqrt(1+g/8)
   for(let i=0;i<pairs;i++){
     const dir=w.map((_,k)=>k>=offset&&k<offset+6?(rand()<.5?-1:1):0)
     const seed=start+g*pairs+i
     const enemy=factory?'Quay':['Aurora','Facets'][(g+i)%2]
     const condition=(g+i)%5===4?'standard':'lag'
     const scores=[1,-1].map(sign=>{
       const v=w.map((x,k)=>x+sigma*sign*dir[k])
       return [0,1].reduce((s,seat)=>{
         const row=game({seed,seat,enemy,condition},v,800)
         games.push(row)
         return s+row.result+.25*(row.hp[0]-row.hp[1])/180
       },0)
     })
     dir.forEach((x,k)=>grad[k]+=x*(scores[0]-scores[1]))
   }
   const scale=.15/Math.sqrt(1+g/6)/Math.max(1,Math.hypot(...grad))
   w=w.map((x,k)=>.98*x+grad[k]*scale)
   history.push({...count(games),weights:w})
   console.log(family,g,count(games))
   save('runs/s7/surge-'+batch+'-'+family+'.json',{family,batch,gens,pairs,history,w})
 }
}
if(import.meta.main){
 const [family,b,g,p]=process.argv.slice(2)
 assert.ok(['factory','spread'].includes(family)&&Number.isInteger(+b)&&+b>=0&&+b<80)
 train(family,+b,+g,+p)
}
