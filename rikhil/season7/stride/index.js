// Test whether the two-tick expert transfers through its movement rule
// or through less frequent updates. The real camera is never modified.
import {createSwell} from '../swell/index.js'

export function split(p,regular,half,side,create){
  const {part,phase=0}=p
  if(!['both','aim','motion','continuous'].includes(part)||![0,1].includes(phase))
    throw Error('Invalid Stride choice')
  const fast=create(regular,side)
  if(part==='continuous'){
    // Use the learned steering law on every frame, retaining the original
    // pilot's aim. No artificial delay or subsampling in this arm.
    const stable={...half.swell.stable,aim:0}
    return createSwell({...half,swell:{...half.swell,stable}},side,fast,true)
  }
  const slow=create(half,side)
  let first,last,advice,output,irregular=false
  return f=>{
    if(!f?.alive)return {}
    if(last===f.tick)return output
    if(last!==undefined&&last+1!==f.tick)irregular=true
    last=f.tick
    const full=fast(f)
    // Fall back permanently if delivery changes after the initial lock.
    if(irregular)return output=full
    const t=f.tick-(first??=f.tick)
    if(t%2===phase)advice=slow(f)
    if(!advice)return output=full
    if(part==='both')return output=advice
    const motion=part==='motion'?advice:full
    const aim=part==='aim'?advice:full
    return output={...aim,dx:motion.dx,dy:motion.dy}
  }
}
