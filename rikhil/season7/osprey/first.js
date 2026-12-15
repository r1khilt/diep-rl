import {survey,run} from './run.js'
import {build} from '../builds.js'
export const make=(osprey={},stats='57777000')=>({build:build(52,[...stats].map(Number)),osprey})
export const pilots={Early:survey.Early,Factory:survey.Factory,Release:make({auto:'all'}),Hidden:make({auto:'away'}),Remember:make({auto:'memory'}),Close:make({auto:'near'}),
 Auto2:make({auto:'all',count:2}),Late:make({auto:'all',wait:75}),Pulse:make({auto:'pulse'}),
 Split:make({quay:{flank:300,depth:80,pulse:0}}),Pin:make({quay:{flank:90,depth:-80,pulse:0}})}
if(import.meta.main)await run('first',pilots,1640100000,4,1100)
