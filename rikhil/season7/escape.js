// Receding horizon movement for visible, fast-closing opponents. Compare
// straight paths and bends using a coarse drag model. Only the first
// direction is used. Replan on the next few camera frames.
const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4)),dy=Math.round(Math.sin(i*Math.PI/4)),n=Math.hypot(dx,dy)
  return [dx,dy,dx/n,dy/n]
})
const step=5,drag=.9**step,coast=9*(1-drag)
export function escapePlanner(edge,drive){
  const speed=drive*10,border=edge-6,limit=x=>Math.max(-border,Math.min(border,x))
  let last=null,chosen=0
  return (tick,p,x,y,ux,uy,tx,ty,vx,vy)=>{
    if(last!==null&&tick-last<4)return dirs[chosen]
    last=tick
    const pace=Math.max(p.pace??11.1,Math.min(16,Math.hypot(vx,vy)))
    const ahead=p.ahead??5
    let best=-Infinity
    for(let k=0;k<8;k++)for(const turn of [-2,-1,0,1,2]){
      let a=x,b=y,c=tx,d=ty,u=ux,v=uy,s=vx,t=vy
      let score=0
      for(let j=0;j<20;j++){
        const dir=dirs[j<(p.round??7)?k:(8+k+turn)%8]
        const mx=dir[2]*speed,my=dir[3]*speed
        const ax=a-c+u*ahead,ay=b-d+v*ahead
        const n=pace/Math.max(1,Math.hypot(ax,ay))
        const cx=ax*n,cy=ay*n
        a=limit(a+coast*u+(step-coast)*mx)
        b=limit(b+coast*v+(step-coast)*my)
        c=limit(c+coast*s+(step-coast)*cx)
        d=limit(d+coast*t+(step-coast)*cy)
        u=drag*u+(1-drag)*mx;v=drag*v+(1-drag)*my
        s=drag*s+(1-drag)*cx;t=drag*t+(1-drag)*cy
        const gap=Math.hypot(c-a,d-b)
        score+=(1-j*.023)*Math.min(gap,620)
        if(gap<74){score-=(20-j)*430;break}
      }
      if(score>best){chosen=k;best=score}
    }
    return dirs[chosen]
  }
}
