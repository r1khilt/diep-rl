// Development-only calibration of the optical fan error. Opponent names are
// printed after simulation. They are never passed to the estimator.
import {read,save} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {observe} from '../vtrace/index.js'
import {z} from '../builds.js'
import {shadow} from './shadow.js'
const c=read(process.argv[2]??'runs/s7/duelist-pilot-in.json')
const rows=[],make=duelWorker()
for(const [enemy,rival] of Object.entries(c.rivals)){
  const sample=[]
  for(let i=0;i<24;i++){
    const seed=874500000+i,mode=c.modes[i%c.modes.length],opt=options(seed,mode)
    const seat=i%2,pair=seat?[rival,c.pilot]:[c.pilot,rival]
    const sim=make(opt,{standard:'center',open:'spread',arena:'arena'}[mode],pair.map(r=>r.build))
    const agents=pair.map(p=>createAgent(p,opt.side)),watch=observe(z*opt.side/2),track=shadow(z*opt.side/2)
    let frames=sim.observe(),last
    for(let t=0;t<135&&frames.every(f=>f.alive);t++){
      const actions=frames.map((f,i)=>agents[i](f)),f=frames[seat]
      const report=track(f,t,watch(f,t,actions[seat]))
      frames=sim.step(actions)
      if(report)last=report
      if(t>=80&&last?.n>=22)break
    }
    if(last?.n)sample.push({...last,enemy,seed,mode,seat})
  }
  rows.push(...sample)
  console.log(enemy,sample.map(x=>[x.n,x.error.toFixed(3),x.outliers].join('/')).join(' '))
}
save('runs/s7/duelist-profiles.json',rows)
