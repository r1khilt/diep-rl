import {recipe as parent} from '../parallax/config.js'
import {save} from '../../season6/common.js'
export const spec={...parent,seed:970000000,limit:432}
if(import.meta.main)save('runs/s7/contrast-in.json',spec)
