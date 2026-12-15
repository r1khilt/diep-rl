import {survey} from '../sextile/observe.js'
import {accel} from '../builds.js'
const dirs=Array.from({length:8},(_,i)=>{
  const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4)
  return {x,y,dx:Math.round(x)||0,dy:Math.round(y)||0}
})
const coast=Array.from({length:40},(_,i)=>9*(1-.9**i))
const reach=coast.map((c,i)=>10*accel(0)*(i-c))
const sq=v=>v*v
// Rank eight headings by remaining lane clearance, accounting for motion
// before a new command can take effect. Long streams influence the chosen
// side without letting many overlapping tracks overwhelm pursuit.
export function lanes(){
  const see=survey()
  let prior={x:0,y:0}
  return (f,p,goal,base,edge)=>{
    const s=see(f)
    if(!goal||!p)return base
    const {x,y,u,v,row}=s
    const delay=s.regular?3:s.irregular?5:2
    const costs=new Float64Array(8),peak=new Float64Array(8)
    for(const b of row){
      if(b.count<2||b.r!==9&&b.r!==10)continue
      const bx=b.x-x,by=b.y-y
      if(bx*b.u+by*b.v>0||sq(bx)+sq(by)>620**2)continue
      const speed=Math.hypot(b.u,b.v)
      if(speed<6||speed>46)continue
      const ratio=Math.min(1,18/speed)
      peak.fill(0)
      for(let t=delay+2;t<=p.horizon;t+=2){
        const c=coast[t],flight=c+ratio*(t-c)
        const move=reach[t-delay],last=(reach[t]-move)*.75
        const X=bx+b.u*flight-u*c-prior.x*last,Y=by+b.v*flight-v*c-prior.y*last
        const radius=45+t*.45
        if(sq(X)+sq(Y)>sq(move+radius*1.9))continue
        for(let j=0;j<8;j++){
          const q=dirs[j],r=(sq(X-q.x*move)+sq(Y-q.y*move))/sq(radius)
          peak[j]=Math.max(peak[j],(1-t/42)/(1+r*r))
        }
      }
      for(let j=0;j<8;j++)costs[j]+=peak[j]
    }
    let best=-Infinity
    for(let i=0;i<8;i++){
      const q=dirs[i],border=Math.max(Math.abs(x+9*u+80*q.x),Math.abs(y+9*v+80*q.y))+30-edge
      const value=goal.x*q.x+goal.y*q.y-p.risk*Math.log1p(costs[i])-Math.max(0,border)/120
      if(value>best){best=value;prior=q}
    }
    return {...base,dx:prior.dx,dy:prior.dy}
  }
}
