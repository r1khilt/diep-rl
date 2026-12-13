import {withPool} from '../season4/pool.js'
import {rng} from '../sim/engine.js'
import {read,save,count} from './common.js'
const trap=process.argv.includes('--trap')
const name=trap?'trap':'press'
const first=trap?11000000:10500000
const tempo=read('models/tempo.json'), rand=rng(first)
const noise=()=>Math.cos(6.283*rand())*Math.sqrt(-2*Math.log(1-rand()))
const limits={
 distance:[195,85,100,430],spin:[.45,.65,-2,2],period:[50,32,9,220],
 pursuit:[.8,.7,-1,3],anchor:[.05,.45,-1,2],wall:[.4,.6,-1,3],
 lead:[.64,.24,-.1,1.5],bias:[0,2,-6,6],smoothing:[.5,.22,.08,1],
 inner:[Math.PI/8,.045,.2,.6],outer:[Math.PI/4,.05,.5,1],spread:[0,.04,-.2,.2],
 cycle:[0,.7,-1,1],evasion:[1.3,1,0,6],margin:[6,10,-20,40],horizon:[15,4,5,24],
 rhythm:[25,40,-100,150],retreat:[.25,.18,0,.75],reset:[200,100,0,500],
 surge:[30,80,-120,220],push:[2,.6,.5,4],delay:[3,3,0,7]}
if(trap){
  delete limits.cycle
  delete limits.lead
  delete limits.spread
  Object.assign(limits,{
    distance:[310,75,130,500],push:[1.2,.55,.35,3],evasion:[2.4,.7,.6,5],
    inner:[.39,.17,-.1,.8],outer:[.78,.24,-.1,1.35],switchTicks:[15,15,3,95],
    follow:[0,.6,-1,1],sweep:[0,.13,-.4,.4],tilt:[0,.045,-.15,.15]})
  for(let i=0;i<3;i++){
    limits['aim'+i]=[.65,.38,-.6,1.8]
    limits['bend'+i]=[0,.17,-.55,.55]
  }
}
const vec=f=>Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,f(k,v)]))
let mean=vec((k,v)=>v[0]),sd=vec((k,v)=>v[1])
const policy=({delay,...p})=>({tempo:trap?{...p,trap:true}:p,startDelay:Math.round(delay)})
const history=[],archive=[]
await withPool(async(play,usage)=>{
 const log=(stage,extra={})=>save('dashboard/s6-'+name+'.json',{stage,usage,history,updated:Date.now(),...extra})
 for(let g=1;g<=48;g++){
  const vs=Array.from({length:20},(_,i)=>i?vec((k,[,,a,b])=>Math.min(b,Math.max(a,mean[k]+noise()*sd[k]))):mean)
  const games=await play(vs.flatMap(v=>Array.from({length:6},(_,i)=>({
    kind:'endgame',seed:first+g*10+(i>>1),seat:i%2,policies:[policy(v),i<4?tempo:policy(mean)],limit:g<=20?500:900}))))
  const batch=i=>games.slice(i*6,i*6+6)
  const scores=vs.map((_,i)=>batch(i).reduce((s,r,j)=>s+(j<4?1:.5)*(
    trap ? r.result*(2.6-r.ticks/r.limit)+(138-r.hp[1])/90-(138-r.hp[0])/220+
      .9*Math.min(1,r.hurt[1]/138) :
    r.result*(3-r.ticks/r.limit)+1.3*(r.hp[0]-r.hp[1])/138+
    Math.tanh((r.hurt[1]-r.hurt[0])/95)+.4*Math.min(1,r.hurt[1]/138)),0))
  const top=vs.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,5)
  mean=vec(k=>top.reduce((s,i)=>s+vs[i][k],0)/5)
  sd=vec((k,[,s])=>Math.max(.085*s,Math.sqrt(.55*sd[k]**2+.45*top.reduce((a,i)=>a+(vs[i][k]-mean[k])**2,0)/5)))
  if(g%6===0)archive.push(policy(mean))
  const row={g,tempo:count(games.filter((_,i)=>i%6<4)),self:count(games.filter((_,i)=>i%6>=4)),best:scores[top[0]]}
  history.push(row)
  console.log(g,row.tempo.w,row.tempo.l,row.self.d,row.best.toFixed(2))
  save('runs/s6/'+name+'.json',{archive,mean,sd})
  log('Training')
 }
 const panel=(p,q,n,seed)=>Array.from({length:n},(_,i)=>({kind:'endgame',policies:[p,q],seed:seed+(i>>1),seat:i%2,limit:1500}))
 const selection=[]
 for(const p of archive){
  selection.push(count(await play(panel(p,tempo,24,first+100000))))
  log('Selection',{selection})
 }
 const score=r=>r.w-r.l
 const best=selection.map((_,i)=>i).sort((a,b)=>score(selection[b])-score(selection[a]))[0]
 const picked=archive[best]
 save('models/'+name+'.json',picked)
 const results={}
 for(const [label,p,q] of [[name+' vs Tempo',picked,tempo],[name+' mirror',picked,picked],['Tempo mirror',tempo,tempo]]){
  const rows=await play(panel(p,q,128,first+200000).filter(r=>p!==q||!r.seat))
  results[label]={...count(rows),rows}
  log('Evaluation',{selection,best,results})
 }
 log('Complete',{selection,best,results})
},5)
