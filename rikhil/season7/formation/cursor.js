// Choose a shared cursor that permits accurate volleys while moving the
// group to an intercept or a defensive screen. No repel button is used.
import {z} from '../builds.js'
const clip=(x,r)=>Math.max(-r,Math.min(r,x))
export function cursor(p,s,base){
  const {x,y,u,v,a,b,vx,vy,edge,group,t,scale,period}=s
  const cx=x+u*p.delay,cy=y+v*p.delay
  const d=Math.max(1,Math.hypot(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
  const sx=cx+p.depth*nx,sy=cy+p.depth*ny
  const ax=clip(a+vx*p.delay,edge),ay=clip(b+vy*p.delay,edge)
  const candidates=[[x+base.aimX*960*scale,y+base.aimY*540*scale],[ax,ay],[sx,sy]]
  const lateral=p.flank*(Math.floor(t/p.turn)%2?1:-1)
  for(const q of group){
    const rx=q.x+q.u*p.delay,ry=q.y+q.v*p.delay
    const r=Math.max(1,Math.hypot(ax-rx,ay-ry))
    const lead=p.lead*Math.max(0,(r-70)/16)
    const fx=clip(ax+vx*lead,edge),fy=clip(ay+vy*lead,edge)
    const h=Math.max(1,Math.hypot(fx-rx,fy-ry))
    q.nx=(fx-rx)/h;q.ny=(fy-ry)/h
    const guard=p.guard*Math.max(0,1-d/p.release)
    const bend=Math.min(1,r/290)
    const tx=fx+(sx-fx)*guard-rx-q.u*p.brake-ny*lateral*bend
    const ty=fy+(sy-fy)*guard-ry-q.v*p.brake+nx*lateral*bend
    const m=Math.max(1,Math.hypot(tx,ty))
    q.dx=tx/m;q.dy=ty/m;q.rx=rx;q.ry=ry
    const phase=(t-q.birth+p.phase+period)%period
    q.fire=(phase<p.window?p.volley:1)*Math.min(1,380/h)
    candidates.push([fx,fy],[rx+q.dx*390,ry+q.dy*390],[rx+q.dy*228,ry-q.dx*228],
      [rx-q.dx*88,ry-q.dy*88])
  }
  let best=-Infinity,choice=base
  for(const [tx,ty] of candidates){
    const i=clip((tx-x)/(960*scale),1),j=clip((ty-y)/(540*scale),1)
    let score=0
    for(const q of group){
      const h=x+i*960*scale-q.rx,k=y+j*540*scale-q.ry
      const r=Math.max(1,Math.hypot(h,k))
      const dot=(h*q.dx+k*q.dy)/r
      const turn=r>800*z?dot:r<800*z/Math.sqrt(7)?-dot:(h*q.dy-k*q.dx)/r
      const accuracy=Math.max(0,1-(h*q.nx+k*q.ny)/r)
      score+=q.fire/(1+p.precision*accuracy)+p.press*turn
    }
    if(score>best){best=score;choice={aimX:i,aimY:j}}
  }
  return choice
}
