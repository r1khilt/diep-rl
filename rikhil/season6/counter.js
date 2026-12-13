// Self-play against the new specialist. Fit separate phase leads and learn
// the movement policy jointly. Training seeds are private to this stage.
import {withPool} from '../season4/pool.js'
import {rng} from '../sim/engine.js'
import {read,save,report,count,fixed} from './common.js'
import {space} from './tempo.js'
const champion=read('models/tempo.json')
const base=read('models/tempo-base.json')
const bounds={
  ...Object.fromEntries(['distance','push','spin','period','pursuit','anchor','wall','smoothing','evasion','margin','horizon','retreat','reset','rhythm','surge'].map(k=>[k,[champion.tempo[k],...space[k].slice(1)]])),
  lead0:[.60,-.35,1.65,.44],lead1:[.65,-.35,1.65,.4],lead2:[.76,-.35,1.65,.42],
  bias:[0,-8,8,2.6],switchEvery:[48,4,152,32],sweep:[0,-.25,.25,.086],cut:[0,-.24,.24,.085],
  inner:[.39,.08,.67,.093],outer:[.73,-.93,.99,.18],flip:[.35,-1,1,.63]
}
const vec=fn=>Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,fn(k,v)]))
const policy=({lead0,lead1,lead2,bias,switchEvery,sweep,cut,inner,outer,flip,...rest})=>({
  tempo:{...champion.tempo,...rest},counter:{lead:[lead0,lead1,lead2],bias,switchEvery,sweep,cut,inner,outer,flip}
})
const random=rng(8809000), noise=()=>Math.cos(2*Math.PI*random())*Math.sqrt(-2*Math.log(1-random()))
const generations=36, population=20, history=[], archive=[]
let mean=vec((k,[v])=>v),sigma=vec((k,[,,,s])=>s)
await withPool(async(play,usage)=>{
  function status(stage,workers=usage.workers){
    save('dashboard/s6-counter.json',{generations,population,history,usage,archive})
    report(stage,{...usage,workers},{target:generations*population*10,review:true,counter:true,round:history.length})
  }
  status('Counter league')
  for(let i=1;i<=generations;i++){
    const variants=[mean]
    while(variants.length<population)variants.push(vec((k,[,a,b])=>
      Math.min(b,Math.max(a,mean[k]+sigma[k]*(i%7===0?1.35:1)*noise()))))
    const rival=archive.length?archive[Math.floor(random()*archive.length)].weights:base
    const matches=[[champion,'standard'],[i%2?base:champion,i%2?'standard':'arena'],
      [policy(mean),'standard'],[rival,i%3===1?'physics':'standard'],
      [i%2?fixed.Vanguard:fixed.Captain2,i%4===1?'lag':'standard']]
    const jobs=variants.flatMap(w=>matches.flatMap(([opp,condition],j)=>[0,1].map(seat=>({
      kind:'endgame',seed:8800000+10*i+j,seat,policies:[policy(w),opp],limit:i<=14?510:825,condition
    }))))
    const games=await play(jobs)
    const slice=j=>games.slice(j*10,j*10+10)
    const value=g=>(g.result>0?1.4-.24*g.ticks/g.limit:g.result<0?-1.65:-.2)
      +.65*(g.hp[0]-g.hp[1])/138+.46*Math.tanh((g.hurt[1]-g.hurt[0])/85)+.18*Math.min(1,g.hurt[1]/138)
    const scores=variants.map((v,j)=>slice(j).reduce((s,g,k)=>s+value(g)*(k<4?1.2:1),0)/10)
    const top=variants.map((_,j)=>j).sort((a,b)=>scores[b]-scores[a]).slice(0,5)
    const weights=[.38,.24,.17,.13,.08]
    const elite=vec(k=>top.reduce((a,j,m)=>a+weights[m]*variants[j][k],0))
    mean=vec(k=>.26*mean[k]+.74*elite[k])
    sigma=vec((k,[,,,s])=>Math.min(s,Math.max(s*.09,Math.sqrt(.67*sigma[k]**2+.33*top.reduce((a,j,m)=>a+weights[m]*(variants[j][k]-elite[k])**2,0)))))
    if(i%6===0)archive.push({gen:i,weights:policy(mean)})
    const row={gen:i,incumbent:count(slice(0)),vsTempo:count(slice(0).slice(0,2)),population:count(games),mean: scores[0],best:scores[top[0]]}
    history.push(row)
    save('runs/s6/counter-state.json',{mean,sigma,history,archive})
    console.log(i,usage.jobs,usage.ticks,row.mean.toFixed(3),row.best.toFixed(3),row.incumbent.w,row.incumbent.l,row.incumbent.d)
    status('Counter league')
  }
  status('Counter league complete',0)
},5)
