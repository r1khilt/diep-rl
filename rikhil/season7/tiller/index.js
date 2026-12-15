// Tiller learns a sequence of short responses to Factory formations.
// The controller sees only a rounded local camera and its own recent commands.
import {aim,watch,defaults} from '../bastion/index.js'
import {lagFilter,slots} from '../drift/filter.js'
import {z,accel} from '../builds.js'
import {WIDTH,FEATURES,DIM,OBJECTS} from '../memory/observe.js'
import {compile,sample} from '../memory/network.js'
export const actions=['Pilot','Cover','Press','Shield','Left','Right','Disengage','Chase','Expose','Clear','Cross']
const clip=(v,b=2)=>Math.max(-b,Math.min(b,v))
const norm=Math.hypot
const dirs=Array.from({length:9},(_,j)=>{
  const dx=j%3-1,dy=Math.floor(j/3)-1,n=norm(dx,dy)||1
  return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:48},(_,i)=>9*(1-.9**i))
const speed=10*accel(0)
// preferred distance, crossing cost, screen cost, pilot agreement, flank bias
const motion=[
  null,[170,2.7,.6,.8,0],[30,.6,.15,.25,0],[270,3.4,-.4,.6,0],
  [125,1.4,1,.35,1.6],[125,1.4,1,.35,-1.6],[470,2.8,.1,.36,0],
  [65,.6,.7,.24,0],[95,1.6,2.3,.22,0],null,null
]
function steering(s,base,edge,delay,mode){
  const [gap,danger,screen,trust,flank]=mode
  const {x,y,u,v,a,b,vx,vy,nx,ny,units}=s
  const risks=new Float64Array(9),cover=new Float64Array(9)
  const h=19
  const px=x+coast[h]*u,py=y+coast[h]*v
  const R=speed*(h-delay-coast[h-delay])
  const tx=clip(a+vx*11,edge),ty=clip(b+vy*11,edge)
  for(const q of units){
    const ux=q.x-px+q.u*9,uy=q.y-py+q.v*9
    if(ux*ux+uy*uy>760**2)continue
    for(let j=0;j<9;j++){
      const dir=dirs[j],dx=dir.x*R,dy=dir.y*R
      const ax=tx-px-dx,ay=ty-py-dy,bx=ux-dx,by=uy-dy
      const d=norm(ax,ay)||1,along=(ax*bx+ay*by)/d,across=(ax*by-ay*bx)/d
      // Penalize proximity and lanes blocked by enemy minions separately.
      risks[j]+=1/(1+(bx*bx+by*by)/10500)
      if(along>0&&along<d)cover[j]+=1/(1+across*across/1800)
    }
  }
  let best=-Infinity,choice
  for(let j=0;j<9;j++){
    const q=dirs[j],X=px+R*q.x,Y=py+R*q.y
    let value=-Math.abs(norm(tx-X,ty-Y)-gap)/88+flank*(nx*q.y-ny*q.x)
    value+=trust*(q.x*base.dx+q.y*base.dy)-danger*risks[j]-screen*cover[j]
    value-=Math.max(0,Math.max(Math.abs(X),Math.abs(Y))+52-edge)/32
    if(value>best){best=value;choice=q}
  }
  return {...base,dx:choice.dx,dy:choice.dy}
}
const times={
  7:{...defaults,lead:.8,focus:0,glide:.22},
  8:{...defaults,lead:.52,focus:.2,glide:.42},
  9:{...defaults,lead:.72,focus:1.15,cross:1.2,priority:.56},
  10:{...defaults,lead:.75,focus:.45,cross:2.5}
}
export function adjust(code,s,l,base,edge){
  if(!code)return base
  const {c}=l
  const fixed=c.half?(c.offset===2?2:4):c.jitter?l.mean:2
  const delay=Math.min(14,Math.round(fixed))
  const act=motion[code]?steering(s,base,edge,delay,motion[code]):base
  if(code<7)return act
  const slot=slots(l,{fixed,sharp:1,width:c.jitter?1.5:.85,center:1.24})[0]
  if(!slot)return act
  const theta=aim({...s,sync:{group:slot.g,skip:0,delay:slot.h}},times[code],edge)
  return {...act,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
}

// Rotate observations into the axis joining the two bodies. Each minion
// receives a token with causal motion, crossing and screen features.
export function encode(s,l,f,pilot,edge,last,damage){
  const {nx,ny,u,v,x,y,d,t,vx,vy,sync,units,pellets}=s
  const fwd=(x,y)=>x*nx+y*ny,side=(x,y)=>y*nx-x*ny
  const objects=[],hud=f.healthFraction
  let nearest=1000,closing=0,obstruction=0,danger=0
  for(const q of units){
    const a=q.x-x,b=q.y-y,dx=q.u-u,dy=q.v-v
    const r=Math.max(1,norm(a,b)),along=fwd(a,b),across=side(a,b)
    const h=clip(-(a*dx+b*dy)/(dx*dx+dy*dy+1),25)
    const future=Math.max(0,h)
    const dist=norm(a+dx*future,b+dy*future),block=+(along>=0&&along<=d)
    const approach=-(a*dx+b*dy)/r
    nearest=Math.min(nearest,r)
    closing=Math.max(closing,approach)
    danger+=Math.max(0,1-dist/195)
    obstruction+=block/(1+across**2/1700)
    objects.push({r,v:[1,along/470,across/320,r/470,fwd(dx,dy)/12,side(dx,dy)/12,
      fwd(q.u,q.v)/12,side(q.u,q.v)/12,h/25,dist/275,approach/14,block,
      (along-d)/400,norm(along-d,across)/430,+!!q.known,Math.min(1,140/r)]})
  }
  const angle=Math.atan2(pilot.aimY*540,pilot.aimX*960)
  const vector=[
    (d-380)/310,s.age/12,hud,damage*4,Math.min(1,t/550),
    fwd(u,v)/7,side(u,v)/7,fwd(vx,vy)/7,side(vx,vy)/7,
    fwd(x,y)/edge,side(x,y)/edge,(edge-Math.max(Math.abs(x),Math.abs(y)))/400,
    (edge-Math.max(Math.abs(s.a),Math.abs(s.b)))/400,
    fwd(pilot.dx,pilot.dy),side(pilot.dx,pilot.dy),
    fwd(Math.cos(angle),Math.sin(angle)),side(Math.cos(angle),Math.sin(angle)),
    units.length/6,pellets.length/20,nearest/380,closing/12,obstruction/2,danger/3,
    +sync.broken,+l.c.half,l.mean/7,(l.dt-1)/3,sync.group/5,l.matches/20
  ]
  for(let i=0;i<actions.length;i++)vector.push(+(last===i))
  if(vector.length!==FEATURES)throw Error('Wrong Tiller state shape')
  const out=new Float32Array(WIDTH)
  out.set(vector.map(v=>clip(v)))
  for(const [j,{v}] of objects.sort((a,b)=>a.r-b.r).slice(0,OBJECTS).entries()){
    if(v.length!==DIM)throw Error('Wrong Tiller token shape')
    out.set(v.map(x=>clip(x)),FEATURES+j*DIM)
  }
  if(!out.every(Number.isFinite))throw Error('Invalid Tiller observation')
  return out
}
export function makeTiller(config,side,base,random,onDecision){
  const {stride=40,constant,network}=config
  if(!Number.isInteger(stride)||stride<4||stride>300)throw RangeError('Invalid tactical interval')
  if((constant===undefined)===(network===undefined))throw Error('Choose a fixed tactic or a learned policy')
  if(constant!==undefined&&(!Number.isInteger(constant)||!actions[constant]))throw RangeError('Invalid fixed tactic')
  const look=watch(),lag=lagFilter(),edge=side*z/2,forward=network&&compile(network)
  let last,out,code=0,due=0,health=1,heat=0,visits=0,changes=0
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return out
    last=f.tick
    const a=base(f),l=lag.observe(f),s=look(f)
    heat=heat*.94**l.dt+Math.max(0,health-f.healthFraction)
    health=f.healthFraction
    const apply=q=>out=lag.remember(l,q)
    if(!s||s.age>16||!a.fire)return apply(a)
    if(s.t>=due){
      if(s.age>5)return apply(a)
      const features=encode(s,l,f,a,edge,visits?code:-1,heat)
      const values=forward?.(features)
      const pick=values?sample(values.logits,random):{code:constant}
      code=pick.code
      onDecision?.({features,code,logp:pick.logp??0,value:values?.value??0,t:s.t})
      visits++
      due=s.t+stride
    }
    const next=adjust(code,s,l,a,edge)
    if(next!==a)changes++
    return apply(next)
  }
  act.sample=()=>({visits,code,changes})
  return act
}
