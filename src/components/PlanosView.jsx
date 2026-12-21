// Pestaña "Planos" de un campamento: miniaturas que se amplían al tocarlas y
// cuadro de áreas de cada plano con la suma por bloque y del campamento.
import { useEffect, useState } from 'react'
import { planosDe, areaPlano, cuartosPlano, TECHO } from '../lib/planos.js'
import { P } from '../lib/schema.js'
import { calc, N0 } from '../lib/calc.js'

const f2 = (n) => (n == null ? 'N/A' : n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 4 }))
const m2 = (n) => n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m²'
// Espacios de dormitorio (para comparar la altura con el mínimo del Art. 35)
const esDorm = (nombre) => /cuarto|dormitorio/i.test(nombre)

function Occ({ o }) {
  if (!o) return <><td></td><td></td><td></td></>
  return (
    <>
      <td className="num">{o.m ?? ''}</td>
      <td className="num">{o.n === '' ? '' : o.n}</td>
      <td className={o.res === 'No cumple' ? 'bad' : o.res === 'Cumple' ? 'good' : ''}>{o.res}</td>
    </>
  )
}

export function CampTabs({ camp, tab, go, n }) {
  if (!n) return null
  return (
    <div className="ctabs" role="tablist" aria-label="Secciones del campamento">
      <button role="tab" aria-selected={tab === 'resumen'} className={tab === 'resumen' ? 'on' : ''} onClick={() => tab !== 'resumen' && go({ v: 'campamento', camp }, true)}>Resumen</button>
      <button role="tab" aria-selected={tab === 'planos'} className={tab === 'planos' ? 'on' : ''} onClick={() => tab !== 'planos' && go({ v: 'planos', camp }, true)}>Planos <span className="tv-n">{n}</span></button>
    </div>
  )
}

function Visor({ planos, i, setI }) {
  const p = planos[i]
  const [zoom, setZoom] = useState(1)
  useEffect(() => { setZoom(1) }, [i])
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') setI(null)
      if (e.key === 'ArrowRight') setI((i + 1) % planos.length)
      if (e.key === 'ArrowLeft') setI((i - 1 + planos.length) % planos.length)
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(4, z + 0.5))
      if (e.key === '-') setZoom((z) => Math.max(1, z - 0.5))
    }
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [i, planos.length])
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={p.titulo}>
      <div className="lb-bar">
        <div className="lb-t"><b>{p.titulo}</b><small>Lámina {p.lamina} · {m2(areaPlano(p))}</small></div>
        <button className="lb-b" aria-label="Alejar" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>−</button>
        <button className="lb-b" aria-label="Acercar" disabled={zoom >= 4} onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>+</button>
        <a className="lb-b" href={p.img + '.jpg'} target="_blank" rel="noopener" aria-label="Abrir en tamaño completo" title="Abrir en tamaño completo">⤢</a>
        <button className="lb-b x" aria-label="Cerrar" onClick={() => setI(null)}>✕</button>
      </div>
      <div className="lb-img" onClick={(e) => { if (e.target === e.currentTarget) setI(null) }}>
        <img src={p.img + '.jpg'} alt={p.titulo} style={{ width: zoom * 100 + '%' }}
          onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2.5))} />
      </div>
      {planos.length > 1 && (
        <div className="lb-nav">
          <button className="lb-b" onClick={() => setI((i - 1 + planos.length) % planos.length)}>‹ Anterior</button>
          <span>{i + 1} / {planos.length}</span>
          <button className="lb-b" onClick={() => setI((i + 1) % planos.length)}>Siguiente ›</button>
        </div>
      )}
    </div>
  )
}

export default function PlanosView({ D, camp, go }) {
  const planos = planosDe(camp)
  const [i, setI] = useState(null)
  const total = Math.round(planos.reduce((a, p) => a + areaPlano(p), 0) * 100) / 100
  const nEsp = planos.reduce((a, p) => a + p.espacios.length, 0)
  const nCua = planos.reduce((a, p) => a + cuartosPlano(p), 0)
  // Ficha de dormitorio asociada a cada espacio del plano (personas que duermen, aforo, resultado)
  const fichaDe = (e) => (e.ficha && (D.recs.DOR.find((r) => r._id === e.ficha) || null)) || null
  const occ = (e) => { const r = fichaDe(e); if (!r) return null; const o = calc('DOR', r, D.camps); return { m: num0(r.M), n: o.N, res: o.AB } }
  const num0 = (v) => (v === '' || v == null ? null : N0(v))
  const espaciosTodos = planos.flatMap((p) => p.espacios.flatMap((e) => (e.sub ? e.sub : [e])))
  const duermen = espaciosTodos.reduce((a, e) => a + ((occ(e) || {}).m || 0), 0)
  const aforoT = espaciosTodos.reduce((a, e) => a + (N0((occ(e) || {}).n) || 0), 0)
  const bajos = planos.flatMap((p) => p.espacios.flatMap((e) => (e.sub ? e.sub : [e])).filter((e) => esDorm(e.esp) && e.alt != null && e.alt < P.altDorm).map((e) => ({ ...e, bloque: p.titulo })))

  return (
    <>
      <h2>{camp}</h2>
      <CampTabs camp={camp} tab="planos" go={go} n={planos.length} />
      {!planos.length && <p className="m">Este campamento todavía no tiene planos cargados.</p>}
      {planos.length > 0 && (
        <>
          <div className="gap pl-kpi">
            <div className="kpi">Área total levantada<b>{m2(total)}</b></div>
            <div className="kpi">Planos<b>{planos.length}</b></div>
            <div className="kpi">Espacios<b>{nEsp}</b></div>
            <div className="kpi">Cuartos / subdivisiones<b>{nCua}</b></div>
            <div className={'kpi' + (duermen > aforoT ? ' bad' : '')}>Personas que duermen<b>{duermen}</b></div>
            <div className="kpi">Aforo según norma (4 m²/pers.)<b>{aforoT}</b></div>
          </div>

          <div className="pl-grid">
            {planos.map((p, k) => (
              <button key={p.id} className="pl-card" onClick={() => setI(k)} aria-label={'Ampliar ' + p.titulo}>
                <img src={p.img + '_min.jpg'} alt="" loading="lazy" />
                <span className="pl-zoom" aria-hidden="true">⤢ Ampliar</span>
                <span className="pl-info">
                  <b>{p.titulo}</b>
                  <small>Lámina {p.lamina} · {p.fecha}</small>
                  {p.nota && <small className="pl-nota">{p.nota}</small>}
                  <span className="pl-area">{m2(areaPlano(p))}</span>
                </span>
              </button>
            ))}
          </div>

          {bajos.length > 0 && (
            <div className="why t-r pl-alert">
              <b>Altura menor a {String(P.altDorm).replace('.', ',')} m en dormitorios (Art. 35):</b>
              <ul>{bajos.map((e) => <li key={e.bloque + e.n}>{e.esp} ({e.bloque.replace('Planta · ', '')}): {f2(e.alt)} m</li>)}</ul>
            </div>
          )}

          <h3>Cuadro de áreas</h3>
          <div className="tv-wrap pl-tab">
            <table className="xl">
              <thead>
                <tr><th>N°</th><th>Espacio</th><th>X (m)</th><th>Y (m)</th><th>Área m²</th><th>Alt. m</th><th>Techo</th><th>Duermen</th><th>Aforo</th><th>Art. 35</th></tr>
              </thead>
              <tbody>
                {planos.map((p) => [
                  <tr key={p.id + 'h'} className="pl-blq"><td colSpan={10}>{p.titulo} <small>· Lámina {p.lamina}</small></td></tr>,
                  ...p.espacios.flatMap((e) => [
                    <tr key={p.id + e.n}>
                      <td>{e.n}</td><td><b>{e.esp}</b></td><td className="num">{f2(e.x)}</td><td className="num">{f2(e.y)}</td>
                      <td className="num"><b>{f2(e.area)}</b></td>
                      <td className={'num' + (esDorm(e.esp) && e.alt != null && e.alt < P.altDorm ? ' bad' : '')}>{f2(e.alt)}</td>
                      <td title={TECHO[e.techo]}>{e.techo}</td>
                      <Occ o={occ(e)} />
                    </tr>,
                    ...(e.sub || []).map((s) => (
                      <tr key={p.id + s.n} className="pl-sub">
                        <td>{s.n}</td><td>{s.esp}</td><td className="num">{f2(s.x)}</td><td className="num">{f2(s.y)}</td>
                        <td className="num">{f2(s.area)}</td>
                        <td className={'num' + (esDorm(s.esp) && s.alt != null && s.alt < P.altDorm ? ' bad' : '')}>{f2(s.alt)}</td>
                        <td title={TECHO[s.techo]}>{s.techo}</td>
                        <Occ o={occ(s)} />
                      </tr>
                    ))
                  ]),
                  <tr key={p.id + 't'} className="pl-sum"><td colSpan={4}>Subtotal {p.titulo.replace('Planta · ', '')}</td><td className="num">{f2(areaPlano(p))}</td><td colSpan={2}></td><td className="num">{p.espacios.flatMap((e) => (e.sub ? e.sub : [e])).reduce((a, e) => a + ((occ(e) || {}).m || 0), 0) || ''}</td><td colSpan={2}></td></tr>
                ])}
                <tr className="pl-tot"><td colSpan={4}>TOTAL {camp}</td><td className="num">{f2(total)}</td><td colSpan={2}></td><td className="num">{duermen || ''}</td><td className="num">{aforoT || ''}</td><td></td></tr>
              </tbody>
            </table>
          </div>
          <p className="note">Medidas tomadas de los planos (cotas en metros, dibujo sin escala). Techo: CR con cielo raso · SC sin cielo raso · CP cubierta propia · AD al descubierto. El total suma los espacios principales; los cuartos ya están dentro de su espacio. Duermen, Aforo y Art. 35 vienen de la ficha de Dormitorios de cada cuarto y se actualizan solos.</p>
        </>
      )}
      {i != null && <Visor planos={planos} i={i} setI={setI} />}
    </>
  )
}
