// Tune risk during the duel. A decisive mirror earns credit only if the
// candidate can also survive the paired games against frozen Tempo.
import {withPool} from '../season4/pool.js'
import {rng} from '../sim/engine.js'
import {read,save,count} from './common.js'
const tempo=read('models/tempo.json'),r=rng(11500000)
const genes={
  distance:[255,135,410,55],push:[1.5,.65,3,.46],spin:[.25,-1,1,.34],
  interval:[95,32,300,40],duty:[.58,.12,.97,.21],close:[180,20,380,75],
  turn:[.7,-1.7,2,.7],caution:[.55,.05,1.5,.32],extra:[1,-8,9,3],
  bias:[0,-.22,.22,.09],minHp:[.2,0,.7,.17],stagger:[30,0,100,24],
  retreat:[.2,0,.65,.15],margin:[9,-6,30,6],lead:[.62,.15,1.2,.15]}
const make=fn=>Object.fromEntries(Object.entries(genes).map(([k,v])=>[k,fn(k,v)]))
const policy=({distance,push,spin,retreat,margin,lead,...burst})=>({
  tempo:{...tempo.tempo,distance,push,spin,retreat,margin,lead},burst:{...tempo.burst,...burst}})
const tasks=(p,n,seed,limit)=>Array.from({length:n*3},(_,j)=>({
  kind:'endgame',seed:seed+Math.floor(j/3),seat:j%3===1?1:0,policies:[p,j%3===2?p:tempo],limit}))
const summarize=games=>{
  const vs=count(games.filter((_,j)=>j%3!==2)),mirror=count(games.filter((_,j)=>j%3===2))
  const score=(vs.w-1.4*vs.l+.65*(mirror.w+mirror.l))/vs.games
  return {vs,mirror,score}
}
let mean=make((k,[v])=>v)
const history=[],selection=[],archive=[]
await withPool(async(play,usage)=>{
 const log=(stage,more={})=>save('dashboard/s6-rally.json',{stage,usage,history,selection,updated:Date.now(),...more})
 for(let g=1;g<=20;g++){
  const variants=Array.from({length:12},(_,i)=>i?make((k,[,a,b,s])=>Math.max(a,Math.min(b,mean[k]+s*(1-g/29)*Math.cos(6.283*r())*Math.sqrt(-2*Math.log(1-r()))))):mean)
  const games=await play(variants.flatMap(v=>tasks(policy(v),2,11500000+10*g,1000)))
  const scores=variants.map((v,i)=>summarize(games.slice(i*6,i*6+6)).score)
  const elite=variants.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,4)
  mean=make(k=>elite.reduce((s,i)=>s+variants[i][k],0)/4)
  if(g%4===0)archive.push(policy(mean))
  history.push(summarize(games))
  log('Training')
 }
 for(const p of archive){
  selection.push(summarize(await play(tasks(p,12,11600000,1500))))
  log('Selection')
 }
 const best=selection.map((_,i)=>i).sort((a,b)=>selection[b].score-selection[a].score)[0]
 save('models/rally.json',archive[best])
 log('Evaluation',{best})
 const games=await play(tasks(archive[best],64,11700000,1500))
 const reference=await play(tasks(tempo,64,11700000,1500).filter((_,i)=>i%3===2))
 log('Complete',{best,games,reference,...summarize(games)})
},5)
