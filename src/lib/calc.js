// Réplica de las fórmulas del Excel (columnas grises y hoja Resumen). Usa las claves internas de la ficha;
// desde dic 2026 siguen las fórmulas de la plantilla CAPEX_DE_CAMPAMENTOS (Art. 35, alertas de bodegas y aguas negras).
import { P, SH, SHK, costCol } from './schema.js'

// Acepta coma o punto decimal (teclado del celular en español)
export const num = (v) => {
  if (v === '' || v == null) return null
  const x = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'))
  return isNaN(x) ? null : x
}
export const N0 = (v) => num(v) || 0
const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100)
const sn = (b) => (b ? 'Sí' : 'No')
const area = (a, b) => (num(a) != null && num(b) != null ? r2(num(a) * num(b)) : '')

// Separación entre literas: se usa la medida en metros (SEP); si no hay medida, la respuesta antigua Sí/No (R)
export const sepMal = (r) => (num(r.SEP) != null ? num(r.SEP) < P.sepLit : r.R === 'No')

export function calc(k, r, camps) {
  const o = {}
  const dg = (camps && camps[r.B]) || {}
  switch (k) {
    case 'DG': {
      if (!r.A) return o
      o.L = N0(r.J) + N0(r.K)
      o.O = N0(r.J) + N0(r.M)
      o.P = N0(r.K) + N0(r.N)
      o.Q = o.O + o.P
      o.V = o.Q === 0 ? '' : sn(o.Q >= P.umbralCom && N0(r.I) > 2)
      return o
    }
    case 'DOR': {
      o.I = area(r.F, r.G)
      o.L = N0(r.J) + 2 * N0(r.K)
      o.N = o.I === '' ? '' : Math.floor(o.I / P.m2Cama)
      o.O = o.N === '' || num(r.M) == null ? '' : Math.max(0, num(r.M) - o.N)
      o.P = num(r.H) == null ? '' : sn(num(r.H) >= P.altDorm)
      o.AB = N0(o.O) > 0 || o.P === 'No' || r.Q === 'Sí' || sepMal(r) || r.D === 'Mixto' ? 'No cumple' : 'Cumple'
      return o
    }
    case 'COC': {
      o.E = area(r.C, r.D)
      o.R = area(r.P, r.Q)
      const T = N0(dg.R)
      o.T = T
      o.U = num(r.S) == null || T === 0 ? '' : Math.max(0, T - num(r.S))
      o.V = T === 0 ? '' : r2(T * P.m2Com)
      o.W = o.R === '' || o.V === '' ? '' : sn(o.R >= o.V)
      return o
    }
    case 'BOD': {
      o.H = area(r.E, r.F)
      const chem = ['Químicos', 'Peróxido de hidrógeno', 'Combustible y lubricantes'].includes(r.C)
      const KY = ['K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y']
      o.AC = r.Z === 'Sí' || (chem && ['V', 'W', 'X', 'Y'].some((c) => r[c] === 'No'))
        ? 'Crítico'
        : KY.some((c) => r[c] === 'No') || r.AA === 'Malo' || r.AB === 'Malo' ? 'Con observaciones' : 'Sin observaciones'
      return o
    }
    case 'TAL': {
      o.H = area(r.E, r.F)
      const I = num(r.I)
      o.J = o.H === '' || !I ? '' : r2(o.H / I)
      o.K = o.J === '' ? '' : sn(o.J >= P.m2Trab)
      o.L = num(r.G) == null ? '' : sn(num(r.G) >= P.altLocal)
      return o
    }
    case 'SSH': {
      o.T = num(r.S) == null ? '' : sn(num(r.S) <= P.distSSHH)
      return o
    }
    case 'AGU': {
      o.I = r2(N0(r.F) + N0(r.H))
      o.R = N0(dg.J) + N0(dg.K)
      o.S = N0(dg.M) + N0(dg.N)
      o.T = r2((o.R * P.ltsP + o.S * P.ltsD) / 1000)
      o.U = o.T ? r2(o.I / o.T) : ''
      o.V = o.R + o.S > 0 ? Math.ceil((o.R + o.S) / P.trabLlave) : ''
      o.W = num(r.Q) == null || o.V === '' ? '' : sn(num(r.Q) >= o.V)
      return o
    }
    case 'ANE': {
      o.T = r.K === 'Sí' || r.L === 'Sí' || r.C === 'Descarga directa' || r.C === 'Letrina / pozo ciego'
        ? 'Crítico'
        : r.S === 'Malo' || r.Q === 'No' ? 'Con observaciones' : 'Sin observaciones'
      return o
    }
    default:
      return o
  }
}

// Etiqueta de color para la tarjeta de cada ficha: [clase, texto]
export function status(k, r, camps) {
  const s = SHK[k]
  const v = calc(k, r, camps)[s.st] ?? r[s.st]
  if (v === 'Crítico' || v === 'No cumple') return ['t-r', v]
  if (v === 'Con observaciones' || v === 'Malo' || v === 'No') return ['t-a', v === 'No' ? 'No suficiente' : v]
  if (v === 'Cumple' || v === 'Sin observaciones' || v === 'Bueno' || v === 'Sí') return ['t-g', v === 'Sí' ? 'Suficiente' : v]
  return ['', '']
}

// Motivos de la etiqueta (No cumple, Crítico, Con observaciones, No suficiente…): lista de textos cortos
const dec = (n) => String(Math.round(n * 100) / 100).replace('.', ',')
export function reasons(k, r, camps) {
  const S = SHK[k]
  const o = calc(k, r, camps)
  const lab = (c) => (S.allCols.find((x) => x[0] === c) || [c, c])[1].replace(/^¿|\?$/g, '')
  const out = []
  const si = (c, v, txt) => { if (r[c] === v) out.push(txt || `${lab(c)}: ${v}`) }
  switch (k) {
    case 'DOR':
      if (N0(o.O) > 0) out.push(`Duermen ${num(r.M)} personas y el área (${dec(o.I)} m²) alcanza para ${o.N}: ${o.O === 1 ? 'falta 1 plaza' : `faltan ${o.O} plazas`} (${P.m2Cama} m² por persona)`)
      if (o.P === 'No') out.push(`Altura ${dec(num(r.H))} m, menor al mínimo de ${dec(P.altDorm)} m`)
      si('Q', 'Sí', 'Literas de más de 2 niveles')
      if (sepMal(r)) out.push(num(r.SEP) != null ? `Separación entre literas ${dec(num(r.SEP))} m, menor al mínimo de ${dec(P.sepLit)} m` : 'Separación entre literas menor a 1,5 m')
      si('D', 'Mixto', 'Dormitorio de uso mixto (hombres y mujeres juntos)')
      // Paredes lisas y lavables: se registra como dato, pero no define si el cuarto cumple (decisión dic 2026)
      break
    case 'COC':
      if (o.W === 'No') out.push(`Comedor de ${dec(o.R)} m² para ${o.T} comensales: se necesitan ${dec(o.V)} m² (${dec(P.m2Com)} m² por persona)`)
      if (N0(o.U) > 0) out.push(o.U === 1 ? 'Falta 1 puesto (silla)' : `Faltan ${o.U} puestos (sillas)`)
      break
    case 'BOD': {
      si('Z', 'Sí', 'Químicos o peróxido junto a balanceado o combustibles')
      const chem = ['Químicos', 'Peróxido de hidrógeno', 'Combustible y lubricantes'].includes(r.C)
      ;['K', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y'].forEach((c) => {
        if (r[c] === 'No') out.push(`Sin ${lab(c).charAt(0).toLowerCase() + lab(c).slice(1)}${chem && ['V', 'W', 'X', 'Y'].includes(c) ? ' (obligatorio en esta bodega)' : ''}`)
      })
      si('AA', 'Malo'); si('AB', 'Malo')
      break
    }
    case 'ANE':
      si('K', 'Sí', 'Hay olores o afloramiento')
      si('L', 'Sí', 'Hay fugas o rebose')
      if (r.C === 'Descarga directa' || r.C === 'Letrina / pozo ciego') out.push(`Tipo de sistema: ${r.C}`)
      si('Q', 'No', 'Tapas y registros en mal estado')
      si('S', 'Malo')
      break
    default: {
      const v = o[S.st] ?? r[S.st]
      if (v === 'Malo' || v === 'No') out.push(`${lab(S.st)}: ${v}`)
    }
  }
  return out
}

// Tabla Art. 40 (servicios higiénicos por sexo)
const TL = [1, 11, 21, 31, 41, 51, 61, 71, 81, 91]
const TI = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6]
const TV = [1, 2, 2, 3, 3, 3, 3, 5, 5, 6]
const TD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
function req(n, t, extra) {
  if (n <= 0) return 0
  if (n <= 100) {
    let i = 0
    while (i < 9 && n >= TL[i + 1]) i++
    return t[i]
  }
  return t[9] + Math.ceil((n - 100) / extra)
}

// Equivalente a una fila de la hoja Resumen
export function resumen(c, D) {
  const dg = D.camps[c] || {}
  const cd = calc('DG', dg, D.camps)
  const R = (k) => D.recs[k].filter((r) => r.B === c)
  const o = {}
  o.av = SH.filter((s) => R(s.k).length).length
  const dor = R('DOR')
  o.hasDor = dor.length > 0
  o.def = dor.reduce((a, r) => a + N0(calc('DOR', r, D.camps).O), 0)
  o.dorNo = dor.filter((r) => calc('DOR', r, D.camps).AB === 'No cumple').length
  const ss = R('SSH')
  o.hasSsh = ss.length > 0
  const sum = (u, f) => ss.filter((r) => r.C === u).reduce((a, r) => a + N0(r[f]), 0)
  let falt = 0
  ;[['Hombres', N0(cd.O)], ['Mujeres', N0(cd.P)]].forEach(([u, n]) => {
    const ri = req(n, TI, 15), rl = req(n, TV, 15), rd = req(n, TD, 10)
    const ei = sum(u, 'E') + (u === 'Hombres' ? Math.min(sum(u, 'G'), Math.floor(ri / 2)) : 0)
    falt += Math.max(0, ri - ei) + Math.max(0, rl - sum(u, 'H')) + Math.max(0, rd - sum(u, 'I'))
  })
  o.ssh = falt
  o.mix = ss.filter((r) => r.C === 'Mixto').length
  const cm = R('COC').reduce((a, r) => a + N0(r.S), 0)
  o.com = N0(dg.R) ? Math.max(0, N0(dg.R) - cm) : ''
  const ag = R('AGU')[0]
  o.aut = ag ? calc('AGU', ag, D.camps).U : ''
  o.crit = R('BOD').filter((r) => calc('BOD', r, D.camps).AC === 'Crítico').length + R('ANE').filter((r) => calc('ANE', r, D.camps).T === 'Crítico').length
  o.capex = SH.reduce((a, s) => a + R(s.k).reduce((b, r) => b + N0(r[costCol(s.k)]), 0), 0)
  return o
}

// Texto corto para identificar una ficha en listas y en el selector de plantillas
export function recLabel(k, r) {
  const s = SHK[k]
  const t = s.tl ? r[s.tl] : ''
  const m = {
    DOR: [r.PER, r.D, r.F && r.G ? `${r.F}×${r.G} m` : ''],
    BOD: [r.D, r.I],
    TAL: [r.D],
    SSH: [r.C, `${N0(r.E)} inod. · ${N0(r.I)} duchas`],
    AGU: [r.D, r.F ? r.F + ' m³' : ''],
    ANE: [r.D, r.F ? r.F + ' m³' : ''],
    COC: [r.P && r.Q ? `Comedor ${r.P}×${r.Q} m` : '', r.S ? r.S + ' puestos' : '']
  }[k] || []
  return { t: t || '', m: m.filter(Boolean).join(' · ') }
}
