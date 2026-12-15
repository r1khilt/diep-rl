// Match the travel model to the equipped speed and the speed estimated
// from the opposing fan. The old chart remains the default on both sides.
import {z} from '../builds.js'
import {gauge} from '../knot/gauge.js'

export function chart(level,carry=.9){
  if(!Number.isInteger(level)||level<0||level>7||![0,.9].includes(carry))
    throw RangeError('Invalid Refraction speed or carry')
  const speed=20+3*level,cruise=speed*z
  const arc=Array.from({length:49},(_,h)=>z*(speed*h+(295+carry*speed)*(1-.9**h)))
  // A fresh track lacks a measured velocity. Invert the next-step
  // drag update so its first displacement is exactly arc[1].
  const initial=cruise+(arc[1]-cruise)/.9
  return Object.freeze({level,cruise,initial,arc:Object.freeze(arc)})
}
const maps=[0,.9].map(carry=>Array.from({length:8},(_,level)=>chart(level,carry)))
export function calibrate({level,own,other,carry=.9}){
  if(!Number.isInteger(level)||level<0||level>7||![0,.9].includes(carry)||
      typeof own!=='boolean'||typeof other!=='boolean'||!(own||other))
    throw Error('Invalid Refraction setting')
  const curves=maps[+!!carry]
  const watch=other?gauge():null
  let rival
  return {
    home:own?curves[level]:null,
    see(f){
      const q=watch?.(f)
      if(q?.confirmed&&q.accepted>=3&&q.accepted*2>q.n)rival=curves[Math.round(q.level)]
      return rival
    }
  }
}
