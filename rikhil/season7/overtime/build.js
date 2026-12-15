// Change only how the last three stats are split. The controller keeps
// its original calibration. The outer build is what both simulators spawn.
import {build} from '../builds.js'

export function allocate(pilot,body,hp,regen){
  const b=pilot?.build
  if(b?.tank!==42||!Array.isArray(b.stats)||pilot.vital||
     ![2,5,7].includes(b.stats[4])||b.stats.slice(1,4).join()!=='7,7,7')
    throw Error('Expected a frozen Spread Shot pilot')
  build(b.tank,b.stats)
  const next=build(b.tank,[...b.stats.slice(0,5),body,hp,regen])
  return {build:next,pilot,vital:true}
}
export function createVital(packet,side,create){
  if(packet.vital!==true||Object.keys(packet).sort().join()!=='build,pilot,vital'||
     !Number.isFinite(side)||side<=0)throw Error('Invalid durability assignment')
  const b=packet.build
  build(b.tank,b.stats)
  const expected=allocate(packet.pilot,...b.stats.slice(5))
  if(b.tank!==42||b.stats.join()!==expected.build.stats.join())
    throw Error('Changed Spread Shot mechanics')
  return create(packet.pilot,side)
}
