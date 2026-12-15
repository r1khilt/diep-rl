import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {play,file,mutate} from './game.js'
import {createKittiwake} from './index.js'
const model={...read(file('strict')),drift:true}
const enemies=mutate(['Triplet','Twin','PentaShot','MachineGun','Streamliner'],2142310000,4)
const records=read(file('strict-main-rows')).filter(r=>r.Rapid5.condition==='burst')
const gs=records.map(({Rapid5:{condition,seed,seat,enemy}})=>play({condition,seed,seat,enemy},enemies[enemy],(side,b)=>createKittiwake(model,side,b)))
const stats={...summarize(gs),strictMinusDrift:interval(records.map(r=>r.Kittiwake),gs,4000,2142990000),
 driftMinusRapid:interval(gs,records.map(r=>r.Rapid5),4000,2142990000)}
save(file('ablation'),{stats,gs})
console.log(stats)
