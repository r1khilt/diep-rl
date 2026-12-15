// Irregular delivery can turn the staggered fan into badly timed swings.
// Pick the most likely release when the new command will still be held.
const clip=(x,r=1)=>Math.max(-r,Math.min(x,r))
const groups=[0,3,6,8,11,14]
export function pursuit(p,state,a){
 const {x,y,ux,uy,rx,ry,d,last,t,edge,step}=state
 const eta=p.delay+step*.5
 const phase=((t+eta-2)%16+16)%16
 let group=0,dist=8
 for(let i=0;i<6;i++){
   const diff=Math.abs(phase-groups[i]),cost=Math.min(diff,16-diff)
   if(cost<dist){group=i;dist=cost}
 }
 const ahead=Math.min(32,Math.max(0,d-120)/18*p.lead+p.extra)
 const dx=clip(x+rx+last.u*ahead,edge)-x-ux*p.drift
 const dy=clip(y+ry+last.v*ahead,edge)-y-uy*p.drift
 const sign=(Math.floor(t/8)%2?1:-1)
 const theta=Math.atan2(dy,dx)+sign*group*Math.PI/12*p.stack
 const aimX=.55*Math.cos(theta),aimY=.55*960/540*Math.sin(theta)
 const weave=Math.floor(t/p.turn)%2===0?1:-1
 const driveX=clip((rx+last.u*p.look)/240)*p.close+weave*p.weave
 const driveY=clip((ry-Math.sign(ry)*p.gap)/100)*p.vertical
 const mx=driveX+p.base*a.dx-p.wall*(x/edge)**5
 const my=driveY+p.base*a.dy-p.wall*(y/edge)**5
 const angle=Math.round(Math.atan2(my,mx)*4/Math.PI)*Math.PI/4
 return {...a,aimX,aimY,dx:Math.round(Math.cos(angle))||0,dy:Math.round(Math.sin(angle))||0}
}
