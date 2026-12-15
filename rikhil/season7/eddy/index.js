import {reflect} from './reflect.js'
import {z} from '../builds.js'
import {watch} from '../bastion/index.js'
import {lagFilter,slots} from '../drift/filter.js'
import {state,inputs} from './features.js'
const norm=Math.hypot
export function forecast(axis,h,w){
 if(!w)return axis[0]*h
 const a=inputs(axis,h)
 let speed=0
 for(let i=0;i<a.length;i++)speed+=w[i]*a[i]
 return h*Math.max(-9,Math.min(9,speed))
}
// Approach along the side opposite the projected escort centroid. When
// the escort has passed us, ignore it and drive toward the exposed body.
export function route(s,a,p){
 const {nx,ny,x,y,d}=s
 let cross=0,weight=0
 for(const q of s.units){
  const X=q.x-x+9*(q.u-s.u),Y=q.y-y+9*(q.v-s.v)
  const along=X*nx+Y*ny
  if(along< -75||along>d+40)continue
  const lateral=Y*nx-X*ny
  const k=Math.max(0,1-Math.abs(lateral)/300)
  cross+=k*lateral;weight+=k
 }
 const turn=weight?-Math.tanh(cross/weight/50):0
 const stride=p.drive??1.4,bias=(p.cut??1.8)*turn
 const u=a.dx+nx*stride-ny*bias,v=a.dy+ny*stride+nx*bias,r=norm(u,v)||1
 return {...a,dx:Math.round(u/r),dy:Math.round(v/r)}
}
export function createEddy(p,side,prior){
 const look=watch(),lag=lagFilter(),edge=side*z/2
 let tick,out,changed=false,half=true,gaps=false
 const cap=x=>Math.max(-edge,Math.min(edge,x))
 const act=f=>{
  if(!f?.alive)return prior(f)
  if(tick===f.tick)return out
  if(tick!==undefined){
   if(f.tick-tick!==2)half=false
   if(f.tick-tick>1)gaps=true
  }
  tick=f.tick
  const base=prior(f),s=look(f),l=lag.observe(f)
  out=base
  if(s&&s.age<=3&&s.d>=(p.min??0)&&s.d<=(p.max??Infinity)){
   if(p.route)out=route(s,base,p)
   if(p.aim&&base.fire){
    const fixed=!gaps?2:half?(l.c.offset===2?2.5:4.5):0
    const slot=slots(l,{fixed,sharp:1,width:1,center:1.8})[0]
    if(slot){
     const {h,g}=slot,axes=state(s,out,edge)
     const X=s.x+s.u*(h-1),Y=s.y+s.v*(h-1)
     let x=s.a-X,y=s.b-Y
     for(let i=0;i<2;i++){
      const eta=Math.min(40,h+(p.lead??1)*Math.max(0,norm(x,y)-148)/18)
      x=cap(s.a+forecast(axes[0],eta,p.w))-X
      y=cap(s.b+forecast(axes[1],eta,p.w))-Y
     }
     const phi=Math.atan2(y,x),off=g*Math.PI/12
     let spin=Math.floor(s.t/8)%2?1:-1
     if(p.cover){
      // Direct the spare wing through an escort's projected crossing.
      let best=0
      for(const q of s.units){
       const t=h+Math.max(0,norm(q.x-X,q.y-Y)-125)/19
       const a=q.x-X+t*q.u,b=q.y-Y+t*q.v
       for(const sign of [-1,1]){
        const score=Math.cos(Math.atan2(b,a)-phi-sign*2*off)
        if(score>best){best=score;spin=sign}
       }
      }
     }
     const angle=phi+spin*off
     out=p.reflect?reflect(s,out,p,g,h,x,y):{...out,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
    }
   }
  }
  changed=['dx','dy','aimX','aimY'].some(k=>out[k]!==base[k])
  return lag.remember(l,out)
 }
 act.changed=()=>changed
 return act
}
