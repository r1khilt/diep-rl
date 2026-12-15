// Rotate into the camera's opponent axis. Reflections negate transverse
// components. Products of transverse components stay invariant.
export function vector(f,id){
 const [dist,hp,phase,u,w,v,z,a,b,inc,out,x,y,wall,cos,sin,prior,coast]=f.map(x=>x/60)
 const [r,t,risk,diff,same]=f.slice(18+5*(id-1),23+5*(id-1)).map(x=>x/60)
 const m=r-a,n=t-b
 const control=[r,m,t*b,t*w,t*z,t*y,t*sin,n*b,n*w,n*z,n*y,n*sin,r*u,r*v,r*a,
   same,same**2,r*r,t*t,risk,diff,Math.abs(diff),Math.max(0,diff),id===1?1:0,id===2?1:0]
 const state=[dist,hp-1,phase,u,v,w*z,a,b*w,b*z,inc,out,x,wall-1,cos,prior,coast]
 const features=[1,...control,...state]
 for(const k of [r,m,same-1,risk,diff])for(const q of state)features.push(k*q)
 return features
}
export function predict(net,f,id){
 const q=vector(f,id)
 let sum=0
 for(let j=0;j<q.length;j++)sum+=q[j]*net[j]
 return sum
}
export function decide(net,f,threshold=0){
 let best=threshold,move=0
 for(let i=1;i<=3;i++){
   const gain=predict(net,f,i)
   if(gain>best){best=gain;move=i}
 }
 return move
}
