import {actor} from '../../spindrift/index.js'
import {equip} from '../../pulsar/index.js'
import {Strand,peers,Lumen,tasks} from './bench.js'
export const field={
 Lumen,Pressure:equip(Strand,{start:260,drive:2.7,slide:.9,gap:245}),
 Block:actor({speed:0,lead:.2}),Edge:actor({speed:1,move:1,close:.45,turn:-.34,lead:.4}),
 Sweep:actor({speed:5,regen:1,turn:.25,lead:.2}),Quick:actor({speed:7,move:1,lead:.5,close:.25,range:385})
}
export const panels={
 repeat:[2007100000,12,peers],
 general:[2007150000,6,field]
}
export const plan=name=>tasks(...panels[name])
