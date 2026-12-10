// Estado de la cuenta y de la sincronización (se muestra en la pantalla Exportar)
export function syncLabel(cloud) {
  if (!cloud.session) return { cls: 'off', txt: 'Sin sincronizar' }
  if (cloud.status === 'sync') return { cls: 'run', txt: 'Sincronizando…' }
  if (cloud.status === 'auth') return { cls: 'bad', txt: 'Inicia sesión de nuevo' }
  if (!cloud.online) return { cls: cloud.pending ? 'warn' : 'off', txt: cloud.pending ? `Sin conexión · ${cloud.pending} pendiente(s)` : 'Sin conexión' }
  if (cloud.status === 'error') return { cls: 'warn', txt: cloud.pending ? `${cloud.pending} pendiente(s) · reintentando` : 'Error al sincronizar' }
  if (cloud.pending) return { cls: 'warn', txt: `${cloud.pending} pendiente(s)` }
  return { cls: 'ok', txt: 'Sincronizado' }
}

const hace = (t) => {
  if (!t) return 'nunca'
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 60) return 'hace un momento'
  if (s < 3600) return `hace ${Math.round(s / 60)} min`
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`
  return new Date(t).toLocaleString('es-EC')
}

export default function SyncPanel({ cloud }) {
  const l = syncLabel(cloud)
  if (!cloud.session) {
    return (
      <div className="card">
        <b>Sincronización en la nube</b>
        <p className="m">Estás usando la app solo en este equipo. Inicia sesión para compartir tus datos con los demás encargados y ver los de ellos.</p>
        <button className="btn wide" onClick={cloud.login}>Iniciar sesión</button>
      </div>
    )
  }
  const p = cloud.session.perfil || {}
  return (
    <div className="card">
      <div className="sec">
        <b>Sincronización en la nube</b>
        <span className={'sync ' + l.cls}>{l.txt}</span>
      </div>
      <p className="m">
        {p.nombre || cloud.session.user.email}{p.usuario ? ` (${p.usuario})` : ''}{p.encargado ? ` · Encargado: ${p.encargado}` : ''}{p.rol === 'jefatura' ? ' · Solo lectura' : ''}
        <br />Última sincronización: {hace(cloud.lastAt)}
      </p>
      {cloud.error && cloud.status === 'error' && <p className="note">Detalle: {cloud.error}</p>}
      <button className="btn ghost wide" disabled={cloud.status === 'sync' || !cloud.online} onClick={cloud.syncNow}>Sincronizar ahora</button>
      <p className="m" style={{ marginTop: 10 }}>Para salir de tu cuenta usa el botón <b>Cerrar sesión</b> de arriba. La sesión queda abierta hasta que la cierres, para que puedas usar la app sin internet.</p>
    </div>
  )
}
