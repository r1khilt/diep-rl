import {read,save} from '../../season6/common.js'
import {variants,roster} from '../swell/variants.js'
const {Kestrel,Cover,Duelist,Helm,Echo,Sparrow,Breach,Shadow,Pulse,Surge}=roster
export const recipe={seed:933000000,pilot:variants.Ribbon,
  train:{Kestrel,Cover,Duelist,Helm,Echo,Sparrow},held:{Breach,Shadow,Pulse,Surge},
  modes:['standard','arena','open'],limit:960}
if(import.meta.main)save('runs/s7/parallax-in.json',recipe)
