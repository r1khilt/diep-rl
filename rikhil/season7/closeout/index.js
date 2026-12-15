import {camera,dirs} from '../helixmove/sense.js'
import {accel,z} from '../builds.js'
const cruise=41*z,run=10*accel(0)
const coast=Array.from({length:31},(_,i)=>9*(1-.9**i))
const dot=(a,b,c,d)=>a*c+b*d
export function cadence(){
 let latest=-Infinity,cycle=16,prior
 return s=>{
   if(prior&&prior.t===s.t-1){
     const x=prior.x+prior.rx,y=prior.y+prior.ry
     if(s.row.some(q=>q.foe&&q.r===14&&Math.abs(Math.hypot(q.x-x,q.y-y)-65)<3)){
       const dt=s.t-latest
       if(dt>=14&&dt<=18)cycle=dt
       latest=s.t
     }
   }
   prior=s
   if(s.t-latest<=34)return (s.t-latest)%cycle
 }
}
export function channels(s){
 const own=[],foes=[]
 for(const q of s.row){
   if(q.u===undefined)continue
   const x=q.x-s.x,y=q.y-s.y
   if(q.foe?x*q.u+y*q.v>=0:q.u*s.nx+q.v*s.ny<9)continue
   const row={x,y,u:q.u,v:q.v,r:q.r,k:cruise/Math.hypot(q.u,q.v),hp:q.r===14?1:.6}
   ;(q.foe?foes:own).push(row)
 }
 const cost=new Float64Array(9)
 let cover=0,shield=0,danger=0
 for(const q of foes)q.risk=new Float64Array(9)
 for(let h=1;h<=23;h++){
   const c=coast[h],reach=h<=2?0:run*(h-2-coast[h-2])
   for(const q of own){
     const k=c+q.k*(h-c)
     q.a=q.x+q.u*k;q.b=q.y+q.v*k
     const dx=q.a-s.rx-s.vx*c,dy=q.b-s.ry-s.vy*c
     q.cover=Math.max(q.cover||0,q.hp*(1-(dx*dx+dy*dy)/100**2)*(1-h/32))
   }
   for(const q of foes){
     if(q.hp<=0)continue
     const k=c+q.k*(h-c),x=q.x+q.u*k,y=q.y+q.v*k
     for(const p of own){
       if(p.hp<=0||q.hp<=0)continue
       if((p.a-x)**2+(p.b-y)**2>(q.r+p.r)**2)continue
       const paid=Math.min(q.hp,p.hp)
       q.hp-=paid;p.hp-=paid
       shield+=paid
     }
     const ax=x-s.ux*c,ay=y-s.uy*c
     if(ax*ax+ay*ay>(reach+116)**2)continue
     const mass=(q.hp+.07)*(1-h/42)
     danger=Math.max(danger,mass*(1-(ax*ax+ay*ay)/105**2))
     for(let i=0;i<9;i++){
       const a=dirs[i]
       const r=((ax-a.u*reach)**2+(ay-a.v*reach)**2)/(q.r+51)**2
       if(r<2)q.risk[i]=Math.max(q.risk[i],mass*(2-r)/(.55+r))
     }
   }
 }
 for(const q of foes)for(let i=0;i<9;i++)cost[i]+=q.risk[i]
 for(const q of own)cover+=q.cover
 return {cost,cover,shield,danger}
}
export function createCloseout(weights,side,base){
 const policy=weights.closeout,watch=camera(),phase=cadence()
 let first,last,cmd,changes=0,windows=0,near=0,locked=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return cmd
   last=f.tick
   const t=f.tick-(first??=f.tick),s=watch(f,t),a=base(f)
   cmd=a
   if(!s)return a
   const p=policy.safe&&s.hp<policy.cut?policy.safe:policy
   const h=phase(s)
   if(h===undefined||t<(p.warm??60))return a
   locked++
   if(s.d<300)near++
   if(s.d<(p.gap??245)||s.d>660)return a
   const {cost,cover,shield,danger}=channels(s)
   const clock=(h+(p.offset??0))%16
   const open=clock>=(p.from??3)&&clock<=(p.to??12)
   if(!p.free&&!open)return a
   const credit=cover+.35*shield-danger
   if(!p.any&&credit<(p.credit??.2))return a
   windows++
   const lateral=(p.slide??.4)*Math.sign(s.vy*s.nx-s.vx*s.ny)
   const radial=p.radial??1
   const ux=radial*s.nx-lateral*s.ny,uy=radial*s.ny+lateral*s.nx
   const score=(d,i)=>dot(d.u,d.v,ux,uy)+(p.hold??.28)*dot(d.u,d.v,a.dx,a.dy)-(p.avoid??3)*cost[i]
   let best=-Infinity,pick
   for(let i=0;i<9;i++){
     const value=score(dirs[i],i)
     if(value>best){best=value;pick=dirs[i]}
   }
   if(pick.dx===a.dx&&pick.dy===a.dy)return a
   changes++
   return cmd={...a,dx:pick.dx,dy:pick.dy}
 }
 act.sample=()=>({changes,windows,near,locked})
 return act
}
