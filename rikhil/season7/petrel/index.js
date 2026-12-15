import {align} from './align.js'
import {createLuff} from '../luff/index.js'
import {createArc} from '../spindle/rock/index.js'
import {fan} from '../prismarc/index.js'
import {createKittiwake} from '../kittiwake/index.js'
import {timing} from '../tidepool/index.js'
import frozen from '../kittiwake/strict.json' with {type:'json'}
export const initial={guard:true,min:4,margin:.035}
export function permit(cfg,half,vec){
 const count=vec[2]
 if(count<cfg.min)return false
 const a=vec.slice(12,24)
 const mean=i=>(a[i-1]+a[i]+a[i+1])/(3*count)
 if(half)return Math.max(mean(2),mean(4))>Math.max(mean(7),mean(10))+cfg.margin
 return mean(6)>Math.max(mean(2),mean(10))+cfg.margin
}
// Reassemble the published stack. Every internal layer receives exactly
// the same input and inner proposal it would see without this wrapper.
export function createPetrel(v,side,create,config=initial){
 const {luff,...inner}=v.pilot
 if(v.build.tank!==42||v.build.stats.join()!=='0,7,7,7,5,4,3,0'||!luff.preserveMirror||
    inner.ballast.pilot.prismarc.rules.half!=='Gyrehalf'||!v.arc)throw Error('Expected Vortex')
 const late=createLuff(luff,side,create(inner,side),5)
 const base=createArc(v.arc,side,late)
 const mirror=fan(),timer=config.guard?timing():null
 let raw,last,out,half=true,gyre=false
 const phase=config.align?align(config,side):null
 const kit=createKittiwake(config.drift?{...frozen,drift:true}:frozen,side,f=>raw=base(f))
 const stats={changes:0,first:null,offers:0,veto:0,protected:0,arc:false,mirror:false,luff:null}
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   if(last!==undefined&&f.tick-last!==2)half=false
   last=f.tick
   if(phase&&!half){
     out=base(f)
     return out
   }
   if(!gyre&&mirror(f))gyre=true
   timer?.observe(f)
   let alt
   if(phase){
    phase.observe(f)
    raw=base(f)
    alt=phase.propose(raw)
    stats.offset=phase.offset()
   }else alt=kit(f)
   const code=late.sample().code
   stats.luff=code;stats.arc=!!base.usage();stats.mirror=gyre
   out=raw
   if(alt!==raw){
    stats.offers++
    if(gyre||stats.arc||(code>0&&!(phase&&phase.offset()>=config.allowLateFrom)))stats.protected++
    else if(config.guard&&!permit(config,half,timer.vec()))stats.veto++
    else{
     stats.changes++;stats.first??=f.tick
     out=alt
    }
   }
   phase?.remember(out)
   timer?.remember(f,out)
   return out
 }
 act.report=()=>stats
 return act
}
