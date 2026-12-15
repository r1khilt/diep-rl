import {screen} from './pool.js'
export const settings={seed:1360010000,n:4,conditions:['standard','open','lag','burst'],enemies:['Quay','Pincer'],limit:900}
export const configs={
  Bastion:null,Keel:{},Aim:{still:true},Move:{aim:false},Charge:{drive:4,range:0,dodge:1},
  Side:{orbit:2,drive:1.7,range:245},Turn:{swing:2,drive:1.8},
  Vertical:{axis:5,drive:2,cut:1.2},Back:{range:480,drive:1.6,avoid:2},
  Slip:{aim:false,drive:.65,dodge:5,avoid:1.7,trust:1},
  Clear:{focus:2.4,near:.22,curve:.75},Short:{lead:.45,unitLead:.53,extra:-1},
  Long:{lead:1.1,unitLead:1.1,curve:.15},Body:{focus:.3,lead:.85},Shell:{still:true,focus:2,curve:.15,near:.3},
  Brake:{drive:.65,trust:1,curve:.2,focus:.9,dodge:0,avoid:0}}
if(import.meta.main)console.log(JSON.stringify(await screen(settings,configs)))
