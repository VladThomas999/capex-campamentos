// Exportación a Excel (.xlsx) con la misma estructura que la plantilla CAPEX_nov_2026
// (título fila 1, descripción fila 2, encabezados fila 3, datos desde la fila 4, mismas letras de columna).
import { DG, SH, withAdmin } from './schema.js'
import { calc, num } from './calc.js'
import { zip, unzip } from './zip.js'
import { allPhotos, putPhoto } from './storage.js'

const XE = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
function cell(ref, v, st) {
  if (v === '' || v == null) return ''
  if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st ? ` s="${st}"` : ''}><v>${v}</v></c>`
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v)
  if (m) return `<c r="${ref}" s="3"><v>${(Date.UTC(+m[1], m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 864e5}</v></c>`
  return `<c r="${ref}"${st ? ` s="${st}"` : ''} t="inlineStr"><is><t xml:space="preserve">${XE(v)}</t></is></c>`
}
const colIdx = (L) => [...L].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0)

function sheetXml(S, rows, k, camps) {
  const cols = S.cols.filter((c) => c[0] !== '#')
  let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'
  cols.forEach(([c, , t]) => {
    const i = colIdx(c)
    x += `<col min="${i}" max="${i}" width="${t === 'ta' || t === 'fot' ? 36 : c === 'A' || c === 'B' ? 18 : 15}" customWidth="1"/>`
  })
  x += `</cols><sheetData><row r="1">${cell('A1', S.n, '4')}</row><row r="2">${cell('A2', S.d)}</row><row r="3" ht="45" customHeight="1">${cols.map(([c, l, t]) => cell(c + '3', l, t === 'c' || t === 'id' ? '2' : '1')).join('')}</row>`
  rows.forEach((r, i) => {
    const R = i + 4
    const o = calc(k, r, camps)
    x += `<row r="${R}">${cols.map(([c, , t]) => cell(c + R, t === 'id' ? r._id : t === 'c' ? o[c] : t === 'n' && num(r[c]) != null ? num(r[c]) : r[c])).join('')}</row>`
  })
  return x + '</sheetData></worksheet>'
}

export function buildXlsx(D, scope) {
  const inS = (c) => scope === 'all' || D.camps[c]?.B === D.enc
  const ord = (c) => D.order.indexOf(c)
  const sheets = [
    [DG, D.order.filter(inS).map((c) => withAdmin(c, D.camps[c])), 'DG'],
    ...SH.map((s) => [s, D.recs[s.k].filter((r) => inS(r.B)).sort((a, b) => ord(a.B) - ord(b.B) || (a._id < b._id ? -1 : 1)), s.k])
  ]
  const ns = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"'
  const F = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships ${ns}><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${XE(s[0].n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships ${ns}>${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F4A5B"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF7F7F7F"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
  ]
  sheets.forEach(([S, rows, k], i) => F.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(S, rows, k, D.camps) }))
  return zip(F)
}

const safe = (s) => String(s).replace(/[\\/:*?"<>|]+/g, '_').trim()

// Fotos ordenadas por campamento: Fotos/GRANMAR/DOR-D001_GRANMAR_1.jpg
async function photoFiles(D, scope) {
  const inS = (c) => scope === 'all' || D.camps[c]?.B === D.enc
  const ps = (await allPhotos()).filter((p) => inS(p.camp))
  const out = []
  for (const p of ps) out.push({ name: `Fotos/${safe(p.camp)}/${p.name}.jpg`, data: new Uint8Array(await p.blob.arrayBuffer()), p })
  return out
}

// Paquete completo: Excel + carpeta de fotos + respaldo de datos (para importar en otro equipo)
export async function buildPackage(D, scope, fileBase) {
  const fotos = await photoFiles(D, scope)
  const inS = (c) => scope === 'all' || D.camps[c]?.B === D.enc
  const sub = {
    app: 'capex-campamentos', v: 1, enc: D.enc, exportado: new Date().toISOString(), seq: D.seq, order: D.order,
    camps: Object.fromEntries(Object.entries(D.camps).filter(([c]) => inS(c))),
    recs: Object.fromEntries(Object.entries(D.recs).map(([k, a]) => [k, a.filter((r) => inS(r.B))])),
    photos: fotos.map(({ p }) => ({ name: p.name, rec: p.rec, camp: p.camp, ts: p.ts }))
  }
  const files = [
    { name: `${fileBase}.xlsx`, data: buildXlsx(D, scope) },
    { name: 'respaldo_datos.json', data: JSON.stringify(sub) },
    ...fotos.map(({ name, data }) => ({ name, data }))
  ]
  return { bytes: zip(files), nFotos: fotos.length }
}

// Importa un paquete .zip (o un respaldo .json antiguo) y lo une con lo que hay en el equipo.
// Regla: de cada ficha se conserva la versión modificada más recientemente.
export async function importPackage(D, file) {
  const buf = await file.arrayBuffer()
  let I
  let photos = []
  if (file.name.toLowerCase().endsWith('.json')) I = JSON.parse(new TextDecoder().decode(buf))
  else {
    const ents = unzip(buf)
    const j = ents.find((e) => e.name === 'respaldo_datos.json')
    if (!j) throw new Error('El ZIP no contiene respaldo_datos.json')
    I = JSON.parse(new TextDecoder().decode(j.data))
    const meta = Object.fromEntries((I.photos || []).map((p) => [p.name, p]))
    photos = ents.filter((e) => e.name.startsWith('Fotos/') && e.name.endsWith('.jpg')).map((e) => {
      const name = e.name.split('/').pop().replace(/\.jpg$/, '')
      const m = meta[name] || {}
      return { name, rec: m.rec || name.split('_')[0], camp: m.camp || e.name.split('/')[1], ts: m.ts || Date.now(), blob: new Blob([e.data], { type: 'image/jpeg' }) }
    })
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
  for (const p of photos) await putPhoto(p)
  return { D: N, n, nFotos: photos.length }
}
