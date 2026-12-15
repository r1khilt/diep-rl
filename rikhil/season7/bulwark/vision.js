// Opening camera features. These deliberately exclude the public side,
// frame timestamps, random seed and any simulator flags.
export const names=['shapes','near','lane','block','front','range','dx','dy','steep','visible','packed']
export function vision(f){
  const shapes=f.entities.filter(o=>!o.self&&o.color>=8&&o.color<=11&&o.sides>=3)
  const body=f.entities.find(o=>!o.self&&o.color===15&&o.sides===4&&o.radius===31)
  let near=0,lane=0,block=0,front=0
  const x=body?.x??0,y=body?.y??0,d=Math.max(1,Math.hypot(x,y))
  for(const o of shapes){
    if(o.x**2+o.y**2<360**2)near++
    const along=(x*o.x+y*o.y)/d,across=Math.abs(x*o.y-y*o.x)/d
    if(along<=0||along>=d)continue
    if(across<o.radius+145)lane++
    if(across<o.radius+35)block++
    if(across<o.radius+90&&along<320)front++
  }
  return [shapes.length,near,lane,block,front,body?Math.round(d):-1,
    Math.abs(x),Math.abs(y),Math.round(100*Math.abs(y)/d),Number(!!body),Math.min(4,near)+block]
}
