// Coordinates relative to the visible rival. The central direction is
// unknown. Chord length and midpoint radius are invariant under rotation.
export function signature(row){
 if(row.length!==4)return 0
 const [x,y,u,v]=row
 const chord=Math.hypot(x-u,y-v),mid=Math.hypot(x+u,y+v)/2
 if(Math.abs(Math.hypot(x,y)-Math.hypot(u,v))>14)return 0
 if(chord>=45&&chord<=59&&mid>=60&&mid<=72)return 1
 if(chord>=72&&chord<=88&&mid>=31&&mid<=50)return 2
 return 0
}
export function observe(f,inward=false){
 const b=f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
 if(!b)return []
 const row=[]
 for(const q of f.entities){
   if(q.self||q.color!==15||q.radius!==14||q.sides!==1)continue
   const x=q.x-b.x,y=q.y-b.y
   if(x*x+y*y<=100**2)row.push(x,y)
 }
 if(inward&&row.length===4){
   const dx=row[0]+row[2],dy=row[1]+row[3]
   if(dx*b.x+dy*b.y>=-.45*Math.hypot(dx,dy)*Math.hypot(b.x,b.y))return []
 }
 return row
}
export function detector(cfg){
 let narrow=-Infinity,wide=-Infinity,count=0
 return (t,row)=>{
  const group=signature(row)
  if(group===1&&t-narrow>=5){
    count=t-narrow>cfg.span?1:count+1
    narrow=t
  }
  if(group===2)wide=t
  return !cfg.inward&&count>=cfg.count||cfg.pair&&t-Math.min(narrow,wide)<=cfg.span
 }
}
