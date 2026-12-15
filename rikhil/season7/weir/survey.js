import {schedule,play} from './game.js'
import {entireField} from '../sextant/panel.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {modes} from '../polar/bench.js'
const rows=[]
for(const enemy of ['GunnerTrapper','AutoTrapper','MegaTrapper','TriTrapper','Trapper','Overtrapper']){
 const gs=[]
 for(const q of schedule(1930100000+rows.length,4,{[enemy]:1},Object.keys(modes)))gs.push(play(q,entireField[enemy],{keep:true}))
 rows.push(...gs)
 console.log(enemy,summarize(gs),gs.filter(g=>g.kind).length)
 save('runs/s7/weir-survey.json',rows)
}
