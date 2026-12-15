import {preview,Formation,gear} from './panel.js'
import {quay} from './index.js'
const pilots={Formation,Quay:quay(),Fast:quay(gear[2]),Pace:quay(gear[6]),
  Long:quay(gear[6],{depth:205,flank:115}),Nest:quay(gear[6],{depth:288,flank:130}),
  Guard:quay(gear[6],{depth:312,flank:45,avoid:.3}),Short:quay(gear[6],{depth:52,flank:117}),
  Wide:quay(gear[2],{depth:146,flank:192}),Pin:quay(gear[2],{depth:134,flank:40}),
  Side:quay(gear[6],{depth:142,flank:135,brake:10}),Dash:quay(gear[7]),
  Cover:quay(gear[6],{depth:175,flank:86,avoid:0}),Aim:quay(gear[6],{depth:150,lead:1.1,flank:91,extra:1}),
  Arc:quay(gear[4],{depth:144,flank:140,brake:7})}
const modes=['standard','arena','open'],seed=925120000,n=5
console.log(JSON.stringify(await preview({pilots,modes,seed,n})))
