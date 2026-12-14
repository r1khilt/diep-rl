// Danny's observation code, compiled into the same bundle as the pinned
// upstream server so its entity checks see the same classes. Observation.ts,
// Tanks.ts and Bots.ts (his scripted opponents, used only to check the port)
// are unmodified copies of danny/sim/src/Headless at 19c2ca8, the version his
// fix3 checkpoint was trained with (AGPL-3.0, like diepcustom).
// Copies keep the exported weights matched if his folder moves on.
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('./headless/', import.meta.url))

export const dannyExports = `
  export { writeObservation, snapshotWorld, maskedClassIds, OBS_DIM } from '${dir}Observation'
  export { parseBuild, defaultBuildFor } from '${dir}Tanks'
  export { BotBrain } from '${dir}Bots'
`

// His files import the engine as ../Entity/..., ../Const/... from inside src/Headless.
export function dannyPlugin(src) {
  return {
    name: 'danny-headless',
    setup(api) {
      api.onResolve({ filter: /^\.\.\// }, args => {
        if (args.importer.startsWith(dir)) return api.resolve('./' + args.path.slice(3), { resolveDir: src, kind: args.kind })
      })
    }
  }
}
