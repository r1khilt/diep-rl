// Specialist options for a Spread Shot mirror. The pilot supplies the
// decision for every frame until the opposing fan is positively identified.
import {observe,steer} from '../vtrace/index.js'
import {z} from '../builds.js'

export const actions=['pilot','squeeze','left','right','shadow','retreat','charge',
  'short lead','long lead','reverse lead','wide stack']
const settings=[[0,1],[1,3],[0,5],[3,0]]

export function recognize(){
  let pair=-Infinity,center=-Infinity,fan=-Infinity
  return (f,t)=>{
    const small=[]
    let body
    for(const o of f.entities){
      if(o.self||o.color!==15||o.sides!==1)continue
      if(o.radius===34)body=o
      else if(o.radius===10)small.push(o)
      else if(o.radius===14)center=t
    }
    if(body&&small.length>1&&t-pair>28){
      const near=small.filter(o=>(o.x-body.x)**2+(o.y-body.y)**2<72**2)
      for(let i=1;i<near.length;i++)for(let j=0;j<i;j++)
        if((near[i].x-near[j].x)**2+(near[i].y-near[j].y)**2>36**2)pair=t
    }
    if(t-pair<60&&t-center<30)fan=t
    return !!body&&t-fan<60
  }
}
export function pulse(build,side,cadence=null){
  if(build.tank!==42||build.stats[1]!==7)throw RangeError('Pulse expects Spread Shot with full reload')
  const edge=side*z/2,velocity=z*(20+3*build.stats[4]),track=observe(edge),eligible=recognize()
  let first
  return (f,base,code)=>{
    const t=f.tick-(first??=f.tick),s=track(f,t,base)
    const enabled=eligible(f,t),fixed=cadence?.(f.tick)
    if(!enabled||!s||!code)return base
    if(code<=6)return steer(s,code,0,base,edge,velocity,false)
    if(s.lag&&!fixed)return base
    const [stack,lead]=settings[code-7]
    return steer(s,stack,lead,base,edge,velocity,true)
  }
}
