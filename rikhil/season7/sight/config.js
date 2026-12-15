import {read} from '../../season6/common.js'
export const Cross=read('season7/vtrace/cross.json')
export const roster={
  Sparrow:read('season7/recipes/elite.json').bench.Sparrow,
  Bolt:read('models/bolt.json'),Dance:read('models/dance.json'),Cross
}
export const make=params=>({build:Cross.build,sight:{core:Cross.vtrace,params}})
export const first={
  Cross,Forecast:make({}),Dodge:make({block:0}),Gap:make({drift:0}),Coast:make({block:0,drift:0}),
  Short:make({lead:.68,block:.5,spread:1.08}),Push:make({pressure:.6,range:360,lead:.75,spread:1.08}),
  Split:make({pressure:.75,range:280,block:.3,drift:.65,spread:.91})
}
// Lane search uses a dedicated defended approach, keeping Cross as a
// frozen control for opponents without the small enemy pellets.
export function lanes(params,lane){
  return {build:Cross.build,sight:{core:Cross.vtrace,params,lane}}
}
const pulse={lead:.86,block:0,drift:.4,spread:1.08}
export const pilots={
  Cross,Drive:lanes(pulse,{}),
  Safety:lanes(pulse,{margin:67,weight:4,prefer:.8,keep:440,drive:1.5}),
  Trap:lanes({lead:.94,block:0,drift:.2,spread:1.12},{margin:56,drive:1.8,keep:285,prefer:.48,side:.7}),
  Snap:lanes({lead:.95,block:-1.3,drift:.35,spread:1.08},{margin:55,drive:1.3,keep:365,prefer:.36,side:1.1}),
  Glide:lanes({lead:1.12,block:0,drift:.45,spread:1.08},{margin:51,weight:1.4,drive:2.25,keep:355,prefer:.35,side:1,turn:28}),
  Cruise:lanes({lead:.95,block:0,drift:.22,spread:1.11},{margin:45,weight:2,drive:1.4,keep:380,prefer:.64,side:.4,turn:23})
}
export function close(finish,lane,params=pulse){
  const w=lanes(params,lane)
  w.sight.finish=finish
  return w
}
const press={margin:49,drive:2.2,keep:170,prefer:.3,weight:1.5,safety:5,side:.2}
export const endgames={
  Surge:close({native:true},press),
  Rally:close({native:true,start:950,hits:2,window:390,late:1175,minimum:.38,urgent:.46},press),
  Burst:close({start:500,minimum:.44,hits:3,late:1075,urgent:.47},{...press,keep:280,margin:55,drive:1.8}),
  Final:close({native:true,start:1110,minimum:.51,hits:0,late:1110,urgent:.51},{...press,margin:45,keep:110,drive:3.3}),
  Shift:close({start:600,minimum:.3,hits:2,late:1000,urgent:.46},pilots.Safety.sight.lane)
}
