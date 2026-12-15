// A high-level actor running above the frame-by-frame controller. Angle,
// velocity and wall features are relative to the pilot's own viewing axis.
import {layout,workspace,forward,choose} from '../season4/net.js'
import {context} from './context.js'
const cap=x=>Math.min(2,Math.max(-2,x))
export const actionGroups=[10,7]
export const policyLayout=(hidden=32,version=1)=>version===2?layout(68,hidden,22,[12,10]):layout(42,hidden,17,actionGroups)
export function features(o,version=1){
  const {x,y,nx,ny,vx,vy,ux,uy,d,t,edge,bullets,allies,f,seen,scale}=o
  let big=0,swarm=0,small=0,near=0,pressure=0,side=0,forward=0,nearest=1000
  let own=0,guard=0,attack=0,front=0,lead=0,lateral=0
  for(const b of bullets){
    const a=b[0]-x,c=b[1]-y,r=b[2]
    if(r>20)big++
    else if(b[3]===3)swarm++
    else small++
    const h=Math.hypot(a,c)
    if(h<nearest)nearest=h
    if(h>480)continue
    const w=1-h/480
    if(h<200)near++
    pressure+=w
    side+=w*(c*nx-a*ny)/(h+1)
    forward+=w*(a*nx+c*ny)/(h+1)
  }
  for(const b of allies){
    const a=b.x*scale,c=b.y*scale
    own++
    const h=Math.hypot(a-nx*d,c-ny*d)
    if(h<200)attack++
    if(a*a+c*c<200**2)guard++
    if(h<d)front++
    lead+=(nx*a+ny*c)/500
    lateral+=(nx*c-ny*a)/500
  }
  const ex=x+nx*d,ey=y+ny*d
  return [
    (d-420)/350,seen?1:0,f.healthFraction*2-1,Math.exp(-t/18),
    Math.exp(-t/100),Math.min(1,t/500),
    (nx*vx+ny*vy)/10,(nx*vy-ny*vx)/10,(nx*ux+ny*uy)/10,(nx*uy-ny*ux)/10,
    Math.hypot(vx,vy)/10,Math.hypot(ux,uy)/10,
    (nx*x+ny*y)/edge,(nx*y-ny*x)/edge,
    Math.max(Math.abs(x),Math.abs(y))/edge,Math.max(Math.abs(ex),Math.abs(ey))/edge,
    (Math.abs(nx)*(edge-Math.abs(ex))+Math.abs(ny)*(edge-Math.abs(ey)))/edge,
    Math.cos(Math.atan2(ny,nx)*4),Math.sin(Math.atan2(ny,nx)*4),
    big/2,swarm/4,small/15,near/3,pressure/4,side/2,forward/3,
    nearest/400,own/8,guard/4,attack/4,front/6,lead/(own||1),lateral/(own||1),
    o.heavy,o.drone,o.spray,o.damage,o.miss,o.turn,o.spin,o.lastMove/9,o.lastAim/6,...(version===2?context(o):[])
  ].map(cap)
}
export function controller(brain){
  const L=policyLayout(brain.hidden,brain.version),w=workspace(L)
  if(L.size!==brain.weights.length)throw Error('Invalid tactics network')
  const theta=brain.weights instanceof Float32Array?brain.weights:Float32Array.from(brain.weights)
  let seed=brain.explore,report,move=0,aim=0,next=0
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  return {
    act(o){
      if(o.t>=next){
        const x=features({...o,lastMove:move,lastAim:aim},brain.version)
        const value=forward(L,theta,x,0,w)
        const {code,logp}=choose(L,w,brain.explore!==undefined?random:undefined)
        move=code%L.groups[0]
        aim=Math.floor(code/L.groups[0])
        if(brain.explore!==undefined)report={x,value,code,logp}
        next=o.t+(brain.stride||10)
      }
      return {move,aim}
    },
    pull(){const out=report;report=undefined;return out}
  }
}
// Direction is relative to the rival. A move changes the desired vector,
// while the short horizon planner can still deflect around hazards.
export const moves=[
  null,[-2.7,0,.25,1.6],[2.8,0,1.35,.6],[-.7,2.8,.25,1.2],[-.7,-2.8,.25,1.2],
  [1.7,2,.85,.85],[1.7,-2,.85,.85],[-1.85,1.65,.15,.95],[-1.85,-1.65,.15,.95],
  [0,0,0,2.4],[-3.6,1.2,0,.42],[-3.6,-1.2,0,.42]
]
