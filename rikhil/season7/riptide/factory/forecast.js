import {z,accel} from '../../builds.js'
import {group,muzzle,rad,cruise} from '../../breakwater/fan.js'
import {dirs} from '../../breakwater/plan.js'

const choices=dirs.filter(q=>q.dx||q.dy)
const coast=Array.from({length:72},(_,t)=>9*(1-.9**t))
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const defaults={pace:5,dodge:7,stride:3,swap:63,weight:1,wiggle:0,lead:.8}
// Project plausible evasions of visible rounds. The camera cannot see
// the opponent's inputs. Approximate a Factory that wants a clear view
// and a wide orbit, but will change direction to avoid an incoming hit.
export function forecast(s,settings,cmd){
  const {body,vx,vy,x,y,u,v,ours,edge,t}=s
  const g=group[t%16]
  if(g<0||!body||body.x**2+body.y**2<165**2)return cmd
  const p={...defaults,...settings}
  const speed=10*accel(p.pace)
  const shots=[]
  for(const q of ours){
    if(!q.age)continue
    const length=Math.hypot(q.u,q.v)
    if(length<9)continue
    const px=body.x-q.ax,py=body.y-q.ay
    if(px*q.u+py*q.v<0||Math.abs(px*q.v-py*q.u)>length*285)continue
    const k=cruise/length
    shots.push({...q,k})
  }
  let a=body.x,b=body.y,dx=vx,dy=vy,h=0,last
  while(h<45){
    if(h>=2&&muzzle[g]+cruise*(h-2)+295*z*(1-.9**(h-2))>=Math.hypot(a-u,b-v))break
    if(h%p.stride===0){
      const rx=u*h-a,ry=v*h-b,d=Math.hypot(rx,ry)||1
      const drive=3*clip((d-820)/105),orbit=Math.floor((t+h)/p.swap)%2?-1.35:1.35
      const mx=(drive*rx-orbit*ry)/d-.4*((a+x)/edge)**3+.15*u/8
      const my=(drive*ry+orbit*rx)/d-.4*((b+y)/edge)**3+.15*v/8
      const costs=new Float64Array(8)
      for(const q of shots){
        const worst=new Float64Array(8)
        for(let j=3;j<=24;j+=3){
          const m=coast[h+j]+q.k*(h+j-coast[h+j])
          const cx=q.ax+q.u*m-a-coast[j]*dx,cy=q.ay+q.v*m-b-coast[j]*dy
          const step=speed*(j-2-coast[j-2])
          if(cx*cx+cy*cy>(step+97)**2)continue
          for(let i=0;i<8;i++){
            const opt=choices[i]
            const hit=((cx-opt.x*step)**2+(cy-opt.y*step)**2)/(46+q.r)**2
            if(hit<2.3)worst[i]=Math.max(worst[i],(2.3-hit)/(.26+hit)*(1-j/50))
          }
        }
        for(let i=0;i<8;i++)costs[i]+=worst[i]
      }
      let best=-Infinity,pick
      for(let i=0;i<8;i++){
        const dir=choices[i],xx=a+dx*8.5+speed*dir.x*16.5,yy=b+dy*8.5+speed*dir.y*16.5
        const value=mx*dir.x+my*dir.y+(dir===last ? .1 : 0)-p.dodge*costs[i]
          -Math.max(0,Math.abs(xx+x)-edge,Math.abs(yy+y)-edge)/43
          -1.2*Math.max(0,Math.abs(yy-v*(h+12))-545,Math.abs(xx-u*(h+12))-1000)/100
        if(value>best){best=value;pick=dir}
      }
      last=pick
    }
    dx=.9*dx+.1*speed*last.x
    dy=.9*dy+.1*speed*last.y
    a=clip(a+dx+x,edge)-x
    b=clip(b+dy+y,edge)-y
    h++
  }
  const tx=clip(x+body.x+vx*h*p.lead,edge)-x
  const ty=clip(y+body.y+vy*h*p.lead,edge)-y
  const line=Math.atan2(ty+p.weight*(b-ty)-v,tx+p.weight*(a-tx)-u)
  const wing=g*rad,base=Math.atan2(cmd.aimY*540,cmd.aimX*960)
  const sign=Math.sin(base-line)>0?1:-1
  const oscillation=p.wiggle*Math.sin(t*2.13)*(p.scale?clip((h-9)/17,1):1)
  const phi=line+wing*sign+oscillation
  return {...cmd,aimX:clip((Math.cos(phi)*518+u)/960),aimY:clip((Math.sin(phi)*518+v)/540)}
}
