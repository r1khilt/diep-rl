import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { accept } from '../arena/socket.js'

test('arena socket echoes binary messages of every length encoding and closes cleanly', async () => {
  const closed = []
  const server = createServer()
  server.on('upgrade', (req, socket, head) => {
    const ws = accept(req, socket, head, {
      message: (buffer, binary) => { assert.ok(binary); ws.send(new Uint8Array(buffer)) },
      close: code => closed.push(code)
    }, { gamemode: req.url.slice(1) })
    assert.equal(ws.getUserData().gamemode, 'vanguard')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const client = new WebSocket('ws://127.0.0.1:' + server.address().port + '/vanguard')
  client.binaryType = 'arraybuffer'
  await once(client, 'open')
  for (const size of [1, 125, 126, 300, 65535, 70000]) {
    const sent = Uint8Array.from({ length: size }, (_, i) => (i * 7 + size) & 255)
    client.send(sent)
    const [{ data }] = await once(client, 'message')
    assert.deepEqual(new Uint8Array(data), sent)
  }
  client.close()
  await once(client, 'close')
  server.close()
  assert.equal(closed.length, 1)
})
