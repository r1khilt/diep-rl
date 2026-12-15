import {preview,Formation,Harbor,gear} from './panel.js'
import {quay} from './index.js'
const flank=(depth,flank,extra={})=>({crossfire:true,depth,flank,split:30,pulse:0,brake:7,...extra})
const choices={
  Plain:{depth:111,flank:122,brake:8},
  Arc:flank(180,174),Sweep:flank(115,260),Distant:flank(275,210),
  Near:flank(70,95),Rush:flank(-65,36),Wrap:flank(-55,208),Body:flank(350,55),
  Pulse:flank(208,178,{pulse:140,avoid:2})}
const pilots={Formation}
for(const [id,p] of Object.entries(choices)){
  pilots[id]=quay(gear[0],p)
  pilots[id+'B']=quay([3,7,7,7,6,0,3,0],p)
}
const modes=['standard','arena','open'],seed=925190000,n=4
console.log(JSON.stringify(await preview({pilots,modes,seed,n,opponent:{Harbor}})))
