import {read} from '../../season6/common.js'
export const Summit=read('models/summit.json')
export const rivals={
  Kestrel:read('models/kestrel.json'),Duelist:read('season7/duelist/local.json'),
  Surge:read('season7/duelist/surge.json'),Shadow:read('season7/duelist/shadow.json'),
  Cover:read('season7/phase/cover.json'),Pulse:read('models/pulse.json'),
  Sparrow:read('season7/recipes/elite.json').bench.Sparrow,
  Echo:read('models/echo.json'),Breach:read('models/breach.json')
}
const wrap=ripple=>({...Summit,ripple})
const helm={gap:325,orbit:.6,margin:27,turn:62,aim:.5}
export const variants={...rivals,Summit,
  Ripple:wrap({}),
  Splice:wrap({aim:1}),
  Veil:wrap({aim:1,move:false}),
  Glass:wrap({gap:405,margin:23,burst:1}),
  Bore:wrap({gap:235,margin:17,burst:1.8}),
  Hook:wrap({gap:280,turn:26,orbit:1.7,aim:.6}),
  Helm:wrap(helm),
  Blind:wrap({...helm,rate:0}),
  Straight:wrap({...helm,aim:0}),
  Tide:wrap({gap:240,margin:18,burst:1.8,reserve:.68}),
  Break:wrap({gap:210,margin:17,burst:2,reserve:.76,withdraw:210,guard:.9}),
  Swell:wrap({gap:255,margin:18,burst:2,reserve:.7,guard:1.7}),
  Float:wrap({gap:285,margin:24,burst:1.6,reserve:.66,guard:.65}),
  Warp:wrap({gap:235,margin:19,reserve:.8,withdraw:260,guard:.5,turn:28,orbit:1.55}),
  Curl:wrap({gap:255,margin:24,reserve:.63,withdraw:245,guard:.35,aim:1}),
  Slip:wrap({gap:270,margin:20,burst:2.7,reserve:.73,withdraw:240,guard:1.1,orbit:.45,turn:55})
}
