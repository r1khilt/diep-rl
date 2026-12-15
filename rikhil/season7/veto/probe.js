import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {variants} from '../swell/variants.js'
import {instrument} from './view.js'
const make=duelWorker()
const {ripple,swell,...summit}=variants.Ribbon
const policy={...summit,veto:{ripple,swell}}
for(const [i,condition] of ['standard','arrival','lag'].entries()){
  const results={seen:0,different:0,forward:0,against:0,burst:0,commits:0,eligible:0}
  for(const [j,enemy] of ['Summit','Cover','Duelist','Sparrow','Echo','Fast'].entries()){
    const opt=options(942500000+100*i+j,condition),rival=variants[enemy]
    const sim=make(opt,i===1?'arrival':'center',[summit.build,rival.build])
    const pilot=createAgent(summit,opt.side),ref=createAgent(variants.Ribbon,opt.side)
    const watch=instrument(policy,opt.side,pilot),b=createAgent(rival,opt.side)
    let [f,g]=sim.observe(),prev,a,other,last=-Infinity,count=0
    for(let t=0;t<1100;t++){
      if(f&&!f.alive||g&&!g.alive)break
      if(i!==1||t%2===0){
        const q=watch(f)
        a=q.action
        if(JSON.stringify(a)!==JSON.stringify(ref(f)))throw Error('Frozen pilot changed')
        other=b(g)
        if(q.kind&&q.t!==prev){
          prev=q.t
          results.seen++
          if(q.action.dx!==q.base.dx||q.action.dy!==q.base.dy)results.different++
          if(q.full?.burst)results.burst++
          if(q.radial>.15){
            results.forward++
            if(q.radial-q.dodge>.45){
              results.against++
              if(q.t-last>=56){
                last=q.t
                results.commits++
                count++
              }
            }
          }
        }
      }
      ;[f,g]=sim.step([a,other])
    }
    if(count)results.eligible++
  }
  console.log(condition,results)
}
