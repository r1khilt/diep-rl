import {rng} from '../../sim/engine.js'
import {School,Champion,Two,save,schedule,load} from './setup.js'
import {defaults,options,play} from './study.js'
export const prior={...defaults,adapt:true,bias:.22,explore:.17,direct:-.04}
const bounds={start:[20,240,55],ahead:[0,80,15],gain:[-1,2.6,.6],trust:[0,1.75,.44],heat:[0,28,7],
  span:[9,68,13],recover:[12,120,22],drive:[-.65,1.7,.55],slide:[.2,2.25,.5],
  mass:[.7,6,1],close:[120,510,75],pack:[-2,2,.64],track:[-2,2,.53],bias:[-.6,.6,.24],
  explore:[0,.9,.25],direct:[-.45,.45,.2]}
const integer=['start','span','recover','close']
export function child(p,r,scale){
  const out={...p}
  const keys=Object.keys(bounds)
  for(let j=0,n=3+Math.floor(r()*6);j<n;j++){
    const k=keys[Math.floor(r()*keys.length)],[a,b,h]=bounds[k]
    const x=r()<.12?a+(b-a)*r():out[k]+h*scale*(r()+r()+r()-1.5)*2
    out[k]=Math.max(a,Math.min(b,integer.includes(k)?Math.round(x):Math.round(x*1000)/1000))
  }
  return out
}
export function ranking(arms,rows){
  return arms.map((p,i)=>{
    const results=rows.map(r=>r[1][i])
    const total=results.reduce((sum,[outcome,t])=>sum+outcome*(1+.12*(1-t/1500)),0)
    return {i,score:total/results.length,wdl:[1,0,-1].map(v=>results.filter(g=>g[0]===v).length)}
  }).sort((a,b)=>b.score-a.score)
}
export const fitBench={School,Champion}
export const fitModes=['center','open','clean','burst']
export function trainJobs(round){
  return schedule(1796520000+round*1000,2,fitModes,fitBench)
}
export function population(history){
  const r=rng(1796991000+history.length)
  const screen=load('screen')
  const winners=ranking(screen.arms,screen.rows).filter(q=>q.i>0&&options[q.i].mass<50).slice(0,3)
  const elite=history.length?history.at(-1).elite:winners.map(q=>({...prior,...options[q.i]}))
  return [null,...elite,...Array.from({length:6},(_,i)=>child(elite[i%elite.length],r,1.45-.18*history.length))]
}
if(import.meta.main){
  const history=[]
  for(let round=0;round<6;round++){
    const arms=population(history)
    const rows=trainJobs(round).map(q=>[q,arms.map(p=>play(q,fitBench[q.enemy],Two,p))])
    const rank=ranking(arms,rows)
    const elite=rank.filter(q=>q.i!==0).slice(0,3).map(q=>arms[q.i])
    history.push({arms,rows,rank,elite})
    console.log(round,rank[0].wdl,rank.find(q=>!q.i).wdl)
    save('history',history)
  }
}
