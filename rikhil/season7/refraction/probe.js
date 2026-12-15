// A partial opening is a measurement, never a completed game. Track one
// center circle in world camera coordinates, after its first observation.
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {allocation} from '../ballast/recipe.js'
import {travel} from '../breakwater/fan.js'
import {chart} from './index.js'

export function measure(n=8){
  assert.ok(Number.isInteger(n)&&n>0&&n<=64)
  const run=duelWorker(),out=[]
  for(let level=0;level<=7;level++){
    const charts=[travel,chart(level,0).arc,chart(level).arc]
    const errors=charts.map(()=>[])
    for(let start=0;start<n;start++)for(let seat=0;seat<2;seat++){
      const roster=[allocation(level),allocation(7)]
      if(seat)roster.reverse()
      const seed=2090010000+level*100+start
      const sim=run({seed,side:3000},'center',roster)
      let frames=sim.observe(),origin
      const angle=(start%4+.5)*Math.PI/2
      for(let t=0;t<=18;t++){
        const f=frames[seat]
        if(t>=2){
          const center=f.entities.filter(q=>!q.self&&q.color===2&&q.sides===1&&q.radius===14)
          assert.equal(center.length,1)
          const x=f.gridX+center[0].x,y=f.gridY+center[0].y
          origin??={x,y}
          const d=Math.hypot(x-origin.x,y-origin.y)
          if(t>2)for(const [i,arc] of charts.entries())errors[i].push(Math.abs(d-arc[t-2]))
        }
        if(t===18)break
        const a=[{},{}]
        a[seat]={fire:t<2,aimX:.5*Math.cos(angle),aimY:.5*960/540*Math.sin(angle)}
        frames=sim.step(a)
      }
    }
    const summary=values=>({mean:values.reduce((x,y)=>x+y)/values.length,max:Math.max(...values)})
    const [original,speed,both]=errors.map(summary)
    out.push({level,tracks:2*n,points:errors[0].length,original,speed,both})
  }
  return out
}
if(import.meta.main)for(const {level,points,original,speed,both} of measure())
  console.log(level,points,...[original.mean,speed.mean,both.mean,both.max].map(x=>x.toFixed(3)))
