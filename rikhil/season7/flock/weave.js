// Compare bends through a visible fan of shots. Precompute each projectile's
// coasting trajectory once, then score collisions along the possible routes.
import {size} from "../builds.js"
const drag=Array.from({length:55},(_,i)=>9*(1-.9**i))
const clamp=(n,r=1)=>Math.min(r,Math.max(-r,n))
export function weave(dirs,p,x,y,u,v,a,b,vx,vy,red,speed,edge,t,prev,seen){
  const d=Math.max(1,Math.hypot(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
  const radial=seen?p.drive*clamp((d-p.gap)/120):3
  const orbit=seen?p.orbit*(Math.floor(t/p.swap)%2?-1:1):0
  const mx=nx*radial-ny*orbit-p.center*(x/edge)**3+p.shadow*vx/8
  const my=ny*radial+nx*orbit-p.center*(y/edge)**3+p.shadow*vy/8
  const horizon=Math.min(44,Math.ceil(p.horizon)),turn=Math.round(p.turn??10)
  const threats=[]
  for(const q of red){
    const rx=q.x-x,ry=q.y-y
    if(!q.known||rx*rx+ry*ry>880**2||rx*q.u+ry*q.v>0)continue
    const velocity=Math.max(1,Math.hypot(q.u,q.v)),cruise=Math.min(1,(q.r>21?12.6:p.ballistic??18)/velocity)
    const safe=size+q.r+p.margin
    const path=[]
    for(let i=2;i<=horizon;i+=2){
      const dt=drag[i]+cruise*(i-drag[i])
      const dx=rx+dt*q.u-drag[i]*u,dy=ry+dt*q.v-drag[i]*v
      const thrust=speed*(i-1-drag[i-1]),h=Math.max(0,i-1-turn),curve=speed*(h-drag[h])
      if(dx*dx+dy*dy>(thrust+safe+30)**2)continue
      path.push({dx,dy,line:thrust-curve,curve,w:1-i/53})
    }
    if(path.length)threats.push({path,safe:safe**2,weight:q.r>12?1.6:1})
  }
  let best=-Infinity,choice
  for(let k=0;k<dirs.length;k++)for(let bend=-2;bend<=2;bend++){
    const first=dirs[k],second=dirs[(k+8+bend)%8]
    const ex=first[2],ey=first[3],fx=second[2],fy=second[3]
    const rx=x+u*drag[25]+speed*(ex*turn+fx*(25-turn-drag[25]))
    const ry=y+v*drag[25]+speed*(ey*turn+fy*(25-turn-drag[25]))
    let merit=mx*(ex*.7+fx*.3)+my*(ey*.7+fy*.3)+(prev===first?p.sticky:0)
      -Math.max(0,Math.abs(rx)-edge,Math.abs(ry)-edge)/28
      -p.vision*Math.max(0,Math.abs(ry-b-vy*12)-540,Math.abs(rx-a-vx*12)-985)/115
    for(const q of threats){
      let risk=0
      for(const j of q.path){
        const dx=j.dx-ex*j.line-fx*j.curve,dy=j.dy-ey*j.line-fy*j.curve
        const r=(dx*dx+dy*dy)/q.safe
        if(r<1.7)risk=Math.max(risk,j.w*(1.7-r)/(.5+r))
      }
      merit-=p.avoid*risk*q.weight
      if(merit<best)break
    }
    if(merit>best){best=merit;choice=first}
  }
  return choice
}
