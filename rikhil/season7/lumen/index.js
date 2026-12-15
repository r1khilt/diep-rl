// Offset inference from public release signatures. The pilot receives no
// timing labels. A single non-two-tick interval disables the correction.
import {clock} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
import {forecast} from '../monsoon/index.js'
import {fan} from '../prismarc/fan.js'
import {narrow as detectNarrow} from '../kittiwake/narrow.js'
import {z} from '../builds.js'
import strict from '../kittiwake/strict.json' with {type:'json'}

const valid=b=>b?.tank===42&&b?.stats?.join()==='0,7,7,7,5,4,3,0'
const fields=['lead','shift','stable','hidden','from','until','mirror','narrow','motion','warm','kind','stay','decay','parity']
export const make=(pilot,params={})=>({build:pilot.build,pilot,lumen:params})
export function createLumen({build,pilot,lumen:p},side,create,external){
  // A separate learned correction may cover even offsets over the original
  // odd-only deployment. A repeated or overlapping Lumen stage is invalid.
  const separate=external&&p?.parity==='even'&&(pilot?.lumen?.parity??'odd')==='odd'
  if(!valid(build)||!valid(pilot?.build)||pilot.lumen&&!separate||!Number.isFinite(side)||side<=0||
    !p||typeof p!=='object'||Array.isArray(p)||p.from<3||Object.keys(p).some(k=>!fields.includes(k))||
    ('motion' in p&&(!p.motion||typeof p.motion!=='object'||Array.isArray(p.motion))))throw Error('Invalid Lumen configuration')
  return retime(create(pilot,side),side,p,external,5)
}
// The shared tracker also serves slower legal Spread Shot builds. A Vega
// stage can cover offset two, which the original Lumen configuration forbids.
export function retime(base,side,p,external,level,self){
  const {stable=6,lead=.4,shift=true,hidden=18,from=3,until=11,warm=36,
    mirror=true,narrow=false,kind='all',stay=.13,decay=.68,parity='odd'}=p
  if(![stable,hidden,from,until,warm].every(Number.isSafeInteger)||stable<1||hidden<0||warm<0||
    from<2||until>15||until<from||![lead,stay,decay].every(v=>Number.isFinite(v)&&v>=0&&v<=2)||
    !['odd','even','all'].includes(parity)||decay>1||![mirror,narrow,shift].every(v=>typeof v==='boolean')||
    !['all','mirror','other','simple'].includes(kind))throw Error('Invalid Lumen rule')
  const motion=external??(p.motion&&forecast({...p.motion,choice:'exact',from,shift},side))
  const timer=clock(),edge=side*z/2,peer=fan(),small=detectNarrow()
  const rule={...strict.routes.sampled,lead,stay}
  const weights=new Float64Array(15)
  const stats={at:-1,changes:0,eligible:0,offset:-1,irregular:false}
  let last,out,target,prior,consistent=0,mirrorSeen=false,blocked=false
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    if(last!==undefined&&f.tick-last!==2)stats.irregular=true
    last=f.tick
    const a=out=base(f)
    if(stats.irregular)return out
    const s=timer.observe(f),offset=s.c.offset
    const projected=self?.observe(s,a)??s
    const finish=v=>out=timer.remember(s,v)
    motion?.observe(f)
    if(!mirrorSeen&&peer(f))mirrorSeen=true
    const typical=small(f)
    const b=f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
    if(kind==='simple'&&f.entities.some(q=>!q.self&&q.color===15&&q.sides!==1))blocked=true
    if(b){
      const x=s.x+b.x,y=s.y+b.y,h=s.t-target?.t,w=h<=8?decay**h:0
      target={x,y,t:s.t,u:w?w*target.u+(1-w)*(x-target.x)/h:0,v:w?w*target.v+(1-w)*(y-target.y)/h:0}
    }
    consistent=offset===prior?consistent+1:1
    prior=offset
    if(!s.half||!a.fire||s.t<warm||!target||s.t-target.t>hidden||s.c.points<4||consistent<stable||
        (parity!=='all'&&offset%2!==+(parity==='odd'))||offset<from||offset>until||blocked||!mirror&&mirrorSeen||!narrow&&typical||
        kind==='mirror'&&!mirrorSeen||kind==='other'&&mirrorSeen)return finish(a)
    stats.eligible++
    stats.offset=offset
    weights.fill(0)
    weights[offset-2]=weights[offset-1]=1
    const bAim=optimize(rule,projected,target,a,self?.targetEdge??edge,weights,motion?.proposal(offset)??{shift},level)
    if(bAim!==a){
      stats.changes++
      if(stats.at<0)stats.at=s.t
    }
    return finish(bAim)
  }
  act.report=()=>({...stats})
  return act
}
