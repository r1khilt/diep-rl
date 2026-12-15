// Keep a line between the opponent and the arena center. If the opponent
// turns along a wall, follow their lateral motion and close the escape
// route. The underlying pilot still handles dodging.
const clamp=(u,d=1)=>Math.min(d,Math.max(-d,u))
export function press(options,edge){
  const p={drive:1,cut:.55,follow:.08,gap:520,wall:175,free:.42,reset:26,blind:30,
    blindLead:.4,age:0,arc:0,minimum:.18,hit:.15,...options}
  let prev=1,damaged=-Infinity,lastSeen,trendX=0,trendY=0
  return (base,{f,t,x,y,vx,vy,body,last,group})=>{
    if(f.healthFraction<prev)damaged=t
    prev=f.healthFraction
    if(body){
      if(lastSeen===undefined||t-lastSeen>8)trendX=trendY=0
      trendX+=.13*(vx-trendX)
      trendY+=.13*(vy-trendY)
      lastSeen=t
    }
    const age=t-last.t
    if(age>p.blind||t<p.age||prev<p.minimum)return base
    const a=clamp(last.a+age*trendX*.5,edge),b=clamp(last.b+age*trendY*.5,edge)
    const rx=a-x,ry=b-y,d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const wall=Math.max(Math.abs(a),Math.abs(b))
    const trapped=Math.max(0,clamp((wall-edge+p.wall*1.6)/p.wall))
    const gain=(t-damaged<p.reset?p.hit:1)*(p.free+(1-p.free)*trapped)
    const forward=clamp((d-p.gap)/180)*p.drive
    const cut=p.cut*clamp((ny*a-nx*b)/350)+p.follow*(nx*trendY-ny*trendX)
    const mx=base.dx+gain*(nx*forward-ny*cut)
    const my=base.dy+gain*(ny*forward+nx*cut)
    const q=Math.atan2(my,mx)
    let aimX=base.aimX,aimY=base.aimY
    if(age||p.arc){
      const rotation=age?Math.atan2(ry+trendY*p.blindLead*18,rx+trendX*p.blindLead*18)+
        (Math.floor(t/8)%2?1:-1)*group*Math.PI/12*1.08:
        Math.atan2(aimY*540,aimX*960)+p.arc*trapped*(nx*trendY-ny*trendX)/d
      aimX=.55*Math.cos(rotation)
      aimY=.55*960/540*Math.sin(rotation)
    }
    return {...base,dx:Math.round(Math.cos(q)),dy:Math.round(Math.sin(q)),aimX,aimY}
  }
}
