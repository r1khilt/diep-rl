import {run,core,game} from './games.js'
import {learning} from './panel.js'
import {save} from '../../season6/common.js'
export const config={start:14,risk:1.8,margin:11,leak:.38,horizon:25,range:635,press:.3,depth:.2,cover:.35,slow:0,lateral:.1,stick:.22,cross:.2,wall:.6,low:-.45}
export const arm=p=>({residual:{...config,...p}})
export const controls={School:{original:true},Restored:{}}
export const players={...controls,Escort:arm({}),Shield:arm({cover:1.3,depth:.65,leak:.08}),Fan:arm({cover:-.95,depth:.55}),Press:arm({slow:.55,press:.9,range:480}),Hide:arm({press:.85,range:740,slow:-.35}),Drift:arm({lateral:1,cross:.9}),Cut:arm({lateral:-.8,cross:.7}),Avoid:arm({risk:6,margin:18,horizon:32}),Block:arm({risk:.55,margin:4,leak:.04,depth:-.75,cover:.9}),Late:arm({start:58,press:.7,cover:.8}),Rush:arm({start:2,slow:1.2,press:.55,range:420})}
if(import.meta.main){
 const levels={}
 run('screen',{bench:learning,seed:1793700000,n:2,conditions:core,players},(q,k)=>{
  if(k==='Restored')return {observe(s){
   const list=levels[q.enemy]??=[]
   if(s.certainty>=2&&s.t<60)list.push(s.level)
  }}
 })
 const summary=Object.fromEntries(Object.entries(levels).map(([k,a])=>[k,[a.length,a.sort((x,y)=>x-y)[a.length>>1]]]))
 save('season7/corona/levels.json',summary)
 console.log(summary)
}
