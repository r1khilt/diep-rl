import {createAdapt} from '../adapt/index.js'
import {createFactory} from './factory/index.js'
import {createStream} from './stream/index.js'
import {createMove} from './move/index.js'
import {build as legal} from '../builds.js'
import {createAim} from './aim.js'

export function createRiptide(weights,side,createAgent){
  const {riptide:p,...base}=weights
  const actual=legal(base.build.tank,base.build.stats)
  if(actual.tank!==42||actual.stats.slice(0,5).join()!=='0,7,7,7,7')throw Error('Riptide requires Squall movement and timing')
  // Passive stat trials have the same kinematics. The game equips actual
  // stats, while legacy motion code keeps its original calibration.
  const build={tank:42,stats:[0,7,7,7,7,3,2,0]}
  let pilot=createAgent({...base,build},side)
  const plan={}
  if(p.move)plan.steer=createMove(p.move,side)
  if(p.aim)plan.aim=createAim(p.aim)
  if(p.move||p.aim||p.mirror)pilot=createAdapt({build,adapt:{spin:1}},side,pilot,null,plan)
  if(p.stream)pilot=createStream(weights,side,pilot)
  if(p.factory)pilot=createFactory(weights,side,pilot)
  return pilot
}
