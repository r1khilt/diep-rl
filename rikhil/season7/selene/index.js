import {observer,clip} from './watch.js'
import {group,features,bearing} from './menu.js'
import model from './model.json' with {type:'json'}

export function compile(net=model){
 const layers=net.layers.map(({w,b},i)=>{
   const matrix=Float64Array.from(w.flat()),out=new Float64Array(b.length)
   return x=>{
     let at=0
     for(let j=0;j<b.length;j++){
       let v=b[j]
       for(let k=0;k<x.length;k++)v+=matrix[at++]*x[k]
       out[j]=i===2?v:Math.tanh(v)
     }
     return out
   }
 })
 return x=>layers.reduce((v,run)=>run(v),x)
}
export function createSelene(config,side,pilot){
 const watch=observer(side),net=compile()
 const stats={active:0,changed:0,moved:0,flipped:0}
 let last,out,spin=1,until=-1
 return Object.assign(f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===last)return out
   last=f.tick
   const a=out=pilot(f),s=watch(f)
   if(!s?.active||!a.fire)return a
   stats.active++
   const g=group(s.t)
   if(g>=0&&!config.pass){
     const score=net(features(s,g)),start=config.direct?26:0
     let best=-Infinity,ix=6
     const sign=s.t%16>=8?1:-1
     for(let i=0;i<26;i++){
       const wing=i<13?-1:1
       const raw=config.straight?-((i%13-6)**2):score[start+i]
       const value=raw+(wing===sign?.002:0)+(config.fixed&&wing!==sign?-10:0)
       if(value>best){best=value;ix=i}
     }
     stats.flipped+=Number((ix<13?-1:1)!==sign&&g>0)
     const theta=bearing(s,g,ix)
     out={...a,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
     stats.changed++
   }
   if(config.pressure&&s.t>=until){
     spin=Math.sign(s.left-s.right+.32*spin)||1
     until=s.t+16
   }
   if(config.pressure){
     const danger=clip(s.center-s.volley,1)
     const forward=1.3*clip((s.d-280)/135)-.7*s.swarm
     const lateral=spin*(.4+1.55*Math.max(0,danger)+.8*(1-s.gap))
     const x=forward*s.nx-lateral*s.ny+.85*a.dx,y=forward*s.ny+lateral*s.nx+.85*a.dy
     const q=.39*Math.hypot(x,y)
     const dx=Math.abs(x)>q?Math.sign(x):0,dy=Math.abs(y)>q?Math.sign(y):0
     if(dx!==a.dx||dy!==a.dy){out={...out,dx,dy};stats.moved++}
   }
   return out
 },{stats})
}

export const equip=(pilot,selene={})=>({build:pilot.build,pilot,selene})
export function createSeleneAgent({build,pilot,selene},side,create){
 if(build?.tank!==42||build.stats?.join()!=='0,7,7,7,5,4,3,0'||
    pilot?.build?.tank!==42||pilot.build.stats.join()!==build.stats.join()||pilot.selene||
    !Number.isFinite(side)||side<=0||!selene||typeof selene!=='object'||Array.isArray(selene)||
    Object.entries(selene).some(([k,v])=>!['straight','fixed','direct','pressure','pass'].includes(k)||typeof v!=='boolean'))
    throw Error('Expected speed-five Spread Shot and Selene settings')
 return createSelene(selene,side,create(pilot,side))
}
