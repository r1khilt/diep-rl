import {guided} from './motion.js'
import {createRay} from './index.js'
import net from './motion.json' with {type:'json'}
export function play(p,side,pilot){
 if(!p||side<(p.minSide??0))return pilot
 const base=p.steer?createRay(p.steer,side,pilot):pilot
 return p.guide?guided(p.guide,side,base,net):base
}
