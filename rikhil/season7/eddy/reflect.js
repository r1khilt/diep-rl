// Mirroring the fan center about one of its two outgoing rays leaves
// that ray unchanged. Score the spare ray against projected crossings.
export function reflect(s,a,p,g,h,x,y){
 if(!g)return a
 const phi=Math.atan2(y,x),raw=Math.atan2(a.aimY*540,a.aimX*960)
 const off=g*Math.PI/12,sign=Math.sin(phi-raw)>0?1:-1
 const held=raw+sign*off
 if(Math.cos(phi-held)<Math.cos((p.radius??62)/Math.max(120,s.d)))return a
 const spare=raw-sign*off,other=raw+sign*3*off
 let score=0
 for(const q of s.units){
  let X=q.x-s.x-s.u*(h-1),Y=q.y-s.y-s.v*(h-1)
  const eta=h+Math.max(0,Math.hypot(X,Y)-140)/18
  X+=q.u*eta;Y+=q.v*eta
  const angle=Math.atan2(Y,X),d=Math.hypot(X,Y)
  const value=r=>Math.exp((Math.cos(r-angle)-1)*(d/35)**2)
  score+=value(other)-value(spare)
 }
 if(p.invert)score=-score
 if(score<(p.threshold??.15))return a
 const next=raw+2*sign*off
 return {...a,aimX:.55*Math.cos(next),aimY:.55*960/540*Math.sin(next)}
}
