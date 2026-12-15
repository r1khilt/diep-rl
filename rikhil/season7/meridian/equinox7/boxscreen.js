import {run,train,scout,Linear} from './bench.js'
import {box} from './box.js'
export const options={
 Guard:{guard:250},Close:{guard:150,turn:2,drive:3},Keep:{pull:3},
 Repel:{pull:3,guard:265},Circle:{pull:2,turn:3},Side:{turn:4,drive:3,range:165},
 Turn:{turn:4,drive:3,range:165,reverse:67},Slip:{turn:2,drive:4,pull:3,range:180,guard:155},
 Dive:{turn:1,drive:6,range:80},Attack:{drive:3,pull:1,guard:315,range:115},
 Sweep:{pull:1,turn:2,reverse:44,drive:2,guard:300},Back:{pull:3,turn:2,drive:3,range:550,guard:250}}
export const arms=Object.fromEntries(Object.entries(options).map(([k,p])=>[k,[Linear,a=>box(a,p)]]))
if(import.meta.main)run('boxscreen',scout.filter(t=>train[t.enemy].build.tank===52),arms,train)
