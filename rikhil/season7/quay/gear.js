import {preview,Formation} from './panel.js'
import {quay} from './index.js'
const pilots={Formation}
const choices=['57777000','77775000','57775020','77773020','47777010',
  '37777020','27777030','47775030','67774020','57773040','17777040',
  '37774050','07777050','07775070','77771040','47771070','27773070']
for(const digits of choices)pilots[digits]=quay(Array.from(digits,Number),{depth:111,flank:122,brake:8})
const modes=['standard','arena','open'],seed=925130000,n=4
console.log(JSON.stringify(await preview({pilots,modes,seed,n})))
