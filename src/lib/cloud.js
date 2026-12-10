// Conexión con Supabase (base de datos en la nube) sin librerías externas.
// - Inicio de sesión con correo y contraseña; la sesión se recuerda para usar la app sin internet.
// - Sincronización "primero sin internet": todo se guarda en el equipo y, cuando hay conexión,
//   se suben los cambios pendientes y se descargan los de los demás.
// La clave pública (publishable) está hecha para ir dentro de la app: la seguridad la ponen
// las reglas RLS de la base de datos (ver supabase/schema.sql).
import { withAdmin, EXCLUIDOS } from './schema.js'

const env = (import.meta && import.meta.env) || {}
export const SB_URL = env.VITE_SUPABASE_URL || 'https://bigqevbxoaptunflwziw.supabase.co'
export const SB_KEY = env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_sTeHGbn964OqJg4AhROXiQ_DemhLsH7'

const SKEY = 'capex-sesion'
const now = () => Math.floor(Date.now() / 1000)

// ---------- sesión ----------
export function loadSession() {
  try { return JSON.parse(localStorage.getItem(SKEY) || 'null') } catch { return null }
}
export function saveSession(s) {
  try { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY) } catch { /* sin almacenamiento */ }
}
function toSession(j, prev) {
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: j.expires_at || now() + (Number(j.expires_in) || 3600),
    user: j.user ? { id: j.user.id, email: j.user.email } : (prev && prev.user) || null,
    perfil: (prev && prev.perfil) || null
  }
}

async function authFetch(path, body, token) {
  const r = await fetch(`${SB_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body || {})
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    const msg = j.error_description || j.msg || j.message || j.error || `Error ${r.status}`
    const e = new Error(traducir(msg))
    e.status = r.status
    throw e
  }
  return j
}
function traducir(m) {
  const s = String(m)
  if (/invalid login credentials/i.test(s)) return 'Usuario o contraseña incorrectos'
  if (/email not confirmed/i.test(s)) return 'Tu correo aún no está confirmado. Revisa la invitación en tu correo.'
  if (/password should be at least/i.test(s)) return 'La contraseña es muy corta (mínimo 8 caracteres)'
  if (/rate limit|too many/i.test(s)) return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
  if (/failed to fetch|network/i.test(s)) return 'Sin conexión a internet'
  return s
}

// Si se escribe un usuario (sin @), se busca el correo que le corresponde
async function correoDe(usuarioOCorreo) {
  const v = usuarioOCorreo.trim()
  if (v.includes('@')) return v
  const r = await fetch(`${SB_URL}/rest/v1/rpc/correo_de_usuario`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ u: v })
  }).catch(() => { throw new Error('Sin conexión a internet') })
  const c = r.ok ? await r.json().catch(() => null) : null
  if (!c) throw new Error('Usuario o contraseña incorrectos')
  return c
}

export async function signIn(usuarioOCorreo, password) {
  const email = await correoDe(usuarioOCorreo)
  const j = await authFetch('token?grant_type=password', { email, password })
  const s = toSession(j)
  s.perfil = await fetchPerfil(s).catch(() => null)
  saveSession(s)
  return s
}
async function refresh(s) {
  const j = await authFetch('token?grant_type=refresh_token', { refresh_token: s.refresh_token })
  const n = toSession(j, s)
  saveSession(n)
  return n
}
// Devuelve una sesión con token vigente (la renueva si está por vencer)
export async function freshSession(s) {
  if (!s) throw Object.assign(new Error('Sin sesión'), { status: 401 })
  if (s.expires_at - 90 > now()) return s
  return refresh(s)
}
export async function signOut(s) {
  try { if (s) await authFetch('logout', {}, s.access_token) } catch { /* sin conexión: se cierra igual */ }
  saveSession(null)
}
export async function sendReset(usuarioOCorreo) {
  const email = await correoDe(usuarioOCorreo)
  const redirect = location.origin + '/'
  await authFetch(`recover?redirect_to=${encodeURIComponent(redirect)}`, { email })
}
export async function setPassword(s, password) {
  const r = await fetch(`${SB_URL}/auth/v1/user`, {
    method: 'PUT',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(traducir(j.msg || j.message || j.error_description || `Error ${r.status}`))
  return s
}

// Enlaces de invitación o recuperación de contraseña: llegan con el token en la dirección (#access_token=…)
export function readAuthHash() {
  const h = location.hash || ''
  if (!/access_token=|error_description=/.test(h)) return null
  const p = new URLSearchParams(h.slice(1))
  history.replaceState(null, '', location.pathname + location.search)
  if (p.get('error_description')) return { error: p.get('error_description').replace(/\+/g, ' ') }
  const s = toSession({
    access_token: p.get('access_token'),
    refresh_token: p.get('refresh_token'),
    expires_at: Number(p.get('expires_at')) || undefined,
    expires_in: p.get('expires_in')
  })
  try {
    const pl = JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    s.user = { id: pl.sub, email: pl.email }
  } catch { /* token ilegible */ }
  return { session: s, type: p.get('type') || '' }
}

// ---------- base de datos (REST) ----------
async function rest(s, path, opts = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    method: opts.method || 'GET',
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${s.access_token}`,
      'Content-Type': 'application/json',
      ...(opts.prefer ? { Prefer: opts.prefer } : {})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  })
  if (!r.ok) {
    const j = await r.json().catch(() => ({}))
    const e = new Error(j.message || `Error ${r.status}`)
    e.status = r.status
    throw e
  }
  return r.status === 204 ? null : r.json().catch(() => null)
}
export async function fetchPerfil(s) {
  const a = await rest(s, `perfiles?id=eq.${s.user.id}&select=nombre,usuario,encargado,rol,correo`)
  return (a && a[0]) || null
}

// ---------- sincronización ----------
const isEmptyRec = (r) => Object.keys(r).every((c) => ['_id', '_u', 'B'].includes(c) || r[c] === '' || r[c] == null)
export const emptySync = () => ({ pushed: {}, last: '1970-01-01T00:00:00Z', tomb: [], at: 0 })

// Lo que falta subir: campamentos y fichas modificados desde la última subida, y fichas eliminadas
export function pendientes(D) {
  const sy = D.sync || emptySync()
  const camps = Object.values(D.camps).filter((c) => c && c._u && sy.pushed['c:' + c.A] !== c._u)
  const fichas = []
  Object.entries(D.recs).forEach(([k, arr]) => arr.forEach((r) => {
    if (r._u && sy.pushed['f:' + r._id] !== r._u && !isEmptyRec(r)) fichas.push([k, r])
  }))
  const tomb = (sy.tomb || []).filter((t) => sy.pushed['f:' + t.id] !== t.u)
  return { camps, fichas, tomb, total: camps.length + fichas.length + tomb.length }
}

async function upsert(s, table, rows) {
  for (let i = 0; i < rows.length; i += 200) {
    await rest(s, `${table}?on_conflict=id`, { method: 'POST', body: rows.slice(i, i + 200), prefer: 'resolution=merge-duplicates,return=minimal' })
  }
}
async function pullTable(s, table, since) {
  const out = []
  let from = since
  for (;;) {
    const a = await rest(s, `${table}?servidor=gt.${encodeURIComponent(from)}&order=servidor.asc&limit=1000`)
    out.push(...a)
    if (a.length < 1000) break
    from = a[a.length - 1].servidor
  }
  return out
}

// Un ciclo completo: subir lo pendiente y bajar lo nuevo. Devuelve lo necesario para aplicar con merge().
export async function syncOnce(sess, D, canEdit) {
  const s = await freshSession(sess)
  const p = pendientes(D)
  const sent = {}
  if (canEdit && p.total) {
    if (p.camps.length) {
      await upsert(s, 'campamentos', p.camps.map((c) => ({ id: c.A, datos: c, u: c._u })))
      p.camps.forEach((c) => { sent['c:' + c.A] = c._u })
    }
    const rows = [
      ...p.fichas.map(([k, r]) => ({ id: r._id, hoja: k, campamento: r.B, datos: r, u: r._u, borrada: false })),
      ...p.tomb.map((t) => ({ id: t.id, hoja: t.k, campamento: t.B, datos: {}, u: t.u, borrada: true }))
    ]
    if (rows.length) {
      await upsert(s, 'fichas', rows)
      p.fichas.forEach(([, r]) => { sent['f:' + r._id] = r._u })
      p.tomb.forEach((t) => { sent['f:' + t.id] = t.u })
    }
  }
  const since = (D.sync && D.sync.last) || '1970-01-01T00:00:00Z'
  const [camps, fichas] = await Promise.all([pullTable(s, 'campamentos', since), pullTable(s, 'fichas', since)])
  return { session: s, sent, camps, fichas }
}

// Aplica el resultado de syncOnce sobre el estado MÁS RECIENTE (el usuario pudo seguir editando)
export function merge(prev, res) {
  const D = structuredClone(prev)
  D.sync = { ...emptySync(), ...(D.sync || {}) }
  const sy = D.sync
  Object.assign(sy.pushed, res.sent)
  let last = sy.last
  let nuevos = 0

  res.camps.forEach((row) => {
    if (row.servidor > last) last = row.servidor
    const loc = D.camps[row.id]
    if (!loc || (row.u || 0) > (loc._u || 0)) {
      D.camps[row.id] = withAdmin(row.id, { ...row.datos, A: row.id, _u: row.u })
      if (!D.order.includes(row.id) && !EXCLUIDOS.includes(row.id)) D.order.push(row.id)
      sy.pushed['c:' + row.id] = row.u
      nuevos++
    }
  })

  res.fichas.forEach((row) => {
    if (row.servidor > last) last = row.servidor
    const arr = D.recs[row.hoja]
    if (!arr) return
    const i = arr.findIndex((x) => x._id === row.id)
    const loc = i >= 0 ? arr[i] : null
    if (row.borrada) {
      if (loc && (loc._u || 0) <= row.u) { arr.splice(i, 1); nuevos++ }
      sy.pushed['f:' + row.id] = row.u
      return
    }
    const tomb = (sy.tomb || []).find((t) => t.id === row.id)
    if (tomb && tomb.u >= row.u) return // la eliminación local es más reciente: se subirá
    if (!loc || (row.u || 0) > (loc._u || 0)) {
      const rec = { ...row.datos, _id: row.id, B: row.campamento, _u: row.u }
      if (loc) arr[i] = rec
      else arr.push(rec)
      if (!D.order.includes(row.campamento)) D.order.push(row.campamento)
      sy.pushed['f:' + row.id] = row.u
      nuevos++
    }
  })

  // Limpia eliminaciones ya confirmadas por el servidor
  sy.tomb = (sy.tomb || []).filter((t) => sy.pushed['f:' + t.id] !== t.u)
  sy.last = last
  sy.at = Date.now()

  // Evita repetir códigos de ficha: el contador sigue el número más alto conocido
  Object.values(D.recs).forEach((arr) => arr.forEach((r) => {
    const m = /^([A-Z]+)-([A-Z])(\d+)$/.exec(r._id || '')
    if (m) { const k = m[1] + m[2]; D.seq[k] = Math.max(D.seq[k] || 0, Number(m[3])) }
  }))
  return { D, nuevos }
}
