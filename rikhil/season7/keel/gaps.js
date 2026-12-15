import {screen} from './pool.js'
import {configs as charge} from './charge.js'
export const settings={seed:1360030000,n:4,conditions:['lag','short','jitter','burst'],enemies:['Quay','Pincer'],limit:900}
export const variants={
  Bastion:null,Move:charge.Move,Strike:charge.Strike,Finish:{...charge.Strike,end:110},
  Rush:charge.Rush,Shelter:charge.Shelter,Pursue:charge.Pursue,Angle:charge.Angle,
  Line:{focus:.25,lead:.84,spread:1.45,delay:5,save:.2},
  Charge:{...charge.Strike,aim:true,focus:.18,lead:.64,delay:5,spread:1.5},
  Late:{aim:false,dodge:5,drive:2.2,axis:2,delay:8,cut:1.35},
  Early:{aim:false,dodge:1,avoid:0,drive:2,delay:4.2,cut:.4,axis:0}}
export const configs=Object.fromEntries(Object.entries(variants).map(([name,q])=>
  [name,q?{off:true,mixed:{...q,off:false,start:1}}:null]))
if(import.meta.main)console.log(JSON.stringify(await screen(settings,configs)))
