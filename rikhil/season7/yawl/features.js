export function features(b,h,axis){
 const v=axis?b.v:b.u,a=axis?b.ay:b.ax,x=axis?b.y:b.x
 const u=axis?b.u:b.v
 return [v,a,v*Math.abs(v)/6,v*h/30,a*h/30,x/600,v*Math.abs(u)/6,v*x*x/360000]
}
