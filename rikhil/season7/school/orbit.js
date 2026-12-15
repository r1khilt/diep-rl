// Preserve a single orbit handedness through all four corners. With
// delayed frames a repeated turn command can easily lose the speed race.
const clip=x=>Math.max(-1,Math.min(1,x))
const dirs=Array.from({length:8},(_,j)=>{
  const x=Math.cos(j*Math.PI/4),y=Math.sin(j*Math.PI/4)
  return {x,y,dx:Math.round(x)||0,dy:Math.round(y)||0}
})
export function orbit(edge,p){
  let sign
  return (s,a)=>{
    const {x,y,u,v,nx,ny,d,t}=s
    if(t<p.start||s.age>120)return a
    const X=x+u*9,Y=y+v*9
    if(!sign)sign=p.spin*(nx*Y-ny*X>0?1:-1)
    const away=clip((p.range-d)/125)
    const ex=X/edge,ey=Y/edge
    const r=Math.max(.1,(ex**4+ey**4)**.25)
    const radial=clip((p.radius-r)*5)
    const ux=ex**3/r**3,uy=ey**3/r**3
    const mx=p.center*radial*ux-sign*(uy*p.orbit-ny*p.sweep)-away*p.escape*nx
    const my=p.center*radial*uy+sign*(ux*p.orbit-nx*p.sweep)-away*p.escape*ny
    let best=-Infinity,choice
    for(const q of dirs){
      const ox=Math.abs(X+135*q.x),oy=Math.abs(Y+135*q.y)
      const wall=Math.max(0,Math.max(ox,oy)+45-edge)
      const val=q.x*(mx+p.trust*a.dx)+q.y*(my+p.trust*a.dy)-wall/49
      if(val>best){best=val;choice=q}
    }
    return {...a,dx:choice.dx,dy:choice.dy}
  }
}
