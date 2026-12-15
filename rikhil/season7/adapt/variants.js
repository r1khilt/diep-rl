import {read} from '../../season6/common.js'
export const Tidal=read('models/tidal.json'),Still=read('season7/breakwater/safe-still.json'),Safe=read('season7/breakwater/safe.json')
export const rivals={Tidal,Cover:read('season7/phase/cover.json'),Flow:read('season7/undertow/flow.json'),Duelist:read('season7/duelist/local.json')}
const wrap=adapt=>({...Tidal,adapt})
export const variants={...rivals,Still,Safe,
 Guard:wrap({fallback:true}),Tune:wrap({}),Flip:wrap({spin:1}),Scale:wrap({scale:1}),
 Wind:wrap({threshold:.018,scale:1}),Catch:wrap({spin:1,threshold:.018,scale:1}),
 Tilt:wrap({intercept:1,couple:.7,protect:3.3,spin:1,scale:1}),Slide:wrap({move:0,scale:1,spin:1})}
