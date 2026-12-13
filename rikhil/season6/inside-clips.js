import {read,save} from './common.js'
import {duel} from './duel.js'
import {tempo} from './quiet.js'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const inside=read('models/inside.json')
const {rows}=read('dashboard/s6-pin.json').panels['Inside vs Tempo']
const clips=[]
for(const sign of [1,-1]){
 const sample=rows.filter(r=>r.result===sign).sort((a,b)=>a.ticks-b.ticks)[0]
 if(!sample)continue
 const {trace,...game}=duel({...sample,policies:[inside,tempo],stride:2})
 assert.deepEqual(game,sample)
 clips.push({...game,player:'Inside',opponent:'Tempo',label:sign>0?'Fastest win':'Fastest loss',trace})
 await sleep(400)
}
save('dashboard/s6-inside-clips.json',clips)
