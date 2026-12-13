// A minimal WebSocket server endpoint (RFC 6455) for the local arena. The
// upstream server uses uWebSockets.js, which has no build for Node 26. This
// covers what one browser tab needs: binary messages, ping, pong and close.
// No extensions or subprotocols are negotiated.
import { createHash } from 'node:crypto'

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

// Completes the handshake and returns an object with the uWebSockets methods
// the upstream Client uses: send, close and getUserData.
export function accept(req, socket, head, { message, close }, data = {}) {
  const key = req.headers['sec-websocket-key']
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') {
    socket.destroy()
    return null
  }
  const digest = createHash('sha1').update(key + GUID).digest('base64')
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + digest + '\r\n\r\n')
  socket.setNoDelay(true)
  let buffer = head?.length ? Buffer.from(head) : Buffer.alloc(0), parts = [], kind = 0, closed = false
  const frame = (opcode, payload) => {
    if (socket.destroyed) return
    const n = payload.length, header = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10)
    header[0] = 0x80 | opcode
    if (n < 126) header[1] = n
    else if (n < 65536) { header[1] = 126; header.writeUInt16BE(n, 2) }
    else { header[1] = 127; header.writeBigUInt64BE(BigInt(n), 2) }
    socket.write(Buffer.concat([header, payload]))
  }
  const finish = code => {
    if (closed) return
    closed = true
    socket.destroy()
    close(code)
  }
  const ws = {
    // The upstream writer reuses one buffer, so the data is copied here.
    send(bytes) { if (!closed) frame(2, Buffer.from(bytes)) },
    close() {
      if (closed) return
      frame(8, Buffer.from([0x03, 0xe8]))
      socket.end()
      finish(1000)
    },
    getUserData: () => data
  }
  socket.on('data', chunk => {
    buffer = buffer.length ? Buffer.concat([buffer, chunk]) : chunk
    while (buffer.length >= 2) {
      const fin = buffer[0] & 0x80, opcode = buffer[0] & 0x0f, masked = buffer[1] & 0x80
      let length = buffer[1] & 0x7f, at = 2
      if (length === 126) {
        if (buffer.length < 4) return
        length = buffer.readUInt16BE(2); at = 4
      } else if (length === 127) {
        if (buffer.length < 10) return
        length = Number(buffer.readBigUInt64BE(2)); at = 10
      }
      if (length > 1 << 20) return finish(1009)
      if (buffer.length < at + (masked ? 4 : 0) + length) return
      const mask = masked && buffer.subarray(at, at + 4)
      if (masked) at += 4
      const payload = Buffer.from(buffer.subarray(at, at + length))
      if (mask) for (let i = 0; i < length; i++) payload[i] ^= mask[i & 3]
      buffer = buffer.subarray(at + length)
      if (opcode === 8) return ws.close()
      if (opcode === 9) { frame(10, payload); continue }
      if (opcode === 10) continue
      if (opcode !== 0) kind = opcode
      parts.push(payload)
      if (!fin) continue
      const whole = parts.length === 1 ? parts[0] : Buffer.concat(parts)
      parts = []
      message(whole.buffer.slice(whole.byteOffset, whole.byteOffset + whole.length), kind === 2)
    }
  })
  socket.on('close', () => finish(1006))
  socket.on('error', () => finish(1006))
  return ws
}
