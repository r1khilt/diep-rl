// A level-45 camera quantizes size to whole pixels. The two largest
// projectiles are visibly smaller than the player, often by just one pixel.
import {size} from './builds.js'
export function silhouette(o,scale) {
  if(o.sides===1&&o.radius===Math.round(size/scale))return 'body'
  if(o.sides===4&&o.radius===Math.round(size*.9/scale))return 'box'
  if(o.sides===1 && (o.radius===Math.round(size*.966/scale)||o.radius===Math.round(size*.714/scale)))return 'large'
  return 'other'
}
// Track one opponent's observable behavior across short gaps in visibility.
// Settings are sparse patches on the equipped controller. Every profile
// keeps the original stats and tank for the entire game.
export function observer(rules,base,scale){
  const profiles=Object.fromEntries(Object.entries(rules).map(([k,p])=>[k,{...base,...p}]))
  let artillery=-1000,factory=-1000,tri=-1000,round=-1000,seen=-1
  let rush=0,prev,fast=-1000,ring=false,enemyFormation=false
  return (f,t)=>{
    let body,small=0,triangles=0,nearby=0
    for(const o of f.entities){
      if(o.color!==15||o.self)continue
      const shape=silhouette(o,scale)
      if(shape==='body'){body=o;continue}
      if(shape==='box'){factory=t;body=o;continue}
      if(shape==='large')artillery=t
      else if(o.sides===3){
        triangles++
        if(Math.hypot(o.x,o.y)*scale<82)nearby++
      }
      else if(o.sides===1&&o.radius*scale<18)small++
    }
    // Distinguish a group that appeared around us from one sent
    // by a distant opponent. All red objects remain collision hazards.
    if(rules.ring&&t<=4&&nearby>=3){
      ring=true
      if(triangles>nearby)enemyFormation=true
    }
    if(triangles&&(!ring||enemyFormation||t>95||triangles>4))tri=t
    if(small)round=t
    if(body){
      if(seen<0)seen=t
      const x=(body.x+f.gridX)*scale,y=(body.y+f.gridY)*scale
      if(prev&&t-prev.t<=6){
        const speed=Math.hypot(x-prev.x,y-prev.y)/(t-prev.t)
        const closing=-((x-prev.x)*body.x+(y-prev.y)*body.y)/Math.max(1,Math.hypot(body.x,body.y))/(t-prev.t)
        rush=.8*rush+.2*closing
        if(speed>10&&rush>7)fast=t
      }
      prev={x,y,t}
    }
    const key=t-factory<200?'minions':
      t-artillery<100?'heavy':
      t-tri<100?'swarm':
      (t-fast<28||seen>=0&&t-seen>=5&&t-round>35)?'rush':
      t-round<35?'volley':'opening'
    if(ring&&t<(rules.ring?.until??0))return profiles.ring
    return profiles[key]||base
  }
}
// Guide the group around the line between the two players. As the
// first drones reach the target, bring the cursor back onto its path.
export function bend(p,allies,scale,nx,ny,d,t){
  if(!p.bend)return 0
  let near=d,side=0,n=0
  for(const a of allies){
    if(a.sides!==3||a.radius*scale>16)continue
    const u=a.x*scale,v=a.y*scale
    near=Math.min(near,Math.hypot(u-nx*d,v-ny*d))
    side+=nx*v-ny*u
    n++
  }
  const r=p.release??245
  const factor=Math.min(1,Math.max(0,(near-r)/(p.fade||120)))
  const sign=n&&Math.abs(side)>n*(p.lock??60)?Math.sign(side):
    p.flip&&Math.floor(t/p.flip)%2?-1:1
  return (sign<0?-1:1)*factor*p.bend
}
