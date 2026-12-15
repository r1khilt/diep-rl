// Public rules only, loaded from the same pinned data as the game.
import {readFileSync} from 'node:fs'
export const types=JSON.parse(readFileSync(new URL('../diepcustom/src/Const/TankDefinitions.json',import.meta.url)))
const paths=new Map([[0,[0]]])
for(const [id,path] of paths) for(const next of types[id].upgrades){
  if(!paths.has(next)&&types[next]&&!types[next].flags.devOnly&&types[next].levelRequirement<=45)
    paths.set(next,[...path,next])
}
export const legal=[...paths.keys()].sort((a,b)=>a-b)
export const route=id=>paths.get(id)?.slice()
export const glass=[7,7,7,7,5,0,0,0]
export function build(tank,stats=glass) {
  const t=types[tank]
  if(!paths.has(tank)||!Array.isArray(stats)||stats.length!==8||
     stats.some((v,i)=>!Number.isInteger(v)||v<0||v>t.stats[i].max)||
     stats.reduce((s,v)=>s+v,0)!==33)throw RangeError('Illegal duel build '+tank+' / '+stats)
  return {tank,stats:[...stats]}
}
export function preset(tank){
  const stats=[36,38,51].includes(tank)?[10,0,0,0,0,10,10,3]:
    tank===50?[3,10,10,10,0,0,0,0]:
    [12,11,17,26].includes(tank)?[7,5,7,7,7,0,0,0]:glass
  return build(tank,stats)
}
export const z=.55/1.01**22
export const size=50*1.01**44*z
export const accel=move=>z*2.55*1.07**move/1.015**44
