import {game,rivals} from './games.js'
import {file,pool} from './train.js'
import {read,save,count} from '../../season6/common.js'
import {estimate} from '../polar/score.js'
const {model,rows}=read(file('validation',0))
pool('A');pool('B')
const wrap=r=>({...r,condition:r.mode,tank:rivals[r.enemy].build.tank})
const full=rows.map(r=>wrap(r[1]))
const results={}
for(const [key,p] of Object.entries({noLane:{...model,lane:0},noOpening:{...model,open:0},noGate:{...model,irregular:false},noLead:{...model,lead:0}})){
 if(JSON.stringify(model)===JSON.stringify(p)||key==='noLane'&&!model.move||key==='noGate'&&!model.irregular||key==='noLead'&&!model.aim||key==='noOpening'&&!model.aim)continue
 const own=full.map(q=>key==='noLead'&&!q.changes?q:wrap(game(q,p)))
 const delta=estimate(full,own,true,1709500001)
 results[key]={...count(own),simulated:count(own.filter((q,i)=>q!==full[i])),delta,outcomes:own.map(r=>r.result)}
 console.log(key,count(own),delta)
 save(file('controls',0),results)
}
