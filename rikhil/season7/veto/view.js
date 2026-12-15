// The two frozen controllers expose different records. Read them directly,
// before any evaluator can attach health or other adjudication data.
import {createRipple} from '../ripple/index.js'
import {createSwell} from '../swell/index.js'
import {observe} from '../vtrace/index.js'
import {z} from '../builds.js'

export function instrument({build,veto},side,pilot){
  const edge=side*z/2,watch=observe(edge)
  let base,first,previous,cached
  const summit=f=>base=pilot(f)
  const ripple={...veto.ripple,collect:true},swell={...veto.swell,collect:true}
  const helm=createRipple({build,ripple},side,summit)
  const ribbon=createSwell({build,ripple,swell},side,helm)
  return f=>{
    if(!f?.alive)return {action:ribbon(f)}
    if(f.tick===previous)return cached
    previous=f.tick
    const action=ribbon(f),full=helm.pull(),delayed=ribbon.pull()
    const t=f.tick-(first??=f.tick),s=watch(f,t,base)
    const kind=delayed?.kind??(full?'full':null)
    if(!kind||!s)return cached={action,t}
    const {nx,ny}=s
    const inward=q=>(q.dx*nx+q.dy*ny)/(Math.hypot(q.dx,q.dy)||1)
    const radial=inward(action),dodge=inward(base)
    return cached={action,base,s,full,delayed,t,kind,radial,dodge,edge}
  }
}
