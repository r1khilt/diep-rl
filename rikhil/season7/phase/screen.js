// Evaluate a sweep of approach routes with friendly projectiles acting
// as temporary cover. A collision forecast reduces the expected cost of
// crossing a lane, but never removes the threat entirely.
import {accel} from '../builds.js'
const coast=Array.from({length:45},(_,i)=>9*(1-.9**i))
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})
const clamp=(v,d=1)=>Math.max(-d,Math.min(d,v))
function associate(old,f){
  const fresh=[]
  for(const o of f.entities){
    if(o.self||o.color!==2&&o.color!==15||o.sides!==1||o.radius!==10&&o.radius!==14)continue
    if(o.x*o.x+o.y*o.y>685**2)continue
    const x=o.x+f.gridX,y=o.y+f.gridY
    let best=44**2,prev
    for(const q of old){
      if(q.used||q.radius!==o.radius||q.color!==o.color)continue
      const error=(q.x+q.u-x)**2+(q.y+q.v-y)**2
      if(error<best){best=error;prev=q}
    }
    if(prev)prev.used=true
    fresh.push({x,y,u:prev?x-prev.x:0,v:prev?y-prev.y:0,radius:o.radius,color:o.color})
  }
  return fresh
}
export const defaults={gap:380,drive:1.45,orbit:1,turn:38,follow:.1,cut:.4,hold:.4,wall:.8,
    danger:8,margin:20,block:.32,horizon:24,bias:0,corner:0,burst:0,need:2,life:230,holdHealth:.4}
export function screen(params,edge,build){
  const main={...defaults,...params}
  const close=main.finish&&{...main,...main.finish}
  const speed=accel(build.stats[0])*10
  let old=[],contacts=[],prev,lastDamage=-Infinity,health=1
  return (base,{x,y,t,f,body,ux,uy,vx,vy})=>{
    if(f.healthFraction<health)lastDamage=t
    health=f.healthFraction
    old=associate(prev===t-1?old:[],f)
    prev=t
    const a=body.x,b=body.y,r=Math.max(1,Math.hypot(a,b)),nx=a/r,ny=b/r
    const wallDistance=edge-Math.max(Math.abs(a+x),Math.abs(b+y))
    const trap=clamp((220-wallDistance)/180)
    const p=close&&t>=close.start&&health>=close.minimum&&
      (wallDistance<=close.wallRange||t>=close.late)?close:main
    if(p.corner&&wallDistance>p.corner)return base
    // Count recent overlaps on distinct frames. Repeated visibility
    // can overestimate damage, so cool off after taking a hit.
    if(p.burst&&f.entities.some(o=>!o.self&&o.sides===1&&o.color===2&&
      (o.radius===10||o.radius===14)&&(o.x-a)**2+(o.y-b)**2<(34+o.radius)**2))contacts.push(t)
    while(contacts.length&&contacts[0]<t-p.life)contacts.shift()
    const burst=contacts.length>=p.need&&health>p.holdHealth&&t-lastDamage>30?p.burst:0
    const allies=[],shots=[]
    for(const q of old){
      const m=Math.hypot(q.u,q.v)
      if(m<6)continue
      q.ax=q.x-x;q.ay=q.y-y
      q.cruise=Math.min(1,18/m)
      if(q.color===2)allies.push(q)
      else if(q.ax*q.u+q.ay*q.v<0)shots.push(q)
    }
    const risk=new Float64Array(9)
    for(const q of shots){
      const near=new Float64Array(9)
      let weight=q.radius===14?1.4:1
      const safe=34+q.radius+p.margin-3*burst
      let blocked=false
      for(let h=2;h<=p.horizon;h+=2){
        const c=coast[h],step=c+(h-c)*q.cruise
        const ax=q.ax+q.u*step,ay=q.ay+q.v*step
        if(!blocked&&p.block<1&&h<=14)for(const wing of allies){
          const j=c+(h-c)*wing.cruise
          const dx=ax-wing.ax-wing.u*j,dy=ay-wing.ay-wing.v*j
          if(dx*dx+dy*dy<20**2){
            blocked=true
            weight*=p.block
            break
          }
        }
        const fx=ax-ux*c,fy=ay-uy*c,move=speed*(h-2-coast[h-2])
        if(fx*fx+fy*fy>(move+safe+45)**2)continue
        for(let i=0;i<9;i++){
          const dir=dirs[i]
          const d2=((fx-dir.x*move)**2+(fy-dir.y*move)**2)/(safe*safe)
          if(d2<2)near[i]=Math.max(near[i],weight*(1-h/46)*(2-d2)/(.4+d2))
        }
      }
      for(let i=0;i<9;i++)risk[i]+=near[i]
    }
    const spin=Math.floor(t/p.turn)%2?1:-1
    const forward=burst+p.drive*clamp((r-p.gap)/135)+p.bias*trap-(t-lastDamage<20?.5:0)
    const slide=p.orbit*spin+p.cut*clamp((ny*x-nx*y)/400)
    const mx=nx*forward-ny*slide+p.follow*vx+p.hold*base.dx-p.wall*(x/edge)**3
    const my=ny*forward+nx*slide+p.follow*vy+p.hold*base.dy-p.wall*(y/edge)**3
    let best=-Infinity,pick
    for(let i=0;i<9;i++){
      const d=dirs[i],score=d.x*mx+d.y*my-risk[i]*p.danger
      if(score>best){best=score;pick=d}
    }
    return {...base,dx:pick.dx,dy:pick.dy}
  }
}
