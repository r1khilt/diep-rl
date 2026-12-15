import {build} from '../builds.js'
import {run,train,core} from './games.js'
const fast=build(52,[7,7,7,7,5,0,0,0])
export function routes(){
 const players={School:{},Route:{route:{}},Quick:{build:fast,route:{}},
  Vertical:{route:{blind:5,orbit:.5,weight:1,wall:4,range:660}},
  Wall:{route:{orbit:3,wall:3,blind:0,protect:0,range:475}},
  Stack:{route:{protect:6,bait:0,range:430,weight:4}},
  Back:{route:{range:750,weight:6,orbit:0,stick:2,wall:1}},
  Short:{route:{duration:65,trust:1.8,avoid:8}},
  Cover:{route:{start:50,trust:3,protect:4,weight:1.5,avoid:12}},
  Evade:{route:{start:12,trust:2.5,weight:1.2,wall:1,blind:.4,orbit:1,avoid:16,stick:.3,stride:2}},
  Long:{build:fast,route:{range:720,weight:4,blind:2,orbit:1,wall:2}},
  Bait:{build:fast,route:{range:435,weight:2,blind:0,orbit:2,wall:3,protect:2,bait:8}},
  Turn:{build:fast,route:{range:540,weight:1,orbit:2,wall:2,turn:3,trust:3,avoid:10}},
  Recoil:{build:build(52,[7,6,7,7,6,0,0,0])}}
 return {players,bench:train,conditions:core,seed:1793120000,n:2}
}
if(import.meta.main)run('routes',routes())
