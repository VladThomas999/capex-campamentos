// ZIP sin librerías externas. Comprime con "deflate" usando lo que trae el navegador
// (CompressionStream); si el equipo no lo tiene, guarda sin comprimir ("store").
const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(b) {
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const enc = new TextEncoder()
const dec = new TextDecoder()

const canDeflate = typeof CompressionStream !== 'undefined'
async function pipe(data, stream) {
  const res = new Response(new Blob([data]).stream().pipeThrough(stream))
  return new Uint8Array(await res.arrayBuffer())
}
const deflate = (d) => pipe(d, new CompressionStream('deflate-raw'))
const inflate = (d) => pipe(d, new DecompressionStream('deflate-raw'))

// files: [{ name, data: string | Uint8Array }]
export async function zip(files) {
  const parts = []
  const cen = []
  let off = 0
  const d = new Date()
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)
  const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  for (const f of files) {
    const nb = enc.encode(f.name)
    const raw = typeof f.data === 'string' ? enc.encode(f.data) : f.data
    const crc = crc32(raw)
    let db = raw, method = 0
    if (canDeflate && raw.length > 512) {
      try { const z = await deflate(raw); if (z.length < raw.length) { db = z; method = 8 } } catch { /* sin comprimir */ }
    }
    const h = new DataView(new ArrayBuffer(30))
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true)
    h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true)
    h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nb.length, true)
    parts.push(new Uint8Array(h.buffer), nb, db)
    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true)
    c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true)
    c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nb.length, true)
    c.setUint32(42, off, true)
    cen.push(new Uint8Array(c.buffer), nb)
    off += 30 + nb.length + db.length
  }
  const cs = cen.reduce((a, b) => a + b.length, 0)
  const e = new DataView(new ArrayBuffer(22))
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true)
  e.setUint32(12, cs, true); e.setUint32(16, off, true)
  const all = [...parts, ...cen, new Uint8Array(e.buffer)]
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0))
  let p = 0
  for (const b of all) { out.set(b, p); p += b.length }
  return out
}

// Lee un ZIP (sin compresión o con "deflate"). Devuelve [{ name, data: Uint8Array }]
export async function unzip(buf) {
  const u = new Uint8Array(buf)
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength)
  let eocd = -1
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new Error('No es un archivo ZIP válido')
  const n = v.getUint16(eocd + 10, true)
  let p = v.getUint32(eocd + 16, true)
  const out = []
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP dañado')
    const method = v.getUint16(p + 10, true)
    const size = v.getUint32(p + 20, true)
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true)
    const lo = v.getUint32(p + 42, true)
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl))
    const lnl = v.getUint16(lo + 26, true), lxl = v.getUint16(lo + 28, true)
    const start = lo + 30 + lnl + lxl
    const body = u.slice(start, start + size)
    if (method === 0) out.push({ name, data: body })
    else if (method === 8 && typeof DecompressionStream !== 'undefined') out.push({ name, data: await inflate(body) })
    else throw new Error('Este equipo no puede abrir este ZIP comprimido; actualiza el navegador')
    p += 46 + nl + xl + cl
  }
  return out
}
