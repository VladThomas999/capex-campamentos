// Planos de campamentos (imágenes en public/planos/<CAMPAMENTO>/) y su cuadro de áreas.
// Para agregar un plano: exportar el PDF a JPG (completo ~3600 px y miniatura ~900 px, sufijo _min),
// copiarlos a public/planos/<CAMPAMENTO>/ y agregar aquí su ficha con los espacios del cuadro de áreas.
// x, y, alt en metros; area en m². "sub" = subdivisiones (cuartos) de un espacio. techo: CR, SC, CP, AD.
// "ficha" = _id de la ficha de la app asociada a ese espacio (para mostrar personas que duermen y aforo).
export const TECHO = {
  CR: 'Con cielo raso (altura a cielo raso)',
  SC: 'Sin cielo raso (altura a estructura de cubierta)',
  CP: 'Cubierta propia: zinc, contenedor… (altura a la cara inferior)',
  AD: 'Al descubierto (sin techo)'
}

export const PLANOS = {
  BIOREY: [
    {
      id: 'B1', titulo: 'Planta · Bloque 1', lamina: '01 / 03', fecha: '15/12/2026', img: '/planos/BIOREY/bloque1', nota: 'Cielo raso elevado a 2,30 m (antes 2,20 m) para cumplir el Art. 35.',
      espacios: [
        { n: '1', esp: 'Dormitorios B1', x: 6.25, y: 28.74, area: 179.63, alt: 2.3, techo: 'CR', sub: [
          { n: '1.1', esp: 'Baño', x: 6.25, y: 3.45, area: 21.56, alt: 2.3, techo: 'CR' },
          { n: '1.2', esp: 'Cuarto 1', ficha: 'DOR-BIOREY-B1-C1', x: 6.25, y: 5.5725, area: 34.83, alt: 2.3, techo: 'CR' },
          { n: '1.3', esp: 'Cuarto 2', ficha: 'DOR-BIOREY-B1-C2', x: 6.25, y: 5.5725, area: 34.83, alt: 2.3, techo: 'CR' },
          { n: '1.4', esp: 'Cuarto 3', ficha: 'DOR-BIOREY-B1-C3', x: 6.25, y: 5.5725, area: 34.83, alt: 2.3, techo: 'CR' },
          { n: '1.5', esp: 'Cuarto 4', ficha: 'DOR-BIOREY-B1-C4', x: 6.25, y: 5.8725, area: 36.70, alt: 2.3, techo: 'CR' },
          { n: '1.6', esp: 'Cuarto 5', ficha: 'DOR-BIOREY-B1-C5', x: 3.125, y: 2.70, area: 8.44, alt: 2.3, techo: 'CR' },
          { n: '1.7', esp: 'Cuarto 6', ficha: 'DOR-BIOREY-B1-C6', x: 3.125, y: 2.70, area: 8.44, alt: 2.3, techo: 'CR' }
        ] },
        { n: '2', esp: 'Lavandería', x: 5.70, y: 3.00, area: 17.10, alt: null, techo: 'AD' },
        { n: '3', esp: 'Área de descanso', x: 4.40, y: 12.20, area: 53.68, alt: 2.49, techo: 'CP' },
        { n: '4', esp: 'Contenedor seguridad', x: 4.20, y: 2.80, area: 11.76, alt: 2.00, techo: 'CP' }
      ]
    },
    {
      id: 'B2', titulo: 'Planta · Bloque 2', lamina: '02 / 03', fecha: '21/12/2026', img: '/planos/BIOREY/bloque2',
      espacios: [
        { n: '1', esp: 'Estructura principal', x: 8.80, y: 26.97, area: 237.34, alt: 2.5, techo: 'CR', sub: [
          { n: '1.1', esp: 'Oficina Adm', x: 8.80, y: 3.92, area: 34.50, alt: 2.5, techo: 'CR' },
          { n: '1.2', esp: 'Cuarto Biólogos', ficha: 'DOR-BIOREY-B2-BIO', x: 8.80, y: 5.50, area: 48.40, alt: 2.5, techo: 'CR' },
          { n: '1.3', esp: 'Cocina', ficha: 'COC-BIOREY-B2', x: 8.80, y: 14.90, area: 131.12, alt: 2.5, techo: 'CR' },
          { n: '1.4', esp: 'Cuarto de cocineros', ficha: 'DOR-BIOREY-B2-COC', x: 8.80, y: 2.65, area: 23.32, alt: 2.5, techo: 'CR' }
        ] }
      ]
    },
    {
      id: 'B3', titulo: 'Planta · Bloque 3 (Contenedor)', lamina: '03 / 03', fecha: '21/12/2026', img: '/planos/BIOREY/bloque3',
      espacios: [
        { n: '1', esp: 'Contenedor B3', ficha: 'DOR-BIOREY-B3-CONT', x: 2.21, y: 4.78, area: 10.56, alt: 2.30, techo: 'CP' }
      ]
    }
  ]
}

// Área total de un plano = suma de los espacios principales (las subdivisiones ya están dentro)
export const areaPlano = (p) => Math.round(p.espacios.reduce((a, e) => a + e.area, 0) * 100) / 100
export const cuartosPlano = (p) => p.espacios.reduce((a, e) => a + (e.sub ? e.sub.length : 0), 0)
export const planosDe = (camp) => PLANOS[camp] || []
