import {save} from '../../season6/common.js'
import {variants,rivals,Summit} from './variants.js'
const [name='ripple-scan',start='901000000',size='full',style='balanced']=process.argv.slice(2)
const seed=+start
const plans={
  smoke:{population:4,starts:1,keep:2,recheck:1,generations:1,limit:175,test:1,seconds:60},
  pilot:{population:12,starts:3,keep:4,recheck:5,generations:4,limit:1100,test:3,seconds:290},
  full:{population:36,starts:10,keep:7,recheck:24,generations:48,limit:1500,test:36,seconds:4300},
  large:{population:64,starts:16,keep:12,recheck:48,generations:72,limit:1500,test:72,seconds:8200}
}
const loss={balanced:1,safe:1.85,attack:.8}
if(!/^ripple[\w.-]+$/.test(name)||!Number.isInteger(seed)||seed%100000||seed<901000000||seed>=909000000||
   !Object.hasOwn(plans,size)||!Object.hasOwn(loss,style))throw Error('Invalid Ripple configuration')
const ids=['Bore','Tide','Swell','Warp','Ripple','Glass','Break','Float','Curl','Slip','Hook','Helm','Splice']
save('runs/s7/'+name+'-in.json',{seed,size,style,loss:loss[style],...plans[size],
  train:['Kestrel','Duelist','Cover','Pulse','Surge','Kestrel','Duelist','Sparrow'],
  testPanel:['Kestrel','Duelist','Cover','Pulse','Shadow','Echo','Breach'],
  controls:{Summit,Kestrel:rivals.Kestrel,Duelist:rivals.Duelist},
  rivals,initial:ids.map(id=>variants[id].ripple)})
