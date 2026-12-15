// Keep a running lead around the arena when a spread volley is visible.
// Commit to the currently safer orientation. A curved lead point keeps
// the tank turning before reaching a wall or a corner.
export function race(edge,p){
  const radius=Math.min(edge*p.band,810)
  let spin,anchor
  return (x,y,u,v,body,scale,t,ordinary)=>{
    if(!body&&(!spin||t-anchor>75))return ordinary
    if(body){
      anchor=t
      spin??=Math.sign(y*body.x-x*body.y)||p.spin||1
    }
    const a=Math.atan2(y,x)
    const theta=a+spin*p.arc
    let mx=radius*Math.cos(theta)-x-u*p.drag,my=radius*Math.sin(theta)-y-v*p.drag
    if(body){
      const d=Math.max(1,Math.hypot(body.x,body.y))
      const flee=Math.max(0,p.clear-d*scale)
      mx-=body.x*flee/d
      my-=body.y*flee/d
    }
    const h=Math.max(1,Math.hypot(mx,my))
    mx=mx/h+p.mix*ordinary.dx
    my=my/h+p.mix*ordinary.dy
    const m=Math.max(.01,Math.hypot(mx,my))
    return {dx:Math.round(mx/m),dy:Math.round(my/m)}
  }
}
