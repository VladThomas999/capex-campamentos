# Contexto del proyecto para Claude

## Quién trabaja aquí
- **Daniel Vargas**, Asistente SISO en Naturisa S.A. (Guayaquil, Ecuador). Profesional en Seguridad y Salud en el Trabajo, no es programador.
- Responde **siempre en español**, con lenguaje claro, profesional y sin tecnicismos innecesarios. Si usas un término técnico, explícalo en una línea.
- Forma de trabajo: **por etapas**. Primero explica el plan y espera su aprobación en cambios grandes; luego ejecuta. Propón mejoras cuando las veas.
- Equipo: Windows **sin permisos de administrador**. Tiene VS Code y Git 2.56. **No tiene Node.js**, así que no se puede ejecutar `npm install`, `npm run dev` ni `npm run build` en su PC. No intentes instalar programas.

## Qué es la app
PWA "Recolección de datos – Levantamiento CAPEX" para que los encargados SISO levanten en campo, **sin internet**, la infraestructura de los campamentos de camaroneras (dormitorios, cocina y comedor, bodegas, talleres, baterías sanitarias, agua potable y aguas negras). Con eso Jefatura arma el plan CAPEX (inversiones) y verifica el cumplimiento del AM MDT-2024-196, Anexo 3, que desarrolla el DE 255.

- Publicada en **https://capex-campamentos.vercel.app** (Vercel, plan Hobby gratis).
- Repositorio: **VladThomas999/capex-campamentos** (privado). Cada push a `main` lo publica Vercel automáticamente en 1–2 minutos.
- Plantilla oficial desde `capex-v0.5.0-beta` (actualizada en `capex-v0.8.0-beta` con el archivo CAPEX_ACTUALIZADO: IDs por campamento y abreviaturas `LstAbrev`/`LstAbrevCamp`): **CAPEX_DE_CAMPAMENTOS** (`public/plantilla_capex.xlsx`). La app muestra y exporta solo sus columnas, con su misma letra (mapa `XL` en `schema.js`).
  - Las **claves internas** de cada ficha siguen siendo las letras de la plantilla anterior CAPEX_nov_2026 (no cambian, así los datos guardados siguen sirviendo). `S.cols` = columnas visibles `[clave, etiqueta, tipo, letraExcel]`; `S.allCols` = todas, incluidas las ocultas. Campos que la plantilla ya no tiene quedan guardados pero no se muestran ni exportan.
  - Campo nuevo **Personal** en Dormitorios: clave interna `PER`, columna D del Excel.
  - **Separación entre literas** (desde `capex-v0.8.5-beta`): se escribe la medida en metros, clave interna `SEP`, columna S del Excel. Cumple si es ≥ 1,5 m (`P.sepLit`, Parámetros!B7). Las fichas antiguas sin medida usan su respuesta Sí/No (`R`) (`sepMal` en `calc.js`). La fórmula de la columna X del Excel acepta las dos.
  - Exportar = abrir la plantilla, escribir los datos desde la fila 4 (conserva fórmulas, Resumen, listas y formato; Excel recalcula al abrir). La plantilla está extendida a 600 filas por hoja (Datos generales: 58) y guardada sin compresión para que la app la lea; si se cambia la plantilla, regenerarla igual.
- Encargados: Christian, Daniel, Franklin, Hellen, Jean (39 campamentos en total, 10 de Daniel). ACUALIT 2 y AQUANATURISA S.A.S. se quitaron de la lista (`EXCLUIDOS` en `schema.js`): sus datos guardados no se borran y, si tienen fichas, se siguen mostrando.
- **La app ya no maneja fotos** (desde `capex-v0.3.7`). La plantilla CAPEX_DE_CAMPAMENTOS no tiene columna de fotos. El paquete .zip solo lleva el Excel y `respaldo_datos.json`; al importar paquetes antiguos se ignora su carpeta `Fotos`. En Exportar hay un botón para borrar las fotos que quedaron guardadas de versiones anteriores.

## Tecnología
- React 19 + Vite 7, sin otras dependencias. Todo se guarda primero en el dispositivo (IndexedDB) y funciona sin internet.
- **Sincronización en la nube (Supabase)** desde `capex-v0.4.0-beta`: proyecto `Poryecto_DatosCamp` (organización SISOVT), URL `https://bigqevbxoaptunflwziw.supabase.co`, clave pública `app_capex` (publishable, puede ir en el código). Nunca usar ni pedir la clave secreta.
  - `src/lib/cloud.js`: inicio de sesión (REST de Supabase Auth, sin librerías), sesión en localStorage, `syncOnce` (sube pendientes y baja cambios desde `D.sync.last`) y `merge` (gana la versión más reciente por `_u`; fichas eliminadas como "borrada").
  - Estado de sincronización en `D.sync = { pushed, last, tomb, at }`; `D.localOnly` = usar sin cuenta.
  - Tablas `perfiles` (rol `encargado` o `jefatura`), `campamentos`, `fichas`; reglas RLS en `supabase/schema.sql` (ejecutar en el SQL Editor).
  - Usuarios: se invitan desde Supabase → Authentication → Users → Invite user; el enlace abre la app y pide crear contraseña. Luego asignar encargado/rol con el UPDATE del final de `schema.sql`.
  - Supabase → Authentication → URL Configuration: Site URL debe ser la dirección de la app publicada.
- `public/sw.js`: service worker propio para funcionar offline. **En cada cambio que se publique, sube el número de `VERSION`** (p. ej. `capex-v0.3.3` → `capex-v0.3.4`) para que los celulares descarguen la versión nueva.
- `public/manifest.webmanifest`: nombre, colores e íconos de la app instalada.

## Archivos clave
| Archivo | Contenido |
|---|---|
| `src/lib/schema.js` | Hojas, columnas, tipos de campo, listas (`LS`), campamentos (`CAMPS`), encargados (`ENC`), parámetros (`P`) |
| `src/lib/calc.js` | Réplica de las fórmulas del Excel (columnas grises y hoja Resumen, tabla Art. 40) |
| `src/lib/storage.js` | IndexedDB: estado; contar/borrar fotos de versiones anteriores (almacén `photos`, se conserva) |
| `src/lib/exporter.js` | Exportar Excel llenando la plantilla oficial, paquete .zip; importar y unir paquetes |
| `src/lib/zip.js` | Crear/leer ZIP sin librerías |
| `src/lib/files.js` | Compartir/descargar archivos, formatos de fecha y tamaño |
| `src/App.jsx` | Estado, navegación, crear/copiar/duplicar/eliminar fichas |
| `src/components/` | Pantallas: Home, Camp, FormView, Picker, TableView ("Ver tabla": hojas del Excel en solo lectura + descargar Excel de todos los campamentos), ExportView ("Importar datos": sincronización, importar/unir .json o .zip, respaldo .zip), InstallHint, Dialogs |
| `src/lib/planos.js` + `src/components/PlanosView.jsx` | Pestaña **Planos** del campamento (junto a Resumen): miniaturas que se amplían, cuadro de áreas con suma por bloque y total, y personas/aforo/Art. 35 tomados de la ficha de Dormitorios asociada (`ficha` = `_id`). Imágenes en `public/planos/<CAMPAMENTO>/` (`nombre.jpg` ~3600 px y `nombre_min.jpg` ~900 px). Hoy solo BIOREY (3 planos). |
| `src/styles.css` | Estilos |

## Reglas que no se deben romper
- **Compatibilidad de datos:** los encargados ya tienen datos guardados en sus celulares. No cambies las letras de columna ni los nombres de las claves en `schema.js`, ni la estructura del estado (`camps`, `recs`, `seq`, `order`) o de IndexedDB, sin una migración.
- **Excel exportado:** se genera llenando `public/plantilla_capex.xlsx` (título fila 1, descripción fila 2, encabezados fila 3, datos desde fila 4). No cambiar letras: si cambia la plantilla, actualizar el mapa `XL`.
- **IDs de ficha (desde `capex-v0.8.0-beta`):** cada ficha tiene dos códigos.
  - `_id` interno (p. ej. `DOR-D001`, `DOR-XL001`, `DOR-MG-01`): fijo y **no se muestra**; es la clave para sincronizar con la nube, unir paquetes y navegar. No cambiarlo nunca. Al importar datos de un Excel, reutilizar el `_id` de la ficha que ya existe (mismo campamento, hoja y orden) para no duplicar.
  - ID visible **automático** `[Abreviatura campamento]-[Área]-[NN]` (p. ej. `BF-DOR-05`), igual a la fórmula de la columna A del Excel: correlativo por campamento y hoja, empieza en 01. Lo calcula `refreshCodes(D)` / `recCode(r)` en `schema.js`; abreviaturas en `ABREV` (hoja Listas, columnas P y Q). Sin abreviatura → `SIN-ABREV`. El orden de las fichas lo da `_o` (al crear = fecha; al importar = fila del Excel) y si falta, el `_id` (`recOrder`). En el Excel exportado la columna A conserva su fórmula.
- **Fotos:** no volver a agregar fotos en la app sin consultar. La columna de fotos (tipo `fot` en `schema.js`) no se muestra en el formulario y se exporta vacía.
- **Plantillas:** al copiar una ficha se copian todos los campos excepto `_id`, `_o`, `A`, campamento y la columna de fotos.
- Interfaz pensada para celular, uso a una mano y al sol: botones de 44 px como mínimo, texto de 16 px o más.

## Identidad visual
Logo "Recolección de datos" (`public/logo-full.png` centrado en Inicio; `public/logo-mark.png` en la cabecera). Paleta del logo: azul marino `#0F4470`, celeste `#2CA8DC`. El rojo `#C62828` se reserva para alertas (No / No cumple / Crítico).

## Cómo verificar cambios sin Node
- Revisa la sintaxis con cuidado antes de hacer commit (no hay compilación local).
- Después del push, revisa que el despliegue en Vercel termine bien. Si falla, Daniel copiará el error.
- Mensajes de commit en español, describiendo el cambio para un no programador.

## Ideas pendientes (consultar antes de implementar)
