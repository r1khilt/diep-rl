import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as engine from '../../sim/engine.js'
import {digest,sha} from './protocol.js'

const bytes=path=>readFileSync(new URL('../../'+path,import.meta.url))
export function runtime(paths){
  // The disposable Linux package replaces esbuild with the exact compiled
  // game. Compare its bytes and the common engine implementation separately.
  const body=bytes('sim/engine.js').toString()
  const marker=body.indexOf('// Mulberry32')
  assert.ok(marker>=0)
  const game=Reflect.get(engine,'offlineSource')??bytes('sim/server.cjs')
  const values=paths.map(path=>{
    assert.match(path,/^(?:[a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_-]+\.js$|^diepcustom\/src\/Const\/TankDefinitions\.json$/)
    assert.doesNotMatch(path,/(^|\/)(runs|population|blind)\//i)
    return [path,sha(bytes(path))]
  })
  return {paths,digest:digest([sha(game),sha(body.slice(marker)),...values])}
}
