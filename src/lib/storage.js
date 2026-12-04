// Almacenamiento local en el dispositivo (IndexedDB): datos del levantamiento.
// La app ya no toma fotos; el almacén "photos" se conserva solo para poder borrar las fotos guardadas por versiones anteriores.
// Todo funciona sin internet. Nada se envía a ningún servidor.
const DB_NAME = 'capex-campamentos'
const DB_VER = 1
let dbp = null

function open() {
  if (dbp) return dbp
  dbp = new Promise((resolve, reject) => {
    const rq = indexedDB.open(DB_NAME, DB_VER)
    rq.onupgradeneeded = () => {
      const db = rq.result
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv')
      if (!db.objectStoreNames.contains('photos')) {
        const st = db.createObjectStore('photos', { keyPath: 'name' })
        st.createIndex('rec', 'rec')
      }
    }
    rq.onsuccess = () => resolve(rq.result)
    rq.onerror = () => reject(rq.error)
  })
  return dbp
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode)
    const st = t.objectStore(store)
    let out
    Promise.resolve(fn(st)).then((v) => { out = v })
    t.oncomplete = () => resolve(out)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  }))
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })

// ----- estado (datos de formularios) -----
export async function loadState() {
  try {
    return await tx('kv', 'readonly', (st) => req(st.get('state')))
  } catch {
    try { return JSON.parse(localStorage.getItem('capex-state') || 'null') } catch { return null }
  }
}
export async function saveState(D) {
  try {
    await tx('kv', 'readwrite', (st) => req(st.put(D, 'state')))
    return true
  } catch {
    try { localStorage.setItem('capex-state', JSON.stringify(D)); return true } catch { return false }
  }
}

// ----- fotos de versiones anteriores -----
// Cada foto: { name: 'DOR-D001_GRANMAR_1', rec: 'DOR-D001', camp: 'GRANMAR', blob, ts }
export const countPhotos = () => tx('photos', 'readonly', (st) => req(st.count()))
export const clearPhotos = () => tx('photos', 'readwrite', (st) => req(st.clear()))
const photosOf = (rec) => tx('photos', 'readonly', (st) => req(st.index('rec').getAll(rec)))
const delPhoto = (name) => tx('photos', 'readwrite', (st) => req(st.delete(name)))
export async function delPhotosOf(rec) {
  const ps = await photosOf(rec)
  await Promise.all(ps.map((p) => delPhoto(p.name)))
}

// Pide al navegador que no borre los datos automáticamente (importante en iPhone).
export async function askPersist() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      if (await navigator.storage.persisted()) return true
      return await navigator.storage.persist()
    }
  } catch { /* sin soporte */ }
  return false
}
export async function usage() {
  try {
    const e = await navigator.storage.estimate()
    return { used: e.usage || 0, quota: e.quota || 0 }
  } catch { return null }
}
