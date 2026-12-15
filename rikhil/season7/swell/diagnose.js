// Score previous predictions before assimilating the next camera image.
// Missing, destroyed or offscreen pellets are counted as misses.
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {observe} from '../vtrace/index.js'
import {tracks} from './track.js'
import {forecast} from '../ripple/lanes.js'
import {variants} from './variants.js'
import {z} from '../builds.js'
import {timing} from './clock.js'
import {shot} from '../phase/lock.js'

function verify(f,list,dt,predict){
  const edges=[]
  for(const q of list)for(const o of f.entities){
    if(o.self||o.sides!==1||o.color!==(q.ally?2:15)||o.radius!==q.r)continue
    const x=q.x+(predict?q.px[dt]-q.ax:0),y=q.y+(predict?q.py[dt]-q.ay:0)
    const d2=(x-f.gridX-o.x)**2+(y-f.gridY-o.y)**2
    if(d2<12**2)edges.push({q,o,d2})
  }
  edges.sort((a,b)=>a.d2-b.d2)
  const used=new Set()
  for(const {q,o} of edges)if(!used.has(o)&&!used.has(q)){used.add(o);used.add(q)}
  return used.size/2
}

const make=duelWorker()
for(const [j,mode] of ['arrival','lag'].entries()){
  let checked=0,hit=0,staticHit=0,events=0,correct=0,frames=0
  for(let i=0;i<4;i++){
    const q=options(940505000+j*4+i,mode),policy=variants.Helm
    const sim=make(q,j?'center':'arrival',[policy.build,policy.build])
    const a=createAgent(policy,q.side),b=createAgent(policy,q.side),watch=observe(q.side*z/2),timer=timing()
    let [f,g]=sim.observe(),held,other,start,last,old=[],prior
    const commands=[]
    for(let n=0;n<700;n++){
      if(f&&!f.alive||g&&!g.alive)break
      if(j||n%2===0){
        held=a(f);other=b(g)
        if(f&&last!==f.tick){
          last=f.tick
          const t=f.tick-(start??=f.tick),s=watch(f,t,held)
          const state=timer.observe(f,t)
          timer.remember(t,held)
          const row=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&o.x**2+o.y**2<73**2)
          const event=shot(row)
          if(t>70&&event&&commands.length){
            const choices=commands.filter(c=>c.active&&c.t<t)
            choices.sort((a,b)=>Math.abs(a.t+a.delay-t)-Math.abs(b.t+b.delay-t))
            if(choices.length&&Math.abs(choices[0].t+choices[0].delay-t)<=1){
              events++;correct+=Number(choices[0].group===event.group)
            }
          }
          if(state)commands.push({t,...state})
          if(commands.length>10)commands.shift()
          if(s){
            const dt=t-prior
            if(dt>=1&&dt<=5&&t>70){
              const list=old.filter(q=>q.paired&&q.px&&q.ax**2+q.ay**2<480**2)
              checked+=list.length
              hit+=verify(f,list,dt,true)
              staticHit+=verify(f,list,dt,false)
              frames++
            }
            old=tracks(f,old,dt,s,{fresh:true});prior=t
            forecast(old)
          }
        }
      }
      ;[f,g]=sim.step([held,other])
    }
  }
  console.log(mode,{frames,checked,hit,staticHit,events,correct})
}
