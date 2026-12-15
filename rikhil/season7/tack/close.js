import {race} from './train.js'
import {file,penta} from './game.js'
import {read,save} from '../../season6/common.js'
const base=read(file('model'))
const schedules={Step:base.routes.regular}
for(const code of [2,6])for(const late of [3,4,5]){
 const name='C'+code+late
 schedules[name]={code,wait:72,turn:850,late}
}
const scores=race('close',schedules,2112000000,3,penta(2112100000,3),['center','clean','open','arena','physics'])
const top=Object.keys(scores).sort((a,b)=>scores[b].points-scores[a].points)[0]
console.log(top)
save(file('timed'),{...base,routes:{regular:schedules[top]}})
