import {game} from '../../harbor/arena.js'
import {read,save} from '../../../season6/common.js'
const rivals={Veer:read('season7/gauntlet/counters/veer.json'),Quay:read('season7/quay/balanced.json'),Formation:read('season7/formation/local.json'),Citadel:read('season7/citadel/local.json')}
const player=read('models/jetty.json')
const data=[]
for(const [enemy,rival] of Object.entries(rivals))for(let i=0;i<12;i++)for(const seat of [0,1]){
  const obs=[]
  game({player,rival,seat,seed:1902881000+i,condition:['standard','arena','open'][i%3],limit:100},f=>{
    const {entities,gridX:x,gridY:y,healthFraction:h}=f
    obs.push([x,y,h,entities.filter(o=>o.color===15&&((o.radius===17||o.radius===9)&&o.sides===1||o.sides===4&&o.radius===31)).map(o=>[o.x,o.y,o.radius])])
  })
  data.push({enemy,obs})
}
save('runs/s7/riptide-factory-observe.json',data)
// Compare the maximum side offset observed during the first 20 ticks.
for(const enemy of Object.keys(rivals)){
  const offsets=data.filter(r=>r.enemy===enemy).map(({obs})=>{
    let maximum=0
    for(const [,,,objects] of obs.slice(0,20)){
      const box=objects.find(o=>o[2]===31)
      if(!box)continue
      for(const [x,y,r] of objects)if(r===17)maximum=Math.max(maximum,
        Math.abs(x*box[1]-y*box[0])/Math.hypot(box[0],box[1]))
    }
    return maximum
  })
  console.log(enemy,Math.round(offsets.reduce((s,d)=>s+d,0)/offsets.length))
}
