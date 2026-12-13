// Frozen evaluation. All adjudication uses knockouts, never damage tiebreaks.
import {withPool} from '../season4/pool.js'
import {interval,bySeed,paired} from '../season4/panel.js'
import {count,read,save,report,fixed} from './common.js'
const players={...fixed,Tempo:read('models/tempo.json'),Base:read('models/tempo-base.json')}
const plan=[]
function add(panel,player,opponent,condition,seed,pairs,limit=1500) {
  for(let i=0;i<pairs;i++)for(const seat of [0,1])plan.push({
    kind:'endgame',panel,player,opponent,condition,seed:seed+i,seat,limit,policies:[players[player],players[opponent]]
  })
}
// Compare the same 24 starts and incumbent league from each seat.
for(const opponent in fixed)for(const player of ['Vanguard','Tempo','Base'])
  add('league',player,opponent,'standard',8300000,24)
add('mirror','Tempo','Tempo','standard',8300000,24)
add('mirror','Tempo','Base','standard',8300000,24)
for(const [i,condition] of ['lag','physics','wide','arena'].entries())
  for(const opponent of ['Vanguard','Captain2'])add('stress','Tempo',opponent,condition,8400000+100*i,16)
// Independent test of the specialist, plus longer games against itself.
for(const opponent of ['Vanguard','Captain2','Tempo','Base'])
  add('confirm','Tempo',opponent,'standard',8500000,24,3000)
const output={records:[],complete:false,expected:plan.length}
const {pick,choice}=read('dashboard/s6-freeze.json')
const publish=(stage,usage)=>{
  save('dashboard/s6-eval.json',output)
  report(stage,usage,{target:plan.length,review:true,pick,choice})
}
const usage=await withPool(async(play,stats)=>{
  publish('Frozen evaluation',stats)
  for(let i=0;i<plan.length;i+=24){
    const jobs=plan.slice(i,i+24)
    const batch=await play(jobs)
    batch.forEach((g,j)=>{
      const {player,opponent,panel}=jobs[j]
      output.records.push({...g,player,opponent,panel})
    })
    publish('Frozen evaluation',stats)
    if((i+24)%48===0) console.log(i+24,jobs[0].panel,jobs[0].player,jobs[0].opponent,jobs[0].condition)
  }
},5)
const subset=(panel,player,opponent)=>output.records.filter(g=>g.panel===panel && g.player===player&&(!opponent||g.opponent===opponent))
const a=subset('league','Tempo'),b=subset('league','Vanguard'),base=subset('league','Base')
const direct=panel=>interval([...bySeed(subset(panel,'Tempo','Vanguard')).values()])
const draw=g=>Number(!g.result)
output.analysis={
  net:paired(a,b),draw:paired(a,b,draw),pulseNet:paired(a,base),pulseDraw:paired(a,base,draw),
  direct:direct('league'),confirm:direct('confirm')
}
const v=output.analysis
output.rule='Fewer draws and a higher win-minus-loss score against the incumbent league. Positive direct scores vs Vanguard in both test sets. All four 95% intervals must exclude zero.'
output.promote=v.net.low>0 && v.draw.high<0 && v.direct.low>0 && v.confirm.low>0
output.complete=true
output.usage=usage
publish('Evaluation complete',{...usage,workers:0})
console.log(count(a),count(b),count(base),output.analysis,output.promote)
