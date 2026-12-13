// Compare complete starts rather than counting a seat swap as another sample.
import {interval,paired,bySeed} from '../season4/panel.js'
import {read,save,count} from './common.js'
import {duel} from './duel.js'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
const data=read('dashboard/s6-fuse.json')
assert.equal(data.stage,'Complete')
const f=data.panels['Fusion vs Tempo'],i=data.panels['Inside vs Tempo']
const m=data.panels['Fusion mirror'],t=data.panels['Tempo mirror']
const win=g=>Number(g.result===1),decisive=g=>Number(g.result!==0)
const games=f.length,byStart=[...bySeed(f,win).values()]
const attackTicks=g=>g.intervals.reduce((s,[a,b])=>s+b-a,0)
const metrics={
 winRate:interval(byStart),net:interval([...bySeed(f).values()]),
 vsInsideWins:paired(f,i,win),vsInsideNet:paired(f,i),
 mirrorChange:paired(m,t,decisive),
 lostInsideWins:f.filter((g,k)=>!win(g)&&win(i[k])).length,
 gainedWins:f.filter((g,k)=>win(g)&&!win(i[k])).length,
 insideLossesToDraws:f.filter((g,k)=>g.timeout&&i[k].result<0).length,
 insideWinsToDraws:f.filter((g,k)=>g.timeout&&win(i[k])).length,
 winsInBothSeats:byStart.filter(x=>x===1).length,
 winUnderMinute:f.filter(g=>g.result===1&&g.ticks<1500).length,
 attackShare:f.reduce((s,g)=>s+attackTicks(g),0)/count(f).ticks,
 seats:[0,1].map(s=>count(f.filter(g=>g.seat===s))),
 switched:f.filter(g=>attackTicks(g)>0&&attackTicks(g)<g.ticks).length,
 games
}
save('dashboard/s6-fusion-analysis.json',metrics)
console.log(metrics)
const policies={Fusion:read('models/fusion.json'),Tempo:read('models/tempo.json'),Inside:read('models/inside.json')}
const clips=[]
async function record(label,player,opponent,sample){
 if(!sample)return
 const {trace,...game}=duel({...sample,policies:[policies[player],policies[opponent]],stride:2})
 assert.deepEqual(game,sample)
 clips.push({...game,player,opponent,label,trace})
 await sleep(350)
}
const fastest=rows=>rows.slice().sort((a,b)=>a.ticks-b.ticks)[0]
const gain=fastest(f.filter((g,k)=>win(g)&&!win(i[k])))||fastest(f.filter(win))
if(gain){
 await record('Fusion win','Fusion','Tempo',gain)
 await record('Same start','Inside','Tempo',i[f.indexOf(gain)])
}
await record('Fusion loss','Fusion','Tempo',fastest(f.filter(g=>g.result<0)))
await record('Mirror finish','Fusion','Fusion',fastest(m.filter(decisive)))
await record('Stalemate','Fusion','Tempo',f.find(g=>g.timeout))
save('dashboard/s6-fusion-clips.json',clips)
