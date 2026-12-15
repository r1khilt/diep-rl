// Stand-alone injection for Vortex's regular PrismArc expert only.
import {createAgent} from '../../season4/agents.js'
import {createArc} from '../spindle/rock/index.js'
import {createLuff} from '../luff/index.js'
import {createTrim} from '../trim/index.js'
import {createBallast} from '../ballast/index.js'
import {createSextile} from '../sextile/index.js'
import {createRudder} from '../rudder/index.js'
import {createGust} from '../gust/index.js'
import {createPrismArc} from '../prismarc/index.js'
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {z,accel} from '../builds.js'
import {rhythm} from '../breakwater/fan.js'
import {field} from '../breakwater/field.js'
import {paths,move,fire} from '../breakwater/plan.js'
import {defaults} from '../breakwater/index.js'
import {residual} from '../gyre/policy.js'
import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {geometry,encode,createIntercept} from '../intercept/index.js'
import {compile as original} from '../intercept/network.js'
import {sequence,plan} from '../orbitals/index.js'
import {compile} from '../orbitals/network.js'
import {contacts,dualPlan,discount} from './wings.js'

export const arms=['Vortex','None','Recomputed','Both']
const speed=10*accel(0),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Preserve Breakwater's camera, recognition and field histories. The first
// pass proposes aim only. Intercept and Orbitals do not use the movement
// proposal, so Gyre and the nine-way move can be deferred until after them.
function prepare(side,p,pilot){
  const edge=side*z/2,watch=observe(edge),confirm=recognize(),pulse=rhythm(),bank=field()
  const free={...p,couple:0}
  let first,previous,ax=0,ay=0
  return f=>{
    const base=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,base),seen=confirm(f,t)
    if(!s||!seen||s.lag)return {aim:base}
    const timing=pulse(f,s)
    if(previous&&previous.t===t-1){
      ax=.61*ax+.39*(s.vx-.9*previous.vx)
      ay=.61*ay+.39*(s.vy-.9*previous.vy)
    }else ax=ay=0
    const norm=Math.max(.1*speed,Math.hypot(ax,ay))
    s.ax=ax/norm;s.ay=ay/norm
    previous={vx:s.vx,vy:s.vy,t}
    if(t<p.warm||s.d>700)return {aim:base}
    // With future=0, field.emit never reads a remembered aim.
    const rows=bank.project(f,s,timing,p)
    const near=paths(s,rows.foes,false,p,speed,edge)
    const far=paths(s,rows.allies,true,p,speed,edge)
    const aim=fire(s,base,rows,far,free,speed,edge,near)
    return {aim,s,near,far,foes:rows.foes}
  }
}

function regular(w,side,arm,stats){
  const {breakwater,orbitals,intercept,...rest}=w
  const p={...defaults,...breakwater},edge=side*z/2,both=arm==='Both'
  if(!p.gyre||!p.move||p.future!==0||p.refraction||p.fjord||p.veer||
    intercept.mode!=='learned'||orbitals.blind||orbitals.record)throw Error('Expected regular Vortex')
  const pilot=createAgent(rest,side),start=prepare(side,p,pilot)
  let ctx,first,last,action
  const middle=createIntercept(w,side,f=>(ctx=start(f)).aim)
  const read=camera(side),clock=calibrator(),bank=field(),pulse=rhythm(),seq=sequence()
  const net=compile(orbitals.model),prior=original(intercept.net),history=new Array(32)
  const params={...p,tie:intercept.tie??.025}
  function finish(f,a,geo,angle){
    if(!ctx.near)return a
    const {s,near,far,foes}=ctx
    if(geo&&arm!=='None'){
      const paid=new Float64Array(foes.length)
      contacts(s,geo,angle,foes,p,both,paid)
      if(paid.some(x=>x>0)){
        stats.credits++
        discount(near,foes,paid,p.couple)
      }
    }
    const v=residual(p.gyre,s,near.pressure,far.pressure,f.healthFraction,edge)
    const motion={...p,gap:p.gap+v.gap,danger:p.danger*v.avoid,hold:p.hold+v.trust,lateral:v.lateral}
    return move(s,a,near,far,motion,edge)
  }
  return f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=middle(f),s=read(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    if(!s){history.fill(undefined);seq.reset();return action=finish(f,a)}
    history[t&31]={x:s.x+s.rx,y:s.y+s.ry,t,vx:s.vx,vy:s.vy}
    const timing=pulse(f,s),slot=(t+2+lock.period-lock.offset)%lock.period,g=lock.times.indexOf(slot)
    const active=g>=0&&a.fire&&t>=64&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!active)
    if(!active)return action=finish(f,a)
    stats.active++
    const geo=geometry(s,g,a,rows.arc)
    const near=paths(s,rows.foes,false,params,speed,edge)
    const core=encode(s,history,geo,edge,rows)
    const forecast=net(core.concat(seq.observe(s,geo,lock,near.pressure)),prior(core))
    const choose=both&&g?dualPlan:plan
    const angle=choose(s,geo,forecast,rows.foes,params,rows.arc)
    seq.commit(s,geo,angle)
    const target=wrap(geo.line+geo.tilt+angle)
    const out=angle===geo.base?a:{...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
    if(ctx.near&&(out.aimX!==ctx.aim.aimX||out.aimY!==ctx.aim.aimY))stats.revised++
    return action=finish(f,out,geo,angle)
  }
}

export function createOutrigger(w,side,arm){
  if(!arms.includes(arm))throw Error('Unknown Outrigger arm')
  if(arm==='Vortex')return createAgent(w,side)
  const stats={selected:0,active:0,revised:0,credits:0,overrides:0}
  const {pilot,arc}=w,level=w.build.stats[4]
  let latest,tick
  const inner=createBallast(pilot,side,model=>{
    const {sextile,rudder,gust,prismarc,...base}=model
    if(prismarc.rules.regular!=='Gyreregular'||level!==5)throw Error('Expected deployed Vortex')
    const select=createPrismArc(prismarc,side,createAgent(base,side),(expert,size)=>{
      if(expert!==prismarc.experts.Gyreregular)return createAgent(expert,size)
      stats.selected++
      const act=regular(expert,size,arm,stats)
      return f=>{tick=f.tick;return latest=act(f)}
    })
    return createSextile(sextile,side,createRudder(rudder,side,createGust(gust,side,select)))
  })
  const outer=createArc(arc,side,createLuff(pilot.luff,side,createTrim(pilot.trim,side,inner,level),level))
  const act=f=>{
    const a=outer(f)
    if(latest&&f?.tick===tick&&(a.aimX!==latest.aimX||a.aimY!==latest.aimY))stats.overrides++
    return a
  }
  act.stats=stats
  return act
}
