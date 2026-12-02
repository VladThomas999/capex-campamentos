# Levantamiento CAPEX Campamentos – PWA (beta 0.3)

Aplicación web progresiva (PWA) para levantar en campo la infraestructura de los campamentos
(plantilla `CAPEX_nov_2026.xlsx`). Funciona en **iPhone, Android y computadora**, **sin internet**
una vez instalada, y no tiene costo: GitHub (código) + Vercel (hosting con SSL automático).

## Qué hace

- Formularios con las mismas hojas y columnas del Excel: Datos generales, Dormitorios, Cocina y comedor,
  Bodegas, Talleres, Baterías sanitarias, Agua potable y Aguas negras.
- Cálculos automáticos iguales a las fórmulas del Excel (aforo, déficit, "No cumple", "Crítico",
  artefactos sanitarios según Art. 40, autonomía de agua, CAPEX por campamento).
- Plantillas: crear una ficha copiando los datos de otra, duplicar y copiar datos.
- Fotos con la cámara: se reducen a 1600 px y se guardan con su nombre final
  (`DOR-D001_GRANMAR_1.jpg`).
- Exporta:
  - **Paquete .zip**: Excel + carpeta `Fotos/<campamento>/` + `respaldo_datos.json`.
  - **Excel .xlsx**: encabezados en la fila 3 y datos desde la fila 4, con las mismas letras de columna que la plantilla.
- Importa paquetes .zip de otros encargados y los une. De cada ficha se queda con la versión más reciente.
- Todo se guarda en el dispositivo (IndexedDB). No hay servidor ni base de datos en la nube.

## Estructura

```
capex-pwa/
├── index.html                 Página base (metadatos PWA para iPhone y Android)
├── package.json               Dependencias: react, react-dom, vite
├── vite.config.js
├── vercel.json                Encabezados para el service worker
├── public/
│   ├── manifest.webmanifest   Nombre, colores e íconos de la app instalada
│   ├── sw.js                  Service worker: guarda la app para abrirla sin internet
│   ├── apple-touch-icon.png
│   └── icons/
└── src/
    ├── main.jsx               Arranque y registro del service worker
    ├── App.jsx                Estado, navegación y acciones (crear, copiar, eliminar)
    ├── styles.css
    ├── lib/
    │   ├── schema.js          Hojas, columnas, listas desplegables, campamentos y encargados
    │   ├── calc.js            Fórmulas del Excel y hoja Resumen
    │   ├── storage.js         IndexedDB (datos y fotos)
    │   ├── exporter.js        Excel, paquete .zip e importación
    │   ├── zip.js             Crear y leer .zip (sin librerías)
    │   └── files.js           Descargar/compartir archivos y comprimir fotos
    └── components/            Pantallas: Home, Camp, FormView, PhotoField, Picker, ExportView…
```

## Publicar gratis (una sola vez, unos 15 minutos)

### 1. Subir el código a GitHub
1. Crea una cuenta en <https://github.com> (gratis).
2. Botón **New repository** → nombre `capex-campamentos` → **Private** → *Create repository*.
3. En la página del repositorio: **Add file → Upload files**.
4. Descomprime el .zip del proyecto en tu computadora y **arrastra el contenido de la carpeta
   `capex-pwa`** (no la carpeta en sí): `index.html`, `package.json`, `src`, `public`, etc.
5. Escribe un mensaje (por ejemplo "Beta 0.3") y presiona **Commit changes**.

### 2. Publicar en Vercel
1. Entra a <https://vercel.com> → **Sign Up** → **Continue with GitHub** (plan *Hobby*, gratis).
2. **Add New… → Project** → busca `capex-campamentos` → **Import**.
3. Vercel detecta **Vite** solo. No cambies nada → **Deploy**.
4. En 1–2 minutos te da una dirección como `https://capex-campamentos.vercel.app`, con SSL (https) automático.

### 3. Instalar en cada equipo
- **iPhone:** abre la dirección en **Safari** → botón **Compartir** → **Añadir a pantalla de inicio**.
  Ábrela siempre desde ese ícono.
- **Android:** abre en **Chrome** → aparece **Instalar app** (o menú ⋮ → *Instalar app*).
- **Computadora (Chrome/Edge):** ícono de instalar en la barra de direcciones.

Después de abrirla una vez con internet, ya funciona sin señal.

### Actualizar la app
Sube los archivos cambiados a GitHub (Upload files → Commit). Vercel publica solo.
En `public/sw.js` cambia `VERSION` (por ejemplo `capex-v0.3.1`) para que los teléfonos descarguen la versión nueva
la próxima vez que abran la app con internet. **Los datos guardados no se pierden al actualizar.**

## Probar en la computadora (opcional, requiere Node.js 20+)
```
npm install
npm run dev        # http://localhost:5173
npm run build      # genera la carpeta dist (lo mismo que hace Vercel)
```

## Buenas prácticas de uso
- Exporta el **paquete .zip** al terminar cada visita y guárdalo en OneDrive. Los datos viven solo en el equipo.
- En iPhone, usa la app **instalada**. Si se usa solo desde Safari, iOS puede borrar sus datos tras días sin abrirla.
- Para consolidar: cada encargado exporta su paquete y una persona los importa todos en su equipo. Luego exporta el Excel con "Todos".

## Limitaciones de la beta
- Sin sincronización automática entre equipos: se hace con paquetes .zip.
- Los parámetros "Referenciales" del Excel (1,2 m²/comensal y 150/50 L por persona) están fijos en `src/lib/calc.js` / `schema.js` (`P`).
- La lista de campamentos y encargados está en `src/lib/schema.js` (`CAMPS`, `ENC`).
