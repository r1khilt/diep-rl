import {clip,step} from './watch.js'
// The two-tick stream uses eight recurring command slots. Four releases
// align with their first tick and two with their second tick.
const slots=[0,1,-1,2,3,4,-1,5]
export const group=t=>slots[(t&15)>>1]
export const shifts=[-180,-150,-120,-90,-60,-30,0,30,60,90,120,150,180]
export const features=(s,g)=>[...s.features,g/5,+(g===0),+(g===1),+(g===4||g===1)]
export function bearing(s,g,i){
 const offset=shifts[i%13],wing=i<13?-1:1
 return s.line+wing*g*step+Math.asin(clip(offset/s.d,.66))
}
