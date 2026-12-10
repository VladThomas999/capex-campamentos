import { useState } from 'react'
import { signIn, sendReset, setPassword, saveSession, fetchPerfil } from '../lib/cloud.js'

// Pantalla de inicio de sesión. También sirve para crear la contraseña desde el enlace de invitación
// o de recuperación que llega al correo (mode = 'password').
export default function Login({ mode = 'login', pending, onDone, onSkip, canSkip, fromLocal }) {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false

  const run = async (fn) => {
    setBusy(true); setErr(''); setMsg('')
    try { await fn() } catch (e) { setErr(e && e.message ? e.message : 'No se pudo completar') } finally { setBusy(false) }
  }

  const login = (e) => {
    e.preventDefault()
    if (!email || !pass) return setErr('Escribe tu usuario y tu contraseña')
    run(async () => onDone(await signIn(email, pass)))
  }
  const reset = () => {
    if (!email) return setErr('Escribe tu usuario o correo arriba y vuelve a presionar "Olvidé mi contraseña"')
    run(async () => { await sendReset(email); setMsg('Te enviamos un correo con un enlace para crear una nueva contraseña (revisa también el correo no deseado).') })
  }
  const crear = (e) => {
    e.preventDefault()
    if (pass.length < 8) return setErr('La contraseña debe tener al menos 8 caracteres')
    if (pass !== pass2) return setErr('Las contraseñas no coinciden')
    run(async () => {
      await setPassword(pending, pass)
      const s = { ...pending }
      s.perfil = await fetchPerfil(s).catch(() => null)
      saveSession(s)
      onDone(s)
    })
  }

  return (
    <div className="login">
      <div className="hero"><img src="/logo-full.png" alt="Recolección de datos" /></div>
      {mode === 'password' ? (
        <form className="card" onSubmit={crear}>
          <h2>Crea tu contraseña</h2>
          <p className="m">Cuenta: <b>{(pending && pending.user && pending.user.email) || ''}</b>. Usarás esta contraseña para entrar a la app en tus equipos.</p>
          <label className="lbl" htmlFor="p1">Nueva contraseña</label>
          <input id="p1" type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
          <label className="lbl" htmlFor="p2" style={{ marginTop: 12 }}>Repite la contraseña</label>
          <input id="p2" type="password" autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} />
          {err && <p className="err">{err}</p>}
          <button className="btn wide" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y entrar'}</button>
        </form>
      ) : (
        <form className="card" onSubmit={login}>
          <h2>Iniciar sesión</h2>
          <p className="m">Entra con la cuenta que te envió el administrador. Tus datos se sincronizarán con los demás encargados cuando haya internet.</p>
          {offline && <p className="note">Estás sin internet. Para entrar la primera vez necesitas conexión.</p>}
          <label className="lbl" htmlFor="em">Usuario o correo</label>
          <input id="em" type="text" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="lbl" htmlFor="pw" style={{ marginTop: 12 }}>Contraseña</label>
          <input id="pw" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
          {err && <p className="err">{err}</p>}
          {msg && <p className="note ok">{msg}</p>}
          <button className="btn wide" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" className="lnk" onClick={reset} disabled={busy}>Olvidé mi contraseña</button>
        </form>
      )}
      {canSkip && mode !== 'password' && (
        <button className="btn ghost wide" onClick={onSkip}>{fromLocal ? '← Volver (seguir sin cuenta)' : 'Seguir sin sincronizar (solo este equipo)'}</button>
      )}
    </div>
  )
}
