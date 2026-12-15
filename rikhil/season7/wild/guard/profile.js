// Diagnostics only. Each controller gets its own delivered frame. Pool
// both cameras afterwards to estimate visibility and spacing in play.
import {options} from '../../../season6/duel.js'
import {read,save} from '../../../season6/common.js'
import {createAgent} from '../../../season4/agents.js'
import {duelWorker} from '../../../sim/episode.js'
import {Kestrel} from '../field.js'

const make=duelWorker(),Gale=read('season7/wild/gale.json')
const Sweep=read('season7/wild/guard/sweep.json')
const result={}
for(const [id,defender] of Object.entries({Kestrel,Sweep})){
  let ticks=0,visible=0,hidden=0,dist=0,long=0,cluster=0
  for(let seed=837600000;seed<837600004;seed++)for(const seat of [0,1]){
    const players=seat?[Gale,defender]:[defender,Gale]
    const sim=make(options(seed,'lag'),'center',players.map(p=>p.build))
    const pilots=players.map(p=>createAgent(p,3000))
    let frames=sim.observe()
    for(let t=0;t<1500;t++){
      const f=frames[seat],g=frames[1-seat]
      if(f&&!f.alive||g&&!g.alive)break
      if(f&&g){
        ticks++
        const body=f.entities.find(o=>o.color===15&&o.sides===1&&o.radius===34)
        const rival=g.entities.find(o=>o.color===15&&o.sides===1&&o.radius===31)
        if(body){
          visible++
          const r=Math.hypot(body.x,body.y)
          dist+=r
          if(r>500)long++
        }
        if(rival&&!body)hidden++
        if(f.entities.filter(o=>o.color===15&&o.radius===9).length>=6)cluster++
      }
      frames=sim.step(frames.map((f,i)=>pilots[i](f)))
    }
  }
  result[id]={ticks,visible,hidden,dist:dist/visible,long,cluster}
  console.log(id,result[id])
}
save('runs/s7/wild7-profile.json',result)
