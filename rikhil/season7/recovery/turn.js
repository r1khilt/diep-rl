// Distinguish a moving round with a train of smaller pellets from a
// transient radius during a destruction animation. Commit to an orbit
// when damaged, breaking short alternating movements along nearly the
// same incoming line. Reverse on an edge or after crossing the path.
export function turn(edge,p){
  let big=-Infinity,wake=-Infinity,until=-1,spin=0
  let previous,dx=0,dy=0
  return (t,x,y,f,body,objects,group,action)=>{
    for(const o of objects){
      if(o.sides!==1)continue
      if(o.radius===18)big=t
      if(o.radius===8)wake=t
    }
    if(!body)return
    const a=body.x,b=body.y,d=Math.max(1,Math.hypot(a,b))
    if(previous&&t-previous.t<8){
      const h=t-previous.t
      dx=.35*dx+.65*(x+a-previous.x)/h
      dy=.35*dy+.65*(y+b-previous.y)/h
    }else dx=dy=0
    previous={x:x+a,y:y+b,t}
    if(t-Math.min(big,wake)>65||f.healthFraction>p.health||t<(p.wait??0)||d<(p.minRange??0))return
    if(t>=until){
      const inward=(x*b-y*a)/d
      spin=spin?-spin:Math.sign(inward)||1
      until=t+p.turn
    }
    const drive=Math.max(-1,Math.min(1,(d-p.gap)/110))
    const mx=(drive*a-spin*b*p.orbit)/d-p.wall*(x/edge)**3
    const my=(drive*b+spin*a*p.orbit)/d-p.wall*(y/edge)**3
    const r=Math.max(.01,Math.hypot(mx,my))
    const move={...action,dx:Math.round(mx/r),dy:Math.round(my/r)}
    if(!p.aim)return move
    const h=4+p.lead*Math.max(0,(d-140)/18)
    const angle=Math.atan2(b+dy*h,a+dx*h)+spin*group*Math.PI/12
    return {...move,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
  }
}
