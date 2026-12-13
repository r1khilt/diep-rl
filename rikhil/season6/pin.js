import {quiet,tempo,stats} from './quiet.js'
import {read,save} from './common.js'
const scan=read('dashboard/s6-scan.json').history
const anchor=scan.find(r=>r.name==='Anchor').p
const variant=(cut,over={},drive=.9,gap=95)=>({...anchor,tempo:{...anchor.tempo,...over,pin:{drive,gap,cut}}})
const options={Anchor:anchor,Pin:variant(0),Inside:variant(.095),Outside:variant(-.095),Press:variant(.055,{distance:250,anchor:1.6,margin:7}),Steady:variant(.075,{distance:255,spin:.08,margin:12,anchor:2},.4,45)}
const file='dashboard/s6-pin.json'
const history=[]
for(const [name,p] of Object.entries(options)){
 const games=await quiet(Array.from({length:14},(_,i)=>({policies:[p,tempo],seat:i%2,seed:15100000+(i>>1),limit:1500})))
 history.push({name,p,...stats(games)})
 save(file,{history,stage:'Screening',updated:Date.now()})
}
const rank=r=>r.w-1.25*r.l+.018*(r.dealt-r.taken)
const winner=history.slice().sort((a,b)=>rank(b)-rank(a))[0]
save('models/inside.json',winner.p)
save(file,{history,stage:'Selected',winner:winner.name,updated:Date.now()})
