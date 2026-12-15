import {scout,train,Linear,save} from './bench.js'
import {game} from '../../lagoon/game.js'
import {tracker} from './tracker.js'
const diagnostics=[]
for(const t of scout.filter(t=>!t.seat&&t.mode==='center')){
 const sizes={},samples=[],see=tracker()
 let hp=1,last
 const g=game(Linear,train[t.enemy],t,a=>f=>{
  const b=a(f)
  for(const q of f.entities)if(q.color===15&&!q.self){
   const k=[q.sides,q.radius].join('/')
   sizes[k]=(sizes[k]??0)+1
  }
  const s=see(f)
  if(s&&(s.t%100===0||f.healthFraction<hp-.02)){
    const best=s.shots.reduce((p,q)=>Math.min(p,Math.round(Math.hypot(q.x-s.x,q.y-s.y))),2000)
    samples.push([s.t,s.family,Math.round(s.d),best,f.healthFraction])
  }
  last=s?.family??last
  hp=f.healthFraction
  return b
 })
 diagnostics.push([t,g,sizes,samples,last])
 console.log(t.enemy,last,Object.keys(sizes).filter(k=>sizes[k]>30))
}
save('trace',diagnostics)
