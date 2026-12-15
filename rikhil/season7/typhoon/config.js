import {save} from '../../season6/common.js'
import {variants,enemies} from './variants.js'
const [name='typhoon-local',start='891000000',family='mixed',scale='pilot']=process.argv.slice(2)
const seed=+start
const plans={
 smoke:{generations:1,population:4,starts:1,keep:2,recheck:1,limit:155,test:1,seconds:100},
 pilot:{generations:4,population:9,starts:2,keep:3,recheck:3,limit:720,test:3,seconds:230},
 full:{generations:52,population:28,starts:8,keep:6,recheck:20,limit:980,test:30,seconds:3200}
}
const arms={
  sweep:['Sweep','Sweep','Sweep','Kestrel'],
  citadel:['Citadel','Citadel','Citadel','Citadel'],
  mixed:['Sweep','Citadel','Kestrel','Sweep','Citadel','Cross'],
  stable:['Sweep','Sweep','Citadel','Kestrel','Citadel']
}
if(!/^typhoon[\w.-]*$/.test(name)||!Object.hasOwn(plans,scale)||!Object.hasOwn(arms,family)||
  !Number.isInteger(seed)||seed<891000000||seed>=896000000||seed%100000!==0)throw Error('Invalid Typhoon configuration')
const ids=['Kite','Safe','Lane','Coast','Spray','Orbit','Swift','Wheel','Bend','Flash','Dart','Lift','Sprint','Reef','Circle']
save('runs/s7/'+name+'-in.json',{seed,family,scale,...plans[scale],rivals:arms[family],enemies,control:variants.Gale,
  seeds:ids.map(id=>variants[id]).filter(q=>!['stable','citadel'].includes(family)||q.build.stats.join()===variants.Gale.build.stats.join())})
