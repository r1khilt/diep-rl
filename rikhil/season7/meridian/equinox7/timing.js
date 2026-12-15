// Reuse Helios' forecast weights and trajectory service at the selected
// projectile speed. Keep the same speed-seven build underneath.
import {shared} from '../../kepler/index.js'
import {createAster} from '../../aster/index.js'
import {createAim,menu} from '../../lyra/aim.js'
import {padding} from '../../aster/trajectory.js'
export function retime(base,side,b,pair,variant='Blend'){
 const provider=shared(side)
 const shell={build:b,pilot:{build:b,pilot:{build:b},vega:pair},aster:{mode:'aim'}}
 const lead=createAster(shell,side,()=>base,provider)
 if(variant==='Aster')return lead
 return createAim(lead,side,menu[variant],pair.even,null,{level:7,pad:padding,gaps:true,forecasts:provider})
}
