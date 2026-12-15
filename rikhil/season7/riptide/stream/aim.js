// In the bursty camera regime, each command may cover several releases.
// Score those near a long delay prior, blending nearby bearings at close range.
import {z} from '../../builds.js'
import {rad} from '../../breakwater/fan.js'
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))

export function slots(s,p){
  const {t,c}=s
  // A jump of several ticks often catches the camera up to a newer
  // frame. Lower the expected delay most for medium gaps. A long gap
  // can reflect a loss burst and carries less information about delay.
  const correction=[0,.4,.1,-.3,-.8,-.5,-.1,-.3][Math.min(s.dt,7)]
  const peak=p.fixed+(p.catchup??0)*correction
  const list=[]
  for(let h=2;h<=16;h++){
    const g=c.times.indexOf((t+h-c.offset+c.period)%c.period)
    if(g<0)continue
    const weight=Math.exp(-.5*((h-peak)/p.width)**2)
    list.push({h,g,weight:weight*(g?1:p.center)})
  }
  return list.sort((a,b)=>b.weight-a.weight)
}

export function aim(s,q,p,a,edge){
  const {x,y,t,ux,uy}=s,{vx,vy,d}=q
  const choices=slots(s,p)
  if(!choices.length)return a
  const spin=Math.floor(t/p.spin)%2?1:-1
  let mass=0,mx=0,my=0
  for(const [i,{g,h,weight}] of choices.entries()){
    if(i&&weight<.04*choices[0].weight)break
    const lead=h+p.extra+p.lead*Math.max(0,(d-155+4*g)/(41*z))
    const tx=clip(q.x+vx*lead,edge)-x-ux*p.self*(h-1)
    const ty=clip(q.y+vy*lead,edge)-y-uy*p.self*(h-1)
    const angle=Math.atan2(ty,tx)+spin*g*rad*p.stack
    const cx=Math.cos(angle),cy=Math.sin(angle)
    const alignment=i?clip((cx*mx+cy*my)/mass):1
    if(i&&alignment<.84)continue
    const w=i?weight*p.blend*clip(380/d)*alignment**4:weight
    mx+=w*cx;my+=w*cy;mass+=w
  }
  const angle=Math.atan2(my,mx)
  return {...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
}
