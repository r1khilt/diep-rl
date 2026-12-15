import {preview,Formation,Citadel,gear} from './panel.js'
import {quay} from './index.js'
export const pilots={Formation,Citadel,Quay:quay(),
  Push:quay(undefined,{flank:0,depth:-130,avoid:0}),
  Clash:quay(undefined,{flank:16,depth:-45,look:16,avoid:0}),
  Time:quay(undefined,{fireOnly:true}),
  Wings:quay(undefined,{flank:160,depth:-140,avoid:.5}),
  Slide:quay(undefined,{aim:0,walk:8}),
  Hook:quay(undefined,{walk:7,cross:.4,trust:.4,escape:2}),
  Fast:quay(gear[2]),Tank:quay(gear[5]),Pace:quay(gear[6]),Early:quay(undefined,{delay:3}),Late:quay(undefined,{delay:1})}
const modes=['open','standard','arena'],seed=925110000,n=4
console.log(JSON.stringify(await preview({pilots,modes,seed,n,includePlayer:false})))
