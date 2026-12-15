// Score where the Factory will be after a committed move. Use the wider
// camera to hold a rival near a horizontal or vertical sight line. Give
// cover credit only for a friendly minion between the two future positions.
const dirs=Array.from({length:8},(_,k)=>{
  const x=Math.round(Math.cos(k*Math.PI/4))||0,y=Math.round(Math.sin(k*Math.PI/4))||0
  const d=Math.hypot(x,y)
  return [x,y,x/d,y/d]
})
const clip=(x,r)=>Math.max(-r,Math.min(r,x))
export function move(p,s,base){
  const {x,y,u,v,a,b,vx,vy,speed,edge,group,t}=s
  const look=p.look,coast=9*(1-.9**look),thrust=speed*(look-2-9*(1-.9**(look-2)))
  const cx=clip(a+vx*look*p.forecast,edge),cy=clip(b+vy*look*p.forecast,edge)
  let best=-Infinity,choice
  for(const dir of dirs){
    const [, ,dx,dy]=dir
    const rx=x+u*coast+dx*thrust,ry=y+v*coast+dy*thrust
    const h=clip(rx,edge),k=clip(ry,edge)
    const gapX=cx-h,gapY=cy-k,d=Math.max(1,Math.hypot(gapX,gapY))
    const nx=gapX/d,ny=gapY/d
    const sight=Math.max(Math.abs(gapX)-1010,Math.abs(gapY)-590)
    const border=Math.max(Math.abs(rx),Math.abs(ry))
    const tangent=(dy*nx-dx*ny)*(Math.floor(t/p.turn)%2?1:-1)
    let cover=0
    if(p.cover)for(const q of group){
      const i=q.x+q.u*coast-h,j=q.y+q.v*coast-k
      const forward=i*nx+j*ny
      if(forward>0&&forward<d)cover+=1/(1+((i*ny-j*nx)/53)**2)
    }
    const score=p.trust*(dx*base.dx+dy*base.dy)+p.tangent*tangent+p.cover*cover
      -p.stay*Math.abs(d-p.range)/120-p.rim*Math.abs(sight)/120
      -p.corner*Math.max(0,border-edge+120)/120-p.out*Math.max(0,sight-26)/60
    if(score>best){best=score;choice=dir}
  }
  return {dx:choice[0],dy:choice[1]}
}
