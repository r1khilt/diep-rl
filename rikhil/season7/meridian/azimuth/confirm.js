import {arms} from './spring.js'
import {options} from './fast.js'
import {Guard,run} from './bench.js'
import {panels,plan} from './fields.js'
export const players={Guard:[Guard],Raw:arms.Raw,Still:arms.Still,Linear:arms.Linear,Azimuth:options.Spring,Four:arms.Four}
if(import.meta.main)for(const name of process.argv.slice(2))run(name,plan(name),players,panels[name][2])
