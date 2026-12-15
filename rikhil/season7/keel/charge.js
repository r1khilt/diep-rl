import {screen} from './pool.js'
// Keep Bastion's aim and vary pursuit intensity, corridor defense and
// how long to maintain a straight opening before reverting to Bastion.
export const settings={seed:1360020000,n:8,conditions:['standard','open'],enemies:['Quay','Pincer'],limit:900}
const strike={aim:false,range:0,drive:4,dodge:1,start:1}
export const configs={
  Bastion:null,Move:{aim:false,start:1},Strike:strike,
  Rush:{...strike,dodge:0,avoid:0,trust:0,axis:0,cut:0},
  Lunge:{...strike,end:72},Ram:{...strike,drive:8,cut:1.8},
  Arc:{...strike,drive:2.5,axis:0,orbit:.65,swing:.75,period:40},
  Shelter:{...strike,dodge:6,avoid:3},Angle:{...strike,axis:4,cut:1.8},
  Squeeze:{...strike,dodge:2,avoid:.1,drive:3,orbit:.4,cut:.25,range:240},
  Pursue:{...strike,drive:1.7,trust:1,dodge:.5,avoid:0,seek:90},
  Slide:{...strike,drive:2.1,avoid:0,dodge:3,axis:0,swing:1.3,period:12}}
if(import.meta.main)console.log(JSON.stringify(await screen(settings,configs)))
