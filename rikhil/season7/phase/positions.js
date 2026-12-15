import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {roster,Cross} from '../sight/config.js'
import {z} from '../builds.js'

const make=duelWorker()
for(const id of ['Cross','Sparrow'])for(let j=0;j<4;j++){
  const config=options(945000000+j,'standard'),side=config.side,enemy=roster[id]
  const sim=make(config,'center',[Cross.build,enemy.build])
  const a=createAgent(Cross,side),b=createAgent(enemy,side)
  let [f,g]=sim.observe(),near=0,visible=0,corner=0,edge=0,total=0,min=2000
  const sample=[]
  for(let t=0;t<1500;t++){
    if(!f.alive||!g.alive)break
    const body=f.entities.find(o=>o.color===15&&o.sides===1&&o.radius===34)
    if(body){
      visible++
      const r=Math.hypot(body.x,body.y)
      near+=Number(r<300)
      total+=r
      min=Math.min(min,r)
      const x=Math.abs(body.x+f.gridX),y=Math.abs(body.y+f.gridY)
      corner+=Number(Math.min(x,y)>side*z/2-140)
      edge+=Number(Math.max(x,y)>side*z/2-140)
    }
    if(t%160===0)sample.push([f.gridX,f.gridY,g.gridX,g.gridY,Math.round(f.healthFraction*100),Math.round(g.healthFraction*100)])
    ;[f,g]=sim.step([a(f),b(g)])
  }
  console.log(id,j,f.healthFraction,g.healthFraction,visible,near,corner,edge,Math.round(total/visible),Math.round(min),JSON.stringify(sample))
}
