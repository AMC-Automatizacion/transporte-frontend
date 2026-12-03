# SIGOC · Design System de Ejecución (contrato de implementación)

Plan: `transporte-backend/docs/PLAN-design-system-ejecucion.md` (aprobado el 2026-11-26).

**Referencias:**
- `sigoc-cco/docs/SIGOC_Design_System_Ejecucion.html` (secciones 01–22)
- `sigoc-cco/docs/SIGOC_Diseno_Ejecucion.html` (pantalla de ejemplo)

Este archivo fija **cómo** se aplica el DS en el código: dónde viven los tokens, qué componentes hay y con qué props, y qué reemplaza a qué.

## Reglas

1. El diseño se define una sola vez, en tres lugares: el tema de daisyUI y la escala en `src/index.css`, los tokens en `src/styles/foundation/design-tokens.css` y los componentes en `src/components/ui/`.
2. **Las páginas y features solo usan los componentes de `ui/`.** No se permiten:
   - colores hex o rgb;
   - `font-size`, `border-radius`, sombras o alturas sueltas (`text-[..]`, `rounded-[..]`, `shadow-[..]`, `h-[..px]`);
   - `tracking-[..]`;
   - estilos inline de presentación;
   - clases propias que repliquen botones, badges, tablas, modales o alertas.
3. Si falta algo, se extiende el componente de `ui/`; no se estiliza en la pantalla.
4. **Excepciones (D8):**
   - el color que manda el servidor: franja y chip de cada formulario, en `style`;
   - la geometría calculada: anchos en % de barras, posiciones de la línea de tiempo y de la franja de 24 h.
5. Solo tema claro.
6. No cambian la lógica, los endpoints, las validaciones ni los textos de negocio.
7. Horas en pantalla: siempre `formatHora12` («1:49 PM») o `rangoHora12` («8:00 AM – 4:30 PM»), de `utils/horario.util.ts`. Lo que se envía al servidor sigue en «HH:mm».
8. Ningún texto mide menos de 12 px (`text-xs`).
9. Códigos, placas y números de orden van con `.app-id` (monoespaciada, 700, `secondary`).

## Tokens

- **Sección 21, tal cual:**
  - el tema de daisyUI va en `src/index.css`;
  - el `:root` de `--app-*` va en `src/styles/foundation/design-tokens.css`.
- **Escala de Tailwind (`@theme` en `index.css`):**

| Grupo | Utilidades |
|---|---|
| Radios | `rounded-field` .5rem · `rounded-control` .85rem · `rounded-card` 1rem · `rounded-kpi` 1.25rem · `rounded-modal` 1.05rem · `rounded-panel` 1.5rem · `rounded-badge` 999px |
| Radios de Tailwind remapeados | `sm` y `md` = field · `lg` y `xl` = card · `2xl` y `3xl` = panel |
| Sombras | `shadow-card` (`--app-card-shadow`) · `shadow-pop` (`--app-pop-shadow`) · `shadow-panel` (`--app-data-panel-shadow`). Remapeo: `sm`/`md` = card, `lg` = pop, `xl`/`2xl` = panel |
| Alturas | `h-ctl-sm` 2rem · `h-ctl-md` 2.5rem · `h-ctl-modal` 2.6875rem · `h-ctl-filter` 1.85rem (también `min-h-*` y `w-*`) |
| Tipografía | `text-xs` 12 · `text-13` · `text-sm` 14 · `text-base` 16; roles en `ui/` |
| Familias tenues | `bg-{exito|aviso|error|info|neutro}-fondo`, `border-…-borde`, `text-…-texto`, derivadas de la paleta. Son para fondos de tarjetas y celdas, nunca para un estado (el estado es `StatusBadge`) |
| Ayuda y texto | `text-ayuda` = `--app-muted` (#5a6d99) |

## Componentes (`src/components/ui/`)

Los nombres son los del mapa de la sección 22. Las props van en español, como en todo el repo y como en Ejecución (`Boton`, `DialogoModal`). Cada componente tiene su `*.spec.tsx`.

| Componente | Props principales | Reemplaza a |
|---|---|---|
| `Button` | `variante`: primary · outline · soft · ghost · error · softError · success · secondary; `tamano`: sm (2rem) · md (2.5rem); `icono`; `cuadrado` (solo icono, con `etiqueta` → tooltip y aria); `tooltip`; `deshabilitado` + `motivoDeshabilitado` (va al tooltip); `cargando` | `common/Boton`, `BotonIcono` |
| `ButtonLink` | Igual que `Button`, sobre `Link` | `BotonEnlace` |
| `ModalButton` | `accion`: cancelar (#ea3446) · guardar (azul) · firmar (verde) · eliminar (rojo) · secundario; min 8.5rem × 2.6875rem, radio .85rem, .93rem 700 | Botones de los pies de modales y cajones |
| `HeaderPage` | `kicker`, `titulo`, `subtitulo`, `acciones` (una sola `Button primary`, el resto `outline`; el `ChipPlazo` va aquí), `chips` (perfil, fecha, semana, estado), `debajo` | `EncabezadoPagina` |
| `KpiCard` | `icono`, `valor`, `etiqueta`, `detalle`, `tono` (primary · success · info · warning · error), `activa`, `atencion`, `accion` (texto accesible), `onClick` (opcional: sin él es informativa, un `div` sin chevron), `extra` (barra `.ds-kpi-barra`, 120 × 4 px bajo el texto). Siempre blanca: `atencion` solo pasa el icono al tono de aviso; todas con «›», la activa con borde primary y anillo | `TarjetaIndicador` |
| `Field` | `etiqueta`, `obligatorio`, `ayuda`, `error`, `htmlFor`, `children` | `CampoDrawer`, `CampoCajon`, `FormikField` (envoltorio) |
| `Input`, `Select`, `Textarea` | Nativos con `error?: boolean` | Clases sueltas `input`/`select` |
| `Checkbox`, `Radio`, `Toggle` | `etiqueta`, `checked`, `onChange`, `deshabilitado` | `toggle-sm`, `app-interruptor`, radios hechos a mano |
| `TimePicker` | `valor` («HH:mm»), `onCambio`, `etiqueta`, `pasoMinutos` (15; 30 en horarios de operativos, RN-07), `horaInicio` (duración y «+1 día» en Fin), `compacto` | Hora con datalist, `TimeField`, `CampoHora24`, `type="time"`. Muestra «8:00 AM» en el campo; popover de 220 px solo con las columnas Hora · Min · AM/PM (AM/PM cierra); «✕» para borrar; escritura libre («830p») (2026-12-02) |
| `MultiSelect` | API de `SelectorTokens`; chips de máximo 180 px recortados | `forms/SelectorTokens` |
| `Combobox` | `opciones` [{ valor, nombre, descripcion, marca, motivoApagada }], `valor`, `onCambiar`, `idEtiqueta`, `idDescripcion`, `obligatorio`, `anchoMinimoLista`, `anchoMaximoExplicacion`; la explicación de la opción activa se abre al lado | Listas `combobox`/`listbox` hechas a mano (Transporte requerido) |
| `NumberStepper` | API de `ContadorNumero` (2.5rem); `etiquetaRestar`, `etiquetaSumar`, `soloBotones` (la cifra solo se lee) | `common/ContadorNumero` |
| `Tabs` | API de `Pestanas`; por pestaña `deshabilitada` + `motivo` y `marcaVisible`; `prefijoId`, `sinPaneles` | `common/Pestanas` y los `tablist` hechos a mano |
| `SegmentedControl` | API de `SelectorSegmentado` | `SelectorSegmentado` y los `role="radio"` hechos a mano |
| `StatusBadge` | `estado` (texto) → variante por el diccionario único `ui/estados.ts` | `StatusBadge`, `EtiquetaEstado`, `EtiquetaCarga`, `EstadoTransporte` |
| `Badge` | `variante`: success · warning · info · error · primary · outline · ghost; con `onClick` + `presionado` es un chip de filtro (`<button>` con `aria-pressed`) | `Insignia` (etiquetas que no son estado) |
| `ChipPlazo` | `estado`: abierto · porCerrar · cerrado; `texto` | `ChipVentanaJornada`, `AvisoVentana` (chip), chip de cierre |
| `DataPanel` | `titulo` o `cabecera` (Tabs), `contador` (no junto a pestañas que ya llevan el suyo), `buscador` {valor, onCambio, placeholder} — el buscador va SIEMPRE aquí, en la cabecera —, `acciones`, `filtros`, `nota`, `pie`, `children` | `PanelTabla`, `PanelCatalogo`, `TarjetaPaso` |
| `FilterBar` | `children` (segmentado, `FiltroSelect`, chips), `onLimpiar`, `hayFiltros`, `etiqueta`. UNA fila de ancho automático; `FiltroSelect` mide 200–260 px; «Limpiar filtros» a la derecha, deshabilitado sin filtros puestos | Filtros apilados a ancho completo en cada pantalla |
| `Table` | Genérica sobre TanStack: `columnas`, `datos`, `idFila`, `vacio` {titulo, texto, accion}, `cargando`, `filtros` (fila de filtros), `seleccion`, `paginacion` {tamano, opciones}, `claseFila`. **Tablas completas (2026-11-27):** `table-layout: auto` al ancho del panel, sin scroll ni columnas fijas; `meta.tipoCelda` (`id`, `numero`, `acciones`) marca lo que no salta de línea; la columna `acciones` lo es por omisión | Tablas propias |
| `TableShell` | Tablas que no son listas (matrices, filas agrupadas): mismo marco y celdas. Con `matriz` (Turnos, Traslados, calendario de taller) conserva su scroll interno y la cabecera fija | `<table className="app-data-table">` |
| `Celda` (`ui/Celda.tsx`) | `CeldaId` (mono, una línea), `LineaSecundaria` (12,5 px muted, con `rotulo` «Tel.»), `CeldaHorario` («8:00 AM –» / «4:00 PM»), `CeldaPersona` (nombre y cargo), `CeldaNumero` (cifras tabulares) y `PuntoDeColor`. Las observaciones son `common/NotasObservacion`: todas, completas, en tarjetas tenues con autor y fecha | «…», `line-clamp`, popovers para ver texto recortado, `font-mono` y `text-xs` sueltos en las celdas |
| `Pagination` | `pagina` (desde 0), `tamano`, `total`, `onPagina`, `onTamano?`, `opciones` [10,25,50], `sinTamano`. Siempre completo, aunque haya una sola página (« ‹ › » deshabilitados). Las tablas que paginan en el navegador usan `usePaginaLocal` (`cambiarTamano`) o `Table paginacion` | `common/Paginacion` |
| `RowActions` | `acciones`: [{ icono, etiqueta, onClick, deshabilitado, motivo, peligro, conTexto }], `menu`, `conTexto` (todas con rótulo en una fila; bajo 1366 px, iconos con tooltip) | `AccionesFila` |
| `BulkBar` | `cantidad`, `children` (acciones), `onQuitarSeleccion` | Barras de lote propias |
| `EmptyState` | `icono`, `titulo`, `texto`, `accion` | Vacíos propios |
| `Skeleton` | `filas`, `columnas` | `Loading` dentro de tablas y paneles |

### Tablas completas (2026-11-27)

Plan `transporte-backend/docs/PLAN-tablas-completas.md`, referencia `sigoc-cco/docs/Prototipo_Tabla_Completa.html`. En las tablas se ve toda la información, sin efectos. Reemplaza, el mismo día, a «tablas sin desbordes» (tabla fija, columnas fijas, «…» y Popover).

| Regla | Cómo |
|---|---|
| Ancho | `table-layout: auto`, 100 % del panel, sin scroll horizontal |
| Celdas | `white-space: normal`, `overflow-wrap: break-word` (nunca `anywhere`: no se parten palabras), `vertical-align: top`; la fila crece. Solo no saltan de línea el identificador, el horario (dos líneas fijas) y las acciones (`ds-sin-salto`) |
| Agrupar | Operativo (código + formulario con su punto de color), Personal (todas las personas, cada una con su cargo y «Tel.»), Lugar (zonal + punto), Transporte (tipo + conductor y placa). En Jornada y Matriz la institución va bajo el tipo de control. Las columnas que se pintan dentro de otra las define `COLUMNA_UNIDA` (`utils/listadoOperativos.util.ts`) y su filtro busca también en ellas |
| Badges en tabla | Varias líneas, a la izquierda, radio .75rem |
| Acciones | Grilla 2 × 2 de botones soft de 2rem con tooltip (`RowActions`; `disposicion="linea"` para acciones con texto fuera de una tabla; `conTexto` en las tablas con espacio, como Flota) |
| Cabecera | Sin sticky, puede ir en dos líneas, `letter-spacing: .08em` |
| Matrices | Turnos, Traslados y el calendario de taller: `TableShell matriz`, con su scroll y su cabecera fija (D6) |
| Control | `pruebas-visuales/tablas-completas.spec.ts`: con textos largos (`textosLargos.ts`), 16 tablas en 1366 × 768 y 1920 × 1080: sin scroll horizontal, ninguna celda con `scrollWidth > clientWidth` y ningún «…» ni límite de líneas |

## Diccionario de estados (`ui/estados.ts`)

| Variante | Estados |
|---|---|
| success | Aprobado, Firmado, Disponible, Resuelta, Al día, Carga baja (y sus sinónimos del sistema: Asignado/Emitida/Vigente/Activo/Listo) |
| warning | Pendiente (también «Pendiente · N hojas»), Por vencer, Taller, Carga media (y Devuelta, Sin asignar, Por revisar…) |
| info | En revisión, Asignado hoy, Nueva |
| error | Rechazado, Vencida, Falló, Fuera de plazo, Carga alta |
| outline / ghost | Borrador, Obsoleta, Sin estado, Inactivo, De baja |

Un estado nunca tiene aspecto de enlace.

**Carga del personal, semáforo (2026-11-27, plan `transporte-backend/docs/PLAN-carga-circular.md`):** baja = success `#6ed0bd` (texto `#0f6b52`), media = warning `#f48a42` (texto `#b5560f`), alta = error `#cb1f03`. El nivel es el índice contra la cuota justa del puesto (bajo el 80 %, ±20 %, sobre el 120 %; `claseDePersona`, sin recalcular). Un solo diccionario, `utils/cargaPersonal.util.ts`, para:
- `ui/CargaRing`: anillo de 38 px, o 46 px en el cajón, que se llena contra el doble de la cuota;
- `cuadro/PersonaConCarga`: anillo, nombre y, debajo, cargo · nivel en color · «N op. esta semana»;
- `cuadro/LeyendaCarga`, el botón «Ver reparto de carga» (`semaforo="personal"`) y los dos cajones del reparto.

Las usan el Registro de operativo, Editar operativo, adicional, patrulla y Jornada. El aviso de carga alta antes de agregar conserva su disparador de siempre. La DAF (fatiga de conductores) conserva `BadgeCarga` y `TONO_CARGA`. Reemplaza al diccionario de esa misma mañana (media = info, alta = warning, nunca error).

**Botones:** el rojo es solo para Cancelar y Eliminar. «Limpiar» del registro va en `outline`.

**Ajustes del 2026-11-27:** plan `transporte-backend/docs/PLAN-ajustes-design-system.md`, referencia `sigoc-cco/docs/SIGOC_Ajustes_Diseno.html`.
