import {mirror} from './mirror.js'
import {createFactory} from './factory/index.js'
import {createStream} from './stream/index.js'
import {createAdapt} from '../adapt/index.js'

export function createJetty(weights,side,pilot){
  const {jetty,build}=weights
  if(build?.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Jetty requires the standard Squall build')
  if(jetty.mirror)pilot=createAdapt({build,adapt:{spin:1}},side,pilot,mirror(jetty.mirror))
  if(jetty.factory)pilot=createFactory(weights,side,pilot)
  if(jetty.stream)pilot=createStream(weights,side,pilot)
  return pilot
}
