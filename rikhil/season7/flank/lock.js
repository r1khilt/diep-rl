import {read} from '../../season6/common.js'
const [winner,runner]=read('season7/flank/select.json').results
export const Flank=winner.player,Swift=runner.player
export const Wild={build:Flank.build,wild:Flank.flank}
if(import.meta.main)console.log(JSON.stringify(process.argv[2]==='wild'?Wild:Flank))
