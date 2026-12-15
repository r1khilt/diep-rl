import {read} from '../../season6/common.js'
const load=name=>read('season7/'+name+'.json')
export const Beacon=read('models/beacon.json')
export const rivals={Tidal:read('models/tidal.json'),Cover:load('phase/cover'),Flip:load('adapt/flip'),
 Direct:load('flank/direct'),Stream:load('flank/wild'),Gale:load('wild/gale'),Maple:read('models/maple.json'),
 Quay:load('quay/balanced'),Orbit:read('models/orbit.json'),Sprayer:{build:{tank:29,stats:[5,7,7,7,7,0,0,0]},pilot:{}}}
const wrap=drift=>({...Beacon,drift})
export const variants={Beacon,Drift:wrap({})}
const both=p=>wrap({fan:p,stream:p})
Object.assign(variants,{
 Shift:both({blend:0}),Max:both({blend:1,sharp:2}),Soft:both({blend:1,sharp:.65,center:1}),
 Fixed:both({fixed:5,blend:.6}),Late:both({fixed:7,blend:.4}),Lead:both({lead:.85,extra:1}),
 Dash:wrap({stream:{gap:0,orbit:0},fan:{gap:200,move:1}}),
 Drive:wrap({stream:{aim:0},fan:{gap:285,move:1,aim:0}}),
 Orbit:wrap({stream:{gap:200,orbit:1.6},fan:{gap:300,move:1,orbit:1.8}}),
 Sight:both({move:0}),Close:both({gap:55,orbit:0,move:1}),Stay:both({gap:365,orbit:.9,move:1})
})
const combo=(stream,fan={})=>wrap({stream,fan})
Object.assign(variants,{
 Sail:combo({gap:200,orbit:1.6},{blend:1,sharp:2}),
 Wide:combo({gap:245,orbit:2.6,turn:29},{blend:1,sharp:.65,center:1}),
 Dusk:combo({move:0,blend:1,sharp:2},{blend:1,sharp:2}),
 Hook:combo({gap:185,orbit:1.8,turn:56,lead:.65},{blend:.5,sharp:1.4}),
 Clamp:combo({gap:205,orbit:1.55,lock:.95},{blend:.8,sharp:1.15,center:2}),
 Coast:combo({move:0,lead:.2,extra:-1.65},{lead:.28,extra:-1.6}),
 Wave:combo({gap:190,orbit:1.7,lock:1.8,turn:50},{lead:.55,extra:-.5})
})
const orbit={gap:200,orbit:1.6}
Object.assign(variants,{
 Swift:combo({...orbit,spin:1},{spin:1}),
 Waver:combo({...orbit,spin:3},{spin:3}),
 Duck:combo({...orbit,danger:2},{danger:1}),
 Roll:combo({...orbit,danger:5,turn:29},{danger:5}),
 Coastline:both({move:0,danger:3,margin:15}),
 Ebb:combo({...orbit,danger:1.2,margin:31,lead:.6},{danger:.5,lead:.35}),
 Cut:combo({...orbit,danger:3,queue:0},{danger:2,queue:0}),
 Snap:combo({...orbit,spin:2,danger:3},{spin:2,blend:.8}),
 Crowd:combo({gap:125,orbit:.65,danger:2,spin:1},{spin:2,sharp:2})
})
variants.Blend=combo(variants.Wide.drift.stream,variants.Hook.drift.fan)
export function constant(w){
 return wrap(Object.fromEntries(['fan','stream'].map(k=>[k,w.drift[k]===false?false:{...w.drift[k],fixed:5}])))
}
variants.BlendFixed=constant(variants.Blend)
variants.CoastlineFixed=constant(variants.Coastline)
