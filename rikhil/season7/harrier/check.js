import {scores,load,report} from './score.js'
import {Polar,run} from './run.js'
export function freeze(data){
  const ranking=scores(data),harrier={}
  for(const rate of ['fast','slow'])harrier[rate]=ranking[rate].find(x=>x.policy).policy
  return harrier
}
export function check(harrier,n=32){
  const players={Polar:null,Bastion:null,Harrier:harrier}
  return {seed:1431000000,n,enemies:['Quay','Pincer','Scaled','Shield','Citadel','Formation'],
    arms:{fast:players,slow:players}}
}
if(import.meta.main){
  const harrier=freeze(load('refined'))
  if(process.argv[2]==='model')console.log(JSON.stringify({...Polar,harrier}))
  else{
    const data=await run(check(harrier))
    console.log(JSON.stringify({...data,results:report(data)}))
  }
}
