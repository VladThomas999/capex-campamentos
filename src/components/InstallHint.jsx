import { useState } from 'react'

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// Indica cómo instalar la app. En Android/computadora usa el botón del navegador;
// en iPhone hay que hacerlo desde Safari (Compartir → Añadir a pantalla de inicio).
export default function InstallHint({ installEvt, setInstallEvt, compact }) {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('capex-hide-install') === '1' } catch { return false } })
  if (isStandalone()) return compact ? null : <p className="note ok">App instalada en este equipo.</p>
  if (compact && hidden) return null
  const hide = () => { try { localStorage.setItem('capex-hide-install', '1') } catch { /* nada */ } setHidden(true) }
  return (
    <div className="card install">
      <b>Instala la app para usarla sin internet</b>
      {installEvt ? (
        <>
          <p className="m">Quedará con su propio ícono y abrirá aunque no haya señal.</p>
          <button className="btn acc wide" onClick={async () => { installEvt.prompt(); await installEvt.userChoice.catch(() => null); setInstallEvt(null) }}>Instalar app</button>
        </>
      ) : isIOS() ? (
        <p className="m">En Safari toca <b>Compartir</b> (cuadro con flecha hacia arriba) y luego <b>Añadir a pantalla de inicio</b>. Ábrela siempre desde ese ícono: así iOS no borra los datos.</p>
      ) : (
        <p className="m">En el menú del navegador (los tres puntos) elige <b>Instalar app</b> o <b>Añadir a pantalla de inicio</b>.</p>
      )}
      {compact && <button className="lnk" onClick={hide}>Ocultar este aviso</button>}
    </div>
  )
}
