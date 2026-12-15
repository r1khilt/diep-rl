// Optional reference league for testing that the learned selector does
// not change unrelated matchups. The training script ignores this map.
import {read,save} from '../../season6/common.js'
const [source='-']=process.argv.slice(2)
const {Bastion,Talon,Orbit,Tempo}=source==='-'?
  {Bastion:'Factory',Talon:read('models/pioneer.json'),Orbit:read('models/orbit.json'),Tempo:'Tempo'}:read(source).bench
if(!Bastion||!Talon||!Orbit||!Tempo)throw Error('Missing reference opponents')
save('runs/s7/student-general.json',{general:{Bastion,Talon,Orbit,Tempo}})
