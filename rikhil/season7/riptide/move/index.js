// Evaluate a continued move, a left exit and a right exit for each key.
// The camera predictor supplies projected positions and remaining strength.
import {dirs} from '../../breakwater/plan.js'
import {H,coast} from '../../breakwater/fan.js'
const clip=(x,max=1)=>Math.max(-max,Math.min(max,x))
const travel=h=>h>0?h-coast[h]:0

// Integrating v' = .9 v + .1 a gives travel(h) for an initial speed
// of zero. At a bend, subtract the old thrust and add perpendicular thrust.
export function routes(delay,turn){
  return dirs.flatMap((a,i)=>[0,-1,1].map(bend=>{
    const x=new Float64Array(H+1),y=new Float64Array(H+1)
    for(let h=0;h<=H;h++){
      const d=travel(h-delay),k=bend?travel(h-delay-turn):0
      x[h]=a.x*(d-k)-bend*a.y*k
      y[h]=a.y*(d-k)+bend*a.x*k
    }
    return {i,bend,x,y}
  }))
}
export const defaults={distance:395,drive:3.2,slide:1.4,period:36,avoid:5,hold:.3,match:.55,margin:12,exit:6,
  danger:90,pressure:44,coast:.35,floor:.12,delay:2,brake:.5,wall:.8,near:.1,tail:0,
  matchTurn:0,flee:0,filter:0,queue:0,soft:0}

export function createMove(settings,side){
  const q={...defaults,...settings}
  const paths=routes(q.delay,q.exit)
  const risks=new Float64Array(paths.length),one=new Float64Array(paths.length)
  let hp=1,hit=-Infinity,last=-Infinity,old,current,u,v
  return (frame,s,rows,near,far,p,speed,edge,action)=>{
    const {t,x,y,nx,ny,ux,uy,vx,vy,d}=s
    // Camera motion is rounded. Use our two most recent commands to
    // estimate velocity and the acceleration already in the input queue.
    if(last!==t-1)old=current=null
    last=t
    u=old?ux+q.filter*(.9*u+.1*speed*old.x-ux):ux
    v=old?uy+q.filter*(.9*v+.1*speed*old.y-uy):uy
    const ex=u+(current?q.queue*speed*current.x/9:0)
    const ey=v+(current?q.queue*speed*current.y/9:0)
    if(frame.healthFraction<hp)hit=t
    hp=frame.healthFraction
    // Charge the worst predicted encounter once per shot. Retain a
    // fraction of its power when our screen is only forecast to stop it.
    risks.fill(0)
    for(const shot of rows.foes){
      const r=34+shot.r+q.margin,r2=r*r
      one.fill(0)
      for(let h=Math.max(1,shot.start);h<=H;h++){
        const ax=shot.x[h]-ex*coast[h],ay=shot.y[h]-ey*coast[h]
        const reach=travel(h-q.delay)*speed+1.42*r
        if(ax*ax+ay*ay>reach*reach)continue
        const power=(shot.bank[h]+q.floor*(shot.power-shot.bank[h]))*(1-h/35)
        for(let k=0;k<paths.length;k++){
          const path=paths[k],a=ax-speed*path.x[h],b=ay-speed*path.y[h]
          const miss=(a*a+b*b)/r2
          if(miss<2){
            const cost=power*(2-miss)/Math.max(q.soft,.45+miss)
            one[k]=Math.max(one[k],cost)
          }
        }
      }
      for(let k=0;k<risks.length;k++)risks[k]+=one[k]
    }
    const closing=(nx*(ux-vx)+ny*(uy-vy))/speed
    const danger=clip(.45*near.pressure+(t-hit<24?.5:0)+Math.max(0,closing)*.25)
    const opening=clip(far.pressure-near.pressure)
    const gap=q.distance+q.danger*danger-q.pressure*Math.max(0,opening)+q.flee*clip((.85-hp)*1.8)
    const spin=Math.floor(t/q.period)%2?1:-1
    const forward=q.drive*clip((d-gap)/110-q.brake*closing)
    // Match or oppose the rival’s expected lateral escape direction.
    let transverse=0
    if(q.matchTurn)for(let i=0;i<dirs.length;i++)
      transverse+=far.scores[i]*(nx*dirs[i].y-ny*dirs[i].x)
    const slide=q.slide*spin+q.matchTurn*transverse
    const mx=nx*forward-ny*slide+q.match*vx/speed+q.hold*action.dx-q.wall*(x/edge)**3
    const my=ny*forward+nx*slide+q.match*vy/speed+q.hold*action.dy-q.wall*(y/edge)**3
    // Penalize reliance on one narrow exit. The next frame can change
    // both the initial direction and the planned turn.
    let best=-Infinity,pick
    for(let k=0;k<paths.length;k++){
      const {i,bend}=paths[k],a=dirs[i]
      const tail=Math.max(risks[i*3],risks[i*3+1],risks[i*3+2])
      const cost=(1-q.near)*((1-q.tail)*risks[k]+q.tail*tail)+q.near*near.scores[i]
      const value=mx*a.x+my*a.y-q.avoid*cost-(bend?q.coast:0)
      if(value>best){best=value;pick=a}
    }
    old=current;current=pick
    return {...action,dx:pick.dx,dy:pick.dy}
  }
}
