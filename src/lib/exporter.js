// Exportación a Excel (.xlsx) llenando la plantilla oficial CAPEX_DE_CAMPAMENTOS (public/plantilla_capex.xlsx):
// mismas hojas (Instrucciones, Resumen, Parámetros, Listas), fórmulas, listas desplegables y formato.
// La app solo escribe los datos desde la fila 4; las columnas grises conservan su fórmula y Excel
// las recalcula al abrir (también se deja el valor calculado para que se vea en vistas previas).
import { DG, SH, withAdmin, recCode, recOrder, refreshCodes } from './schema.js'
import { calc, num } from './calc.js'
import { zip, unzip } from './zip.js'

export const PLANTILLA = '/plantilla_capex.xlsx'
const XE = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
const serial = (v) => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(v || ''))
  return m ? (Date.UTC(+m[1], m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 864e5 : null
}

// Valor que se escribe en una celda de datos: { n: número } | { s: texto } | { f: valor calculado para una fórmula }
function cellVal(t, v, cv) {
  if (t === 'c') return cv === '' || cv == null ? null : { f: cv }
  if (v === '' || v == null) return null
  if (t === 'n') { const x = num(v); return x == null ? { s: String(v) } : { n: x } }
  if (t === 'd') { const x = serial(v); return x == null ? { s: String(v) } : { n: x } }
  return { s: String(v) }
}

// Reemplaza en el XML de la hoja las celdas indicadas en W ({ "B4": valor }) conservando su estilo
function fillSheet(xml, W) {
  return xml.replace(/<c r="([A-Z]+\d+)"([^>]*?)(\/>|>([\s\S]*?)<\/c>)/g, (all, ref, attrs, _e, inner) => {
    const w = W[ref]
    if (!w) return all
    const st = (/ s="\d+"/.exec(attrs) || [''])[0]
    if (w.f !== undefined) {
      const f = /<f>[\s\S]*?<\/f>/.exec(inner || '')
      if (!f) return all
      return typeof w.f === 'number' ? `<c r="${ref}"${st}>${f[0]}<v>${w.f}</v></c>` : `<c r="${ref}"${st} t="str">${f[0]}<v>${XE(w.f)}</v></c>`
    }
    if (w.n !== undefined) return `<c r="${ref}"${st}><v>${w.n}</v></c>`
    return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${XE(w.s)}</t></is></c>`
  })
}

// Busca el archivo XML de cada hoja por su nombre (workbook.xml + relaciones)
function sheetFiles(files) {
  const txt = (n) => new TextDecoder().decode(files.find((f) => f.name === n).data)
  const rels = Object.fromEntries([...txt('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*?Id="([^"]+)"[^>]*?Target="([^"]+)"/g)].map((m) => [m[1], m[2]]))
  const rels2 = Object.fromEntries([...txt('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*?Target="([^"]+)"[^>]*?Id="([^"]+)"/g)].map((m) => [m[2], m[1]]))
  const out = {}
  for (const m of txt('xl/workbook.xml').matchAll(/<sheet [^>]*?name="([^"]+)"[^>]*?r:id="([^"]+)"/g)) {
    const tg = (rels[m[2]] || rels2[m[2]]).replace(/^\/?(xl\/)?/, '')
    out[m[1].replace(/&amp;/g, '&')] = 'xl/' + tg
  }
  return out
}

export async function buildXlsx(D, scope) {
  refreshCodes(D)
  const inS = (c) => scope === 'all' || D.camps[c]?.B === D.enc
  const ord = (c) => D.order.indexOf(c)
  const res = await fetch(PLANTILLA)
  if (!res.ok) throw new Error('No se pudo abrir la plantilla del Excel; abre la app con internet una vez')
  const files = await unzip(await res.arrayBuffer())
  const paths = sheetFiles(files)
  const sheets = [
    [DG, D.order.filter(inS).map((c) => withAdmin(c, D.camps[c])), 'DG', 58],
    ...SH.map((s) => [s, D.recs[s.k].filter((r) => inS(r.B)).sort((a, b) => ord(a.B) - ord(b.B) || recOrder(a, b)), s.k, 600])
  ]
  const enc = new TextEncoder()
  for (const [S, rows, k, max] of sheets) {
    const path = paths[S.n]
    const f = files.find((x) => x.name === path)
    if (!f) throw new Error('La plantilla no tiene la hoja ' + S.n)
    if (rows.length > max) throw new Error(`${S.n}: hay ${rows.length} filas y la plantilla admite ${max}`)
    const cols = S.cols.filter((c) => c[0] !== '#')
    const W = {}
    rows.forEach((r, i) => {
      const R = i + 4
      const o = calc(k, r, D.camps)
      cols.forEach(([c, , t, L]) => {
        const v = t === 'id' ? recCode(r) : c === 'SEP' && num(r.SEP) == null ? r.R : r[c] // separación: medida, o Sí/No de fichas antiguas
        const w = t === 'id' ? { f: String(v) } : cellVal(t, v, o[c]) // ID: se conserva la fórmula del Excel con su valor
        if (w) W[L + R] = w
      })
    })
    f.data = enc.encode(fillSheet(new TextDecoder().decode(f.data), W))
  }
  return zip(files)
}

// Paquete completo: Excel + respaldo de datos (para importar en otro equipo). Ya no lleva fotos.
export async function buildPackage(D, scope, fileBase) {
  const inS = (c) => scope === 'all' || D.camps[c]?.B === D.enc
  const sub = {
    app: 'capex-campamentos', v: 1, enc: D.enc, exportado: new Date().toISOString(), seq: D.seq, order: D.order,
    camps: Object.fromEntries(Object.entries(D.camps).filter(([c]) => inS(c))),
    recs: Object.fromEntries(Object.entries(D.recs).map(([k, a]) => [k, a.filter((r) => inS(r.B))]))
  }
  const files = [
    { name: `${fileBase}.xlsx`, data: await buildXlsx(D, scope) },
    { name: 'respaldo_datos.json', data: JSON.stringify(sub) }
  ]
  return { bytes: await zip(files) }
}

// Importa un paquete .zip (o un respaldo .json antiguo) y lo une con lo que hay en el equipo.
// Regla: de cada ficha se conserva la versión modificada más recientemente.
// Los paquetes antiguos pueden traer la carpeta Fotos: se ignora.
export async function importPackage(D, file) {
  const buf = await file.arrayBuffer()
  let I
  if (file.name.toLowerCase().endsWith('.json')) I = JSON.parse(new TextDecoder().decode(buf))
  else {
    const j = (await unzip(buf)).find((e) => e.name === 'respaldo_datos.json')
    if (!j) throw new Error('El ZIP no contiene respaldo_datos.json')
    I = JSON.parse(new TextDecoder().decode(j.data))
  }
  const N = structuredClone(D)
  let n = 0
  Object.entries(I.camps || {}).forEach(([c, v]) => {
    if (!N.camps[c]) { N.camps[c] = v; if (!N.order.includes(c)) N.order.push(c); return }
    if ((v._u || 0) > (N.camps[c]._u || 0)) N.camps[c] = { ...N.camps[c], ...v }
  })
  // El administrador de la lista ADMIN siempre gana sobre el que traiga el paquete
  Object.keys(N.camps).forEach((c) => { N.camps[c] = withAdmin(c, N.camps[c]) })
  Object.entries(I.recs || {}).forEach(([k, arr]) => {
    N.recs[k] = N.recs[k] || []
    arr.forEach((r) => {
      const i = N.recs[k].findIndex((x) => x._id === r._id)
      if (i < 0) { N.recs[k].push(r); n++ } else if ((r._u || 0) > (N.recs[k][i]._u || 0)) { N.recs[k][i] = r; n++ }
    })
  })
  Object.entries(I.seq || {}).forEach(([k, v]) => { N.seq[k] = Math.max(N.seq[k] || 0, v) })
  return { D: N, n }
}
