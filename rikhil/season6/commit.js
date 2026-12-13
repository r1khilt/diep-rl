import {withPool} from '../season4/pool.js'
import {rng} from '../sim/engine.js'
import {read,save,count} from './common.js'
const trap=read('models/trap.json'),tempo=read('models/tempo.json')
const hunt=process.argv.includes('--hunt')
const run=hunt?'hunt':'commit',name=hunt?'Hunt':'Commit'
const start=hunt?12500000:12000000
const rand=rng(start)
const genes={
 base:[.3,-2,3,.85],range:[-.3,-2,2,.8],edge:[1,-3,4,1],close:[.1,-2,2,.7],
 risk:[.55,0,3,.42],safe:[1,-2,4,1],hp:[.25,0,.8,.17],abort:[14,0,65,13],
 span:[44,6,125,24],wait:[23,1,95,18],guard:[325,180,500,60],margin:[13,0,35,7],
 turn:[.25,-1.6,1.6,.6],caution:[.77,.15,1.6,.33],rush:[60,-80,170,55],
 keep:[.2,-1,1,.7],pace:[.5,0,1,.35]}
if(hunt)Object.assign(genes,{
 base:[1.1,.3,3,.6],guard:[285,210,350,40],keep:[1,1,1,0],
 span:[52,18,112,18],wait:[19,3,38,11],abort:[7,0,25,7],hp:[.16,0,.4,.13],
 risk:[.27,.03,.9,.25],pace:[.15,0,.55,.18],rush:[35,-50,130,45],
 focus:[.5,0,1,.35],flank:[0,-.28,.28,.1],angleLead:[.65,.05,1.4,.26]})
const vec=f=>Object.fromEntries(Object.entries(genes).map(([k,v])=>[k,f(k,v)]))
const policy=({turn,caution,rush,pace,...gate})=>{
 const p={...trap.tempo}
 for(const k of ['push','spin','pursuit','wall','anchor','evasion','retreat','reset','period','surge'])
   p[k]+=pace*(tempo.tempo[k]-p[k])
 return {tempo:p,gate,burst:{...tempo.burst,turn,caution,close:rush}}
}
let mean=vec((k,[a])=>a),sd=vec((k,[,,,s])=>s)
const history=[],archive=[],selection=[],results={}
const job=(p,q,seed,seat,limit=1500)=>({kind:'endgame',policies:[p,q],seed,seat,limit})
const summary=rows=>({...count(rows),committed:rows.reduce((a,g)=>a+g.intervals.reduce((s,[x,y])=>s+y-x,0),0)})
await withPool(async(play,usage)=>{
 const log=(stage,extra={})=>save('dashboard/s6-'+run+'.json',{stage,updated:Date.now(),usage,history,selection,results,...extra})
 for(let g=1;g<=40;g++){
  const pop=Array.from({length:16},(_,i)=>i?vec((k,[,a,b])=>Math.max(a,Math.min(b,mean[k]+sd[k]*Math.cos(6.283185*rand())*Math.sqrt(-2*Math.log(1-rand()))))):mean)
  const rival=g%3===0?trap:policy(mean)
  const games=await play(pop.flatMap(v=>Array.from({length:6},(_,j)=>job(policy(v),j<4?tempo:rival,start+10*g+(j>>1),j%2,g<=16?650:1100))))
  const scores=pop.map((_,i)=>games.slice(i*6,i*6+6).reduce((s,r,j)=>s+(j<4?1:.35)*(
    (hunt?Math.min(.65,3*r.intervals.reduce((a,[x,y])=>a+y-x,0)/r.ticks)+
      .65*Math.min(1,r.hurt[1]/138):0)+r.result*(3.5-.6*r.ticks/r.limit)+(r.hp[0]-r.hp[1])/138+
    Math.tanh((r.hurt[1]-r.hurt[0])/100)+.55*Math.min(1,r.hurt[1]/138)),0))
  const top=pop.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,4)
  mean=vec(k=>top.reduce((s,i)=>s+pop[i][k],0)/4)
  sd=vec((k,[,,,s])=>Math.max(.14*s,Math.sqrt(.55*sd[k]**2+.45*top.reduce((a,i)=>a+(pop[i][k]-mean[k])**2,0)/4)))
  if(g%5===0)archive.push(policy(mean))
  history.push({g,tempo:summary(games.filter((_,i)=>i%6<4)),league:summary(games.filter((_,i)=>i%6>=4))})
  log('Training')
 }
 const panel=(p,n,seed)=>Array.from({length:n},(_,i)=>job(p,tempo,seed+(i>>1),i%2))
 for(const p of archive){
  selection.push(summary(await play(panel(p,40,start+100000))))
  log('Selection')
 }
 const score=r=>r.w-(hunt?.8:1.1)*r.l
 const best=selection.map((_,i)=>i).sort((a,b)=>score(selection[b])-score(selection[a]))[0]
 const pick=archive[best]
 save('models/'+run+'.json',pick)
 const locked={...pick,gate:{...pick.gate,hp:2}}
 for(const [label,p] of Object.entries({[name]:pick,Trap:trap,Guard:locked})){
  results[label]=await play(panel(p,160,start+200000))
  log('Evaluation',{best})
 }
 for(const [label,p] of Object.entries({[name]:pick,Trap:trap,Tempo:tempo})){
  results[label+' mirror']=await play(Array.from({length:80},(_,i)=>job(p,p,start+200000+i,0)))
  log('Mirrors',{best})
 }
 log('Complete',{best})
},5)
