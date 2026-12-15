// In a single stream the two sizes leave the tank almost together.
// A fan emits pairs of the smaller size on opposite sides of its aim.
// Never use the opponent label. The only coordinates here are relative
// to the visible body, so a moving camera and skipped frames are fine.
export function pattern(offset=false){
  let fan=false,narrow=false
  return f=>{
    if(fan)return false
    const body=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
    if(body){
      const small=[],big=[]
      for(const q of f.entities){
        if(q.self||q.sides!==1||q.color!==15||q.radius!==10&&q.radius!==14)continue
        const x=q.x-body.x,y=q.y-body.y,r=Math.hypot(x,y)
        if(r<32||r>150)continue
        const group=q.radius===10?small:big
        if(q.radius===10&&small.some(p=>Math.abs(r-p.r)<24&&(x-p.x)**2+(y-p.y)**2>19**2)){
          fan=true
          return false
        }
        group.push({x,y,r})
      }
      // A new small circle should be slightly ahead of its companion.
      // Comparing range as well as separation excludes a preceding wave.
      if(small.some(p=>big.some(q=>(q.x-p.x)**2+(q.y-p.y)**2<42**2&&
         (!offset||p.r-q.r>4&&p.r-q.r<22))))narrow=true
    }
    return narrow
  }
}
