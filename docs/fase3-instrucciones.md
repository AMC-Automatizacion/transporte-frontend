# Fase 3 · Instrucciones comunes para migrar pantallas al Design System de Ejecución

Plan: `transporte-backend/docs/PLAN-design-system-ejecucion.md`. Contrato: `docs/design-system-ejecucion.md` (léelo entero). Referencias visuales: `sigoc-cco/docs/SIGOC_Design_System_Ejecucion.html` y `sigoc-cco/docs/SIGOC_Diseno_Ejecucion.html`.

## Situación al empezar la fase 3

- Los componentes del DS ya existen en `src/components/ui/` con sus pruebas:
  - **Controles:** Button, ButtonLink, ModalButton, `clasesBoton.ts`, Field, Input, Select, Textarea, Checkbox, Radio, Toggle, TimeField, MultiSelect, NumberStepper, Tabs, SegmentedControl, Badge, StatusBadge, `estados.ts`, ChipPlazo, Tooltip.
  - **Indicadores y avisos:** KpiCard, EmptyState, Skeleton, Alert.
  - **Capas:** Modal (también exporta `CapaModal`, `BotonCapa`, `PasosCapa`), ConfirmDialog, Drawer, Card, Popover, Dropdown, StepBar, ToastContainer, NotificationsPopover.
  - **Datos y armazón:** DataPanel, Table + TableShell, Pagination, RowActions, BulkBar, HeaderPage, AppShell, Topbar.
  - Lee la cabecera y las props de cada uno antes de usarlo.
- **Los componentes viejos de `common/` son puentes** (reexportan o adaptan a `ui/`): Boton, BotonEnlace, MensajeModal, MarcoModalAprobacion, DrawerLateral, BarraPie, SeccionDrawer, PanelTabla, Paginacion, AccionesFila/BotonIcono, EncabezadoPagina, AvisoEnLinea, Insignia, StatusBadge, EtiquetaEstado, Pestanas, SelectorSegmentado, TarjetaIndicador, ContadorNumero, CampoDrawer, SelectorTokens, FormikField…
  - Por eso todas las pantallas ya se ven con el DS.
  - **Al final de la fase el coordinador cambia las importaciones que queden y borra los puentes.** Tú, en los archivos que toques, importa directamente desde `components/ui/` y usa las variantes del DS: `variante="primary"`, `outline`, `soft`, `ghost`, `error`, `softError` o `success`; `Badge` success, warning, info, error, primary, outline o ghost; `Alert` warning, info, error o success.
  - Las variantes viejas (primario, secundario, advertencia…) dejan de usarse en tus archivos.

## Qué hacer en cada pantalla y componente de tu área

1. **Encabezado:** `HeaderPage`, con el ChipPlazo y la fecha en `acciones`. A lo sumo un botón `primary`; el resto `outline`.
2. **Listas:** `DataPanel` + `Table` (genérica sobre TanStack, con paginación en el navegador). Las tablas grandes llevan fila de filtros si se pueden filtrar por columna. Lo que no es una lista (matrices, filas agrupadas o fusionadas, línea de tiempo, grilla de permisos) va en `TableShell`, con el mismo marco.
3. **Celdas:**
   - sin salto de línea donde el DS lo pide: ajustar columnas o usar texto recortado con `title`;
   - nunca una tabla vacía sin mensaje: usar `EmptyState`, con el mismo texto que hoy;
   - mientras carga, `Skeleton`.
4. **Paginación:** `Pagination` en toda tabla o lista paginada, como hoy.
5. **Acciones de fila:** `RowActions` (botón suave cuadrado con tooltip; eliminar en `softError`; apagado con el motivo en el tooltip).
6. **KPIs:** `KpiCard` con su `icono` (uno del mapa de `common/Iconos.tsx` que diga algo) y su `tono`.
7. **Estados:** `StatusBadge` (diccionario `ui/estados.ts`). Etiquetas que no son estado: `Badge`. Un estado nunca tiene aspecto de enlace.
8. **Avisos:** `Alert` (sólido, con acción opcional). El resultado de una acción va en un toast (`toast.*`), como hoy.
9. **Modales:**
   - `Modal`: estándar 36rem, confirmación 30rem y amplio 56rem (el que lleva tablas). Cabecera blanca, cuerpo en `Card`, pie con `ModalButton` (cancelar en rojo a la izquierda; el principal según la acción: guardar azul, firmar o aprobar en verde, eliminar en rojo).
   - Confirmaciones: `mensaje.confirmar` (ConfirmDialog). Eliminar pide escribir el nombre o la placa (`confirmarEscribiendo`) donde hoy ya lo pide.
10. **Cajones:** `Drawer` (sm, md o lg) con `Card`. **Popovers:** `Popover` (330 px, en portal, Esc y clic afuera); nada de paneles absolutos o `details.dropdown` hechos a mano. **Menús:** `Dropdown`.
11. **Formularios:** `Field` (etiqueta arriba, en mayúsculas) con Input, Select, Textarea, Checkbox, Radio, Toggle o TimeField; `MultiSelect`; `NumberStepper`; `SegmentedControl` en lugar de los `role="radio"` hechos a mano; `Tabs` en lugar de los `tablist` hechos a mano.
12. **Horas que se muestran:** siempre `formatHora12(hora)` o `rangoHora12(inicio, fin)`, de `utils/horario.util.ts` («8:00 AM – 4:30 PM»).
    - Se reemplazan en pantalla `comoHoraInstitucional`, `comoHorario`, `comoHoraConMeridiano`, `horarioLegible`, «HHhMM» y `Intl` con `hour12:false`.
    - Lo que se ENVÍA al servidor no cambia: sigue en «HH:mm».
    - Los textos que arma una utilidad para guardar (notas, observaciones) no cambian.
13. **Códigos, placas e identificadores:** clase `app-id`.
14. **Estilos sueltos: ninguno** en tus archivos.
    - No van hex, `rgb()`, `text-[..]`, `rounded-[..]`, `shadow-[..]`, `h-/w-/min-w-/max-w-[NNpx]`, `tracking-[..]`, `bg-[var(--app-…)]`, `text-[var(…)]`, `border-[…]`, `style={{…}}` de presentación ni clases propias que repliquen botones, badges, tablas, modales o alertas.
    - Se permiten: las utilidades de la escala (`rounded-field/control/card/kpi/modal/panel/badge`, `shadow-card/pop/panel`, `h-ctl-sm/md/modal/filter`, `bg-exito-fondo`…, `text-ayuda`, `text-13`), el espaciado y el layout de Tailwind (`grid`, `gap-3`, `px-4`, `w-full`, `max-w-xs`…) y los anchos estándar (`w-64`, `w-80`…).
    - **Excepciones (D8):** el color que manda el servidor (franja y chip del formulario) y la geometría calculada (anchos en % de barras, posiciones de la línea de tiempo), en `style`.
    - Si un ancho o tamaño es imprescindible y no hay utilidad, **extiende el componente de `ui/`** (prop nueva, opcional y compatible) o agrega una clase en la hoja del DS que corresponda. Anótalo en tu informe. Antes de editar un archivo de `ui/`, vuelve a leerlo (otro agente puede haberlo tocado) y haz cambios chicos y aditivos.
15. **Textos de negocio, lógica, validaciones, endpoints y permisos: no se cambian.**
16. **Al terminar tu área, borra los componentes y el CSS que queden sin uso** (`grep` antes de borrar). **No borres los puentes de `common/`**: lo hace el coordinador.

## Pruebas

- Adapta las pruebas que fallen por presentación: clases, tamaños, orden visual, formato de hora en pantalla («08H00» → «8:00 AM»), tablas que cambian de marcado o nombres accesibles de la paginación nueva («Página siguiente»; el campo «Página»).
- **No debilites las pruebas de negocio.**
- Si una prueba depende del texto institucional porque es lo que se envía al servidor, el texto se queda.

## Convivencia

- Otros tres agentes migran otras áreas al mismo tiempo, en el mismo árbol.
- **No edites archivos fuera de tu lista.** Si `tsc` o una prueba fallan solo en archivos de otra área, ignóralos.
- No ejecutes docker, no hagas commits y no instales paquetes.

## Verificar antes de terminar

- `npx tsc -b --noEmit`: tus archivos limpios.
- `npx eslint <tus archivos>`.
- `npx vitest run <tus carpetas> --maxWorkers=2` y después `npx vitest run --maxWorkers=2`; arregla lo que sea de tu área.
- Revisa con `grep` que en tus archivos no queden los patrones prohibidos del punto 14.

## Informe final (breve)

- Pantallas y componentes migrados.
- Componentes y CSS borrados.
- Extensiones hechas a `ui/` (archivo y prop).
- Pruebas modificadas y por qué.
- Lo que quedó fuera de la regla con su motivo.
- Una lista «ruta → componentes de ui usados → igual al DS: sí/no» para el inventario.
