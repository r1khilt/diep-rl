// Responses to stalled duels. Hold the selected pilot fixed and learn when to
// change pace. Opponents include its own snapshot, recent responses and the
// toughest archived pilot on the selection panel.
import {withPool} from '../season4/pool.js'
import {rng} from '../sim/engine.js'
import {read,save,report,count,fixed} from './common.js'
const base=read('models/tempo-base.json')
const {ranks,pick}=read('dashboard/s6-selection.json')
const {candidates}=read('models/tempo-qualifier.json')
const sibling=candidates[ranks.find(r=>r.player!==pick).player]
const bounds={
  after:[185,60,390,65],minHp:[.45,.04,.93,.23],interval:[134,32,300,57],
  duty:[.54,.14,.98,.22],stagger:[57,0,170,43],close:[131,-115,340,90],
  turn:[1.05,-1.8,2.5,.86],reverse:[-.12,-1,1,.83],caution:[.59,.01,1.7,.4],
  extra:[2,-7,13,4.4],bias:[.055,-.24,.25,.091]
}
const vec=fn=>Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,fn(k,v)]))
const rng0=rng(8012051), noise=()=>Math.cos(2*Math.PI*rng0())*Math.sqrt(-2*Math.log(1-rng0()))
const generations=20, population=18, history=[], archive=[base]
let mean=vec((k,[v])=>v),sd=vec((k,[,,,s])=>s)
await withPool(async(play,usage)=>{
  const status=()=>report('Stalemate search',usage,{target:generations*population*10,round:history.length,pick})
  status()
  for(let i=1;i<=generations;i++){
    const variants=[{...base,burst:mean},base]
    while(variants.length<population)variants.push({...base,burst:vec((k,[,a,b])=>
      Math.min(b,Math.max(a,mean[k]+sd[k]*noise())))})
    const rival=archive[Math.floor(rng0()*archive.length)]
    const matches=[[base,'standard'],[sibling,i%2?'standard':'physics'],[variants[0],'standard'],
      [rival,i%3?'standard':'lag'],[i%2?fixed.Captain2:fixed.Vanguard,i%2?'standard':'lag']]
    const jobs=variants.flatMap(w=>matches.flatMap(([opp,condition],j)=>[0,1].map(seat=>({
      kind:'endgame',seed:8110000+10*i+j,seat,policies:[w,opp],limit:800,condition
    }))))
    const games=await play(jobs)
    const slice=j=>games.slice(j*10,j*10+10)
    const scores=variants.map((v,j)=>slice(j).reduce((s,g)=>s+
      (g.result>0?1.65-.25*g.ticks/g.limit:g.result<0?-1.85:g.timeout?-.24:-.4)
      +.31*(g.hp[0]-g.hp[1])/138+.12*Math.tanh((g.hurt[1]-g.hurt[0])/90),0)/10)
    const top=variants.map((_,j)=>j).filter(j=>j!==1).sort((a,b)=>scores[b]-scores[a]).slice(0,4)
    const elite=vec(k=>top.reduce((a,j)=>a+variants[j].burst[k],0)/top.length)
    mean=vec(k=>.24*mean[k]+.76*elite[k])
    sd=vec((k,[,,,s])=>Math.max(s*.17,Math.sqrt(.64*sd[k]**2+.09*top.reduce((a,j)=>a+(variants[j].burst[k]-elite[k])**2,0))))
    if(i%4===0)archive.push({...base,burst:mean})
    const row={gen:i,incumbent:count(slice(0)),base:count(slice(1)),population:count(games),mean,best:scores[top[0]]}
    history.push(row)
    save('dashboard/s6-overtime.json',{history,archive,pick,usage})
    console.log(i,usage.jobs,usage.ticks,scores[0].toFixed(3),scores[1].toFixed(3),row.incumbent.w,row.incumbent.l,row.incumbent.d)
    status()
  }
},5)
report('Stalemate search complete',{workers:0,jobs:generations*population*10},{pick})
