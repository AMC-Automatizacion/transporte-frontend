# CLAUDE.md — Transporte Frontend

Aplicación web del **Módulo Transportes / Cuadro de Colores Operativo** de la Agencia
Metropolitana de Control (AMC), Quito.

> Este repositorio contiene **un solo módulo**. Las páginas y componentes del sistema de
> Instrucción fueron retirados. Si encuentras referencias a expedientes, sorteos, dictámenes
> o sustanciación, son residuos que deben eliminarse.

---

## 1. Qué hace este sistema

El Cuadro de Colores es el compilado diario de los operativos de la AMC. Nueve formularios
independientes, cada uno propiedad de un departamento, que se consolidan en una matriz que solo
ve la Dirección, y de la que se emiten órdenes de servicio individuales.

El proyecto nació porque el cuadro circulaba por WhatsApp y los intervenidos se anticipaban al
operativo. **El aislamiento de la información es el requisito que originó el encargo**, no una
buena práctica genérica.

---

## 2. Stack

| Capa | Tecnología |
|---|---|
| Framework | React 19.2 + TypeScript 5.9 |
| Construcción | Vite 7.3 |
| Estilos | Tailwind CSS 4.2 + **daisyUI 5.5** |
| Rutas | react-router-dom 7.13 |
| Formularios | Formik + Yup |
| Iconos | FontAwesome 7 — **solo `free-solid`**, y solo por `components/common/Iconos.tsx`. Ver regla 13 |
| Tablas | @tanstack/react-table 8.21 |
| Documentos | **ninguna librería.** El PDF lo genera el servidor y el navegador solo lo descarga |
| HTTP | `src/api/httpClient.ts` — **nunca `axios` directo** |
| Pruebas | **Vitest 3 + Testing Library + jsdom** (M-22) |
| Puerto | **5180** · API en **3003** |

Si una tarea parece necesitar una librería nueva, **avisa primero**.

---

## 3. Cómo ejecutar

```bash
npm install
npm run dev        # http://localhost:5180
npm test           # Vitest, una pasada
npm run test:watch # Vitest en observación
npm run lint       # debe salir con código 0
npm run build      # debe salir con código 0
```

**`VITE_AUTH_PORTAL_URL` es obligatoria (2026-10-16).** El código ya no trae una dirección del
portal de Auth por omisión: en el repositorio **no se escriben IP de servidores** (ni en código,
ni en comentarios, ni en documentación; se usan marcadores como `<IP_SERVIDOR_AUTH>`). `npm run
build` se detiene sin ella (`vite.config.ts`) y `npm run dev` muestra «Falta configurar la
dirección del portal de Auth». Para desarrollar, póngala en `.env.development.local` (ignorado).

Las pruebas viven junto al código que verifican, como `*.spec.ts` o `*.spec.tsx`. La configuración
compartida está en `src/pruebas/configuracion.ts`.

**Qué se prueba y qué no.** Se prueban **decisiones**: que un formulario ajeno no se pueda
seleccionar, que una persona no elegible muestre su motivo, que el cruce de medianoche se admita.
**No** se prueba el maquetado —que haya cuatro columnas a 1440 px se comprueba mirando—, y una
prueba que solo repita el marcado no aporta nada.

---

## 4. Estructura

```
src/
├── api/           httpClient · correlationId
├── components/
│   ├── common/    NotasObservacion (las notas de las cuatro tablas, solo lectura), Boton, AccionesFila, DrawerLateral, BarraPie (pie azul del cajón y del alta),
│   │               SeccionDrawer, CampoDrawer, MensajeModal, MensajeHost, AvisoEnLinea, Loading, Paginacion…
│   ├── ausencias/ PanelAusenciasBase — el cajón de ausencias de Personal y de Flota
│   ├── forms/     FormikField: TextInput, SelectInput, TextAreaInput
│   │               SelectorTokens: elegir varios de un catálogo, con teclado
│   ├── navbar/    Navbar, Sidebar, SelectorRolPruebas
│   └── cuadro/    Componentes del módulo. FormOperativo (el formulario único del operativo, `modo`
│                   alta | edicion | adicional), SelectorPersonal, SelectorFormulario (P-01, con «N hoy»
│                   y recientes), ObservacionesOperativo (las notas, alta y cajón), DrawerOperativo,
│                   TablaOperativos, NotasDeFila (las notas de la Jornada y la Matriz)…
├── config/        routes · navigation · env · usuariosPrueba · validationSchemas
├── context/       UserContext · ThemeContext · FechaDafContext
├── hooks/         useCuadroDiario · useFormulariosPermitidos · useVentanaCarga
├── interfaces/    Operativo · Formulario · CuadroDiario · Personal · Transporte · Alerta
├── layouts/       MainLayout · LoginLayout
├── pages/         Las nueve pantallas
├── providers/     AppProviders (monta el único MensajeHost) · ThemeProvider · UserProvider
├── pruebas/       configuracion.ts — preparación común de Vitest
├── services/      Un servicio por dominio
├── styles/        Tokens y hojas del sistema visual
└── utils/         horario.util — espejo de RangoHorario, solo para experiencia de usuario
                   listadoOperativos.util — texto de cada columna, filtrado y paginación
                   valoresOperativo.util — valores del formulario de operativo
                   ventanaCarga.util — «todavía no» frente a «ya no», solo para el aviso
                   flota.util — reglas puras de «Flota y garajes»: filtros, estado de
                     documentos (espejo), placa, patrón, hoy en Quito (ver PV-33)
                   formularioFlota.util — valores, validación y envío de sus tres cajones
                   banner.util — texto legible sobre el color del banner, y descarga
                   ordenes.util — sobre qué operativos se puede emitir, y por qué no
                   personal.util — nombres en español de los enumerados, y ausencias
                   parametro.util — rango admisible de un parámetro, y horario de ventana
                   errorApi.util — traduce el error del servidor a decisión de interfaz
                     (`presentarError`, `varianteDeAviso`, `avisoDeFallo`)
                   traductorErrores — el fallo a título + mensaje + detalle técnico (regla 19)
                   mensaje — el servicio de mensajes: `mensaje.*` y `toast.*` (regla 19)
                   texto.util — comparar sin tildes ni mayúsculas. **Única copia**: estaba
                     repetida en listadoOperativos.util y personal.util
                   politicasOperativo.util — reglas puras del formulario del operativo: qué
                     falta y en qué tarjeta, horario por persona, estado del pie del alta
                   selectorFormulario.util — selector de P-01: filtrar sin tildes, agrupar por
                     dueño, conteos, recientes (solo ids) y la línea de ayuda
                   estadoPieDrawer.util — el estado del pie de todo cajón (regla 18)
                   notasOperativo.util — las notas de la sesión: agregar, corregir, quitar,
                     fecha de Quito y la nota escrita sin «Agregar» al enviar (regla 14)
                   compartirUnidad.util — «compartir unidad»: lo que se dice a la DAF, invitados
                     de un anfitrión y el aviso de la intención retirada
                   notasDeTabla.util — las notas de la celda «Observaciones» (P-01/P-02): las
                     `notas` del servidor (NOTA y COMPARTIDA) o armadas con `observaciones`, el
                     texto que filtra y las fechas cortas de Quito
```

---

## 5. Las diecisiete pantallas

> **Y las tres últimas llegaron el 2026-08-31, con la implementación DAF.** Salen del
> levantamiento con Planificación de Transporte del 28-AGO:
>
> | Pantalla | Qué cierra |
> |---|---|
> | **P-14 · Jornada de los conductores** | El hallazgo central: el sistema modelaba «un operativo, un conductor» y el **38 % de las asignaciones reales encadenan más de uno**. Es una **vista**: no asigna |
> | **P-15 · Capacidad de flota** | `PUT /transporte/capacidad/:fecha` existía desde M-18 y **ningún componente lo llamaba**, así que RN-46 no se disparaba nunca en producción |
> | **P-16 · Mantenimiento de vehículos** | `MANTENIMIENTO` estaba en el enumerado desde el esquema inicial y **nadie podía escribirlo**: parar un vehículo era un `INSERT` a mano |
>
> **P-14 no es un tablero de arrastrar y soltar, y es deliberado.** Una línea de tiempo
> gráfica exige clases CSS que el inventario de `docs/FASE5-diseno-interfaz.md` §2.2 no
> tiene, y la regla 1 no admite excepciones por comodidad; y arrastrar solo tendría sentido
> si el sistema pudiera proponer dónde cae cada operativo, lo que exige el tiempo de
> traslado entre puntos —la pregunta Q-03, sin respuesta—. Ampliar el inventario **se
> decide, no se supone**.

> **Y la decimotercera llegó el 2026-08-26: `/cuadro/jornada`.** Es la Jornada del Día,
> con el diseño de la matriz y el personal editable solo donde `t_formulario_rol` lo concede.
>
> **La abren los tres departamentales desde el 2026-09-01, y CADA UNO VE SOLO SUS FORMULARIOS
> (2026-09-15).** Al principio la jornada mostraba los **nueve** formularios «solo en lectura y
> sin el personal ajeno», para dar visibilidad del día. El 2026-09-15 el negocio revirtió esa
> apertura: `componer` (backend) descarta las secciones que el rol solo leería (por
> `t_formulario_rol`, sobre la UNIÓN de sus roles), así que **el resto ni siquiera aparece**.
> DMIP_OPERATIVOS ve 1,2,3,4; INSPECCIONES 5,6,8; DMIT 4,6,7,9. Pesa más el aislamiento (RN-48)
> que ver el volumen ajeno; ya no hay «personal ajeno» que recortar porque la sección no viaja.
>
> **Son dos preguntas distintas y ahora son dos campos distintos.** `acceso` sigue diciendo
> qué autoridad tiene el rol; **`puedeEditarPersonal`** dice si esta pantalla es donde la
> ejerce. Sale de la columna `frol_edita_desde_jornada`, así que **aquí no se comprueba
> ningún rol** y conceder el camino es un `UPDATE`. Si algún día vuelve a derivarse de
> `acceso`, cae la prueba «con ESCRITURA pero sin el camino, tampoco ofrece nada».
>
> **No es P-04 ni la sustituye, y no comparte con ella ni un componente.** La matriz sigue
> siendo del Director, con su PDF y su cierre; P-13 no tiene ninguno de los dos. Son dos
> pantallas con dos permisos, y compartir piezas sería por donde se colara una regresión en la
> que más se restringe.
>
> **Excel sí, desde el 2026-11-12 (decisión del usuario).** «Exportar Excel» en la cabecera del
> panel llama a `GET /jornada/:fecha/exportar[?formulario=<código>]` (`JornadaService.exportarJornada`)
> y descarga `Jornada_del_Dia_<cuadro>.xlsx`: el libro de la Matriz (Resumen · Jornada · Datos) con
> SOLO los formularios del rol, Perfil, ventana y Alcance en el encabezado, el cargo bajo el nombre y
> el aviso de composición en Observaciones. Lo arma el servidor (`libro-cuadro-xlsx.ts`); la pantalla
> no comparte componentes con P-04.
>
> **Amplía el alcance de lectura de cuatro formularios a nueve**, que es una excepción a
> PER-02 tomada por el negocio con RN-48 sobre la mesa. Está documentada en
> `docs/FASE2-documentacion-funcional.md` §4.4.

> **Y la duodécima llegó el 2026-08-20: `/administracion/flota`.** No trajo backend: los ocho
> endpoints de `/administracion/conductores` y `/administracion/vehiculos` existían desde M-17 y
> **solo se podían usar con curl**. Era la limitación L-11, y dejaba la flota en cero, es decir
> PV-03, es decir que la DAF no podía asignar transporte a nada.
>
> **Eran nueve hasta el 2026-08-19.** Se sumaron dos de administración al retirar la
> semilla: las cuentas se sembraban desde un archivo de insumo y, sin él, dar de alta a
> alguien era una sentencia SQL a mano. `CONSTRUIDAS` sigue tipado como
> `Record<Ruta, ReactNode>`: si agrega una ruta sin su pantalla, TypeScript lo dirá.

| Ruta | Página | Perfiles |
|---|---|---|
| `/cuadro/registro` | Registro de operativo | DMIP Operativos, DMIP Inspecciones, DMIT |
| `/cuadro/mis-operativos` | Mis operativos | Ídem |
| `/cuadro/transporte` | **Planificar el día** | DAF. **Flujo guiado en 4 pasos desde el 2026-10-08** (Preparar → Asignar → Fin del día → Emitir). Ver la nota de abajo |
| `/cuadro/jornada-conductores` | Redirige a Planificar el día (vista «Tabla» del paso 2) | — |
| `/cuadro/capacidad` | Redirige a Planificar el día (paso 1, vehículos que salen) | — |
| `/administracion/mantenimiento` | Redirige a Flota y garajes › Vehículos, en el calendario semanal (`?tab=vehiculos&vista=calendario`) | **Retirada el 2026-10-20**: la parada se programa desde la fila del vehículo, con el permiso `flota:mantenimiento`. Ya no está en el menú |
| `/cuadro/jornada` | Jornada del Día | Los **tres** departamentales desde el 2026-09-01. Cada rol ve **solo sus formularios** (los que escribe o aporta) desde el 2026-09-15. La acción de personal solo donde el servidor la concede (`frol_edita_desde_jornada`); para los demás es consulta |
| `/cuadro/matriz` | Matriz Consolidada del Día | **Solo Director** |
| `/cuadro/ordenes` | Órdenes de servicio | **Solo Director** |
| `/mis-ordenes` | Mis órdenes | Funcionario |
| `/administracion/personal` | Personal y disponibilidad | **Administrador DMIP y Administrador DMIT**, y cada uno ve **solo sus áreas**: el DMIP «Unidad de Operativos», «Inspector General» e «Inspector Técnico»; el DMIT «Personal de Instrucción». Lo acota el servidor por `func_direccion`, no el menú. **Rediseñada el 2026-10-08**: ver la nota de abajo |
| `/administracion/catalogos-cuadro` | Catálogos del cuadro | Permiso `catalogos:administrar`. **Rediseñada el 2026-10-12; configuración propia por formulario desde el 2026-10-13; «Zonas de la ciudad» es su primera pestaña desde el 2026-11-05** (`?tab=zonas`): ver la nota de abajo |
| `/administracion/zonas-ciudad` | Redirige | A `/administracion/catalogos-cuadro?tab=zonas` (`Navigate replace`) desde el 2026-11-05; ya no está en el menú |
| `/administracion/ventanas` | Ventanas y parámetros | Administrador |
| `/administracion/roles-auth` | Roles de Auth central | Administrador |
| `/administracion/usuarios` | Cuentas del cuadro | Administrador |
| `/administracion/flota` | **Flota y garajes** | **Solo Administrador DAF** desde el 2026-09-01. **Rediseñada el 2026-10-14**: ver la nota de abajo |
| `/administracion/permisos` | Permisos por rol | Permiso `permisos:administrar` (hoy el Administrador general). Edita la matriz rol↔permiso sin desplegar (RBAC, 2026-09-16) |
| `/home/reportes` (las viejas `/home/reportes/<tipo>` redirigen con `?tipo=`) | **Reportes — solo Dirección por ahora**: generador (tipo, filtros, columnas, plantillas, PDF/Excel/CSV, ahora o en segundo plano) y centro de descargas | **Solo Director** desde el 2026-11-09 (permisos `reportes:<tipo>`, migración `20261109180000`); la ruta y la única entrada del menú abren con cualquiera de los cuatro **y el rol DIRECTOR** (desde el 2026-11-10, `config/reportes.ts`, como Órdenes de servicio). Alcance: toda la AMC, también con otro rol departamental. Ningún otro rol tiene la entrada del menú ni la ruta; se conceden desde «Permisos por rol» |

> **«Planificar el día» (P-03), rediseñada el 2026-10-08 como FLUJO GUIADO EN 4 PASOS.** Antes
> mostraba a la vez lista de chequeo, cinco indicadores, cuatro controles, dos paneles y la línea de
> tiempo. Ahora un `Stepper` navegable (`common/Stepper.tsx` con `onIr`) y UNA acción por paso,
> en `components/transporte/planificar/`: **1 Preparar** (requisitos del servidor con su acción;
> vehículos que salen con «Confirmar/Corregir»; ficha del conductor en el mismo cajón de Flota, `CompletarConductor` → `DrawerConductor`),
> **2 Asignar** (barra `progress`, «Asignar automáticamente» = optimizador sobre los pendientes,
> «Opciones (n)» en `dropdown`, sugerencia de libres por SIMULACIÓN, columna «Sin conductor»,
> línea de tiempo `linea/LineaConductores.tsx` con los avisos como chips, o tabla; cajón
> `DrawerCandidatos` con categoría y motivo del servidor —desde el 2026-10-16; era `ModalCandidatos`—, y la
> tarea de taller en `DrawerTareaTaller`), **3 Fin del día** (garaje sugerido y
> parqueadero con N.º de acta obligatorio) y **4 Emitir** (hojas de ruta con estado
> Pendiente/Emitida/«cambio posterior»). **El paso no se guarda: se deriva** del resumen
> `GET /transporte/jornada-daf/:fecha` con `derivarPaso` (`utils/planificarDia.util.ts`, espejo
> de la política del servidor). Se retiraron la vista de tabla heredada (bandeja, panel clásico de dos
> campos, destinos, P-14), los KPIs, «Por cubrir» con arrastrar y soltar, «Libres del día»,
> «Capacidad confirmada», el modal de propuesta y «Antes de asignar». Contrato:
> `transporte-backend/docs/CONTRATO-planificar-dia.md`.
> **Compartir unidad (2026-10-19, plan «compartir unidad»).** Quien registra deja la INTENCIÓN y la DAF
> la ejecuta (RN-40). La tarjeta del pendiente dice «Pide compartir con X» o «Exclusivo: <justificación>»
> (`utils/compartirUnidad.util.ts`). En `DrawerCandidatos`, sin asignación actual, la sección **«Compartir
> unidad»** (`GET /transporte/tramos/:id/compartibles`) lista los operativos ya asignados con los que puede
> viajar —el pedido primero, «Solicitado por el registrante»; los incompatibles apagados con su motivo; «X ·
> conductor · placa · N de M asientos libres»— y [Compartir unidad] (`acento`) llama a
> `POST /transporte/tramos/compartir`. Quitar a un anfitrión avisa antes a quién deja sin conductor y después
> dice el `aviso` del servidor (`DELETE …/asignacion` responde 200 con `{ liberados, aviso }`). En la línea
> de tiempo anfitrión e invitados son UN viaje (`fundirCompartidos`), «· Compartido con X». En la tabla, la
> insignia «Compartido con X». **«La misma unidad» (2026-10-19, aclaración del negocio):** se comparte el
> conductor con su vehículo, así que basta UN traslado en común —un «dejar y retirar» comparte el dejar con
> un «solo dejar»—. El registro lo dice bajo las opciones (`notaMismaUnidad`: «Viajarán juntos para dejar
> al personal; el mismo conductor y vehículo harán también el retiro si su agenda lo permite…») y, si no es
> compatible, escribe el motivo («No se puede compartir con X: …», no solo en el `title`). En el cajón,
> cada anfitrión dice «Comparte: dejar · Retiro con la misma unidad: viable / no viable (motivo)»
> (`detalleMismaUnidad`); si al compartir un traslado propio queda pendiente, sale un aviso de advertencia,
> y la tarjeta dice «Dejar compartido con X · falta el retiro» (`estadoMismaUnidad`). **Sin traslado en común
> pero sin cruce** (un «solo retirar» de la tarde con un «solo dejar» de la mañana) la opción se llama «Usar la
> misma unidad que X» (`rotuloCompartir`; en el cajón, `accionCompartir`) y la nota dice «No viajan juntos: el
> mismo conductor y vehículo pueden hacer el retiro después del traslado de X…». En el grupo A/B/C la nota dice
> con quién va cada traslado (`comparteCon`: «retirar al personal con OCPMO-002»). **«Completo» comparte unidad
> (2026-10-20):** la unidad que acompaña un «completo» todo el día puede dejar y retirar a otros del MISMO sitio. El registro
> lo dice con `contiene` («La unidad acompaña su operativo todo el día y además deja y retira al personal de X, sin moverse de
> su punto.») o `contenidoEn` («Viajará en la unidad que acompaña a X todo el día.»), en `notaMismaUnidad`; en el cajón,
> `detalleMismaUnidad` lo dice según `completo` (`ABARCA` / `DENTRO`). **Los asientos se cuentan POR MOMENTO (2026-10-21,
> decisión definitiva del negocio):** lo que va a bordo a cada hora —el «completo» todo el día, cada dejar y cada retirar
> en su traslado—. `textoAsientos` dice «Al dejar (08:00): 3 de 3 · Al retirar (16:00): 3 de 3» (`asientosPorMomento`),
> «Ocupará 3 de 4 asientos» con un solo momento o, si no cabe, «0 de 2 asientos libres» con el motivo del servidor («No caben a
> las 08:00: la unidad llevaría 3 personas y el vehículo tiene 2 asientos.»). Con la PMA-3370 en 3 asientos caben los cuatro
> operativos del 21-OCT. Por unas horas del mismo día rigió «todo el grupo»; se revirtió. En la línea de tiempo el grupo es UNA barra del «completo», del primer inicio
> al último fin, con el dejar y el retirar marcados dentro y dichos en el `title` (`fundirCompartidos(tramos, inicioJornada)` →
> `marcas`). **Desde el 2026-10-21 el «completo» es la raíz y también lo hace «Asignar automáticamente»:** el
> optimizador propone los dejar y retirar del mismo punto en la unidad del «completo» (salen en `compartidos`) y `PasoAsignar`
> confirma aunque la propuesta no traiga asignaciones (`textoAsignacionAutomatica`: «… N traslados viajan en una unidad ya
> asignada»). En `DrawerCandidatos`, el conductor ocupado solo por esa unidad llega como categoría `COMPARTE` («Misma
> unidad», `app-insignia-suave`, motivo «Comparte unidad con X») y su botón «Compartir unidad» (`acento`) llama a
> `POST /transporte/tramos/compartir` con `compartirCon`. Contrato:
> `transporte-backend/docs/CONTRATO-compartir-unidad.md`.
> **Sustitución de flota (2026-10-15).** En el cajón de candidatos, «Cambiar vehículo» pide
> `POST /transporte/evaluar/vehiculos` SOLO para ese candidato y abre un desplegable con la flota del
> día: arranca en la placa propuesta, las que darían 409 van deshabilitadas con su motivo («— en
> taller», «— ocupada por …»), las de aviso se eligen con el aviso debajo, y «Sin vehículo» envía
> `null`. Asignar sin placa lo dice en el mensaje («sin vehículo: falta la placa») y en la línea de
> tiempo (distintivo «Sin vehículo»; el operativo sigue PENDIENTE hasta tener placa). RN-40 intacta:
> la placa es uno de los dos campos de la DAF. «Traslados entre zonales» dice cuántos pares usan aún la
> regla general (`cobertura`). Contrato: `transporte-backend/docs/CONTRATO-sustitucion-flota.md`.

> **«Traslados entre zonales» (2026-10-20, plan de traslados).**
> - **Aviso de impacto antes de guardar.** «Guardar cambios» pregunta primero
>   `POST /administracion/traslados/verificar-impacto` (`TrasladosService.verificarImpacto`, mismo cuerpo que el PUT, no escribe):
>   - sin asignaciones afectadas, guarda como antes;
>   - con alguna, `MensajeModal` advertencia «Advertencia de impacto» con N, el rango («entre hoy (20/10) y el 21/10») y hasta 10 líneas (`textoParAfectado`: «21/10 · Jose Luis Sosa · OCPMO-001 (dejar) → OCPMO-005 (completo): hueco 20 min, necesita 45 (faltan 25)»), y [Cancelar] / [Guardar igual]. Guardar no retira nada: se reasigna en «Planificar el día»;
>   - si la verificación falla, no bloquea: «No se pudo verificar el impacto» con [Guardar igual].
> - **Escala de color:** corto verde, medio turquesa, largo naranja (`app-traslado-*`, tokens `--app-traslado-*`), con el rango en palabras.
> - **Al salir con cambios sin guardar** se pregunta (`useAvisoAlSalir`).
> - **Línea de tiempo:** `trasladosDe` sigue la vara del servidor. Entre el dejar y el retirar de un mismo operativo no exige traslado (`requerido: null`) y con hueco igual al traslado sí llega.
> - **Mensajes del servidor:** el «No llega» trae «(faltan X)» y se muestra tal cual (regla 7).
>
> Contrato: `transporte-backend/docs/CONTRATO-traslados.md`.

> **«Personal y disponibilidad» (P-07) en DOS PESTAÑAS (2026-10-24).** Un solo `EncabezadoPagina` (subtítulo
> según la pestaña) y un solo `PanelTabla` con `Pestanas sobreBarra` «Maestro de personal» · «Cobertura por
> turnos», en `?tab=maestro|cobertura` (maestro por omisión). La cobertura solo para quien gestiona Instrucción
> (y sin 404); si no, sin pestañas y con el título «Maestro de personal». `MatrizCobertura` queda MONTADA
> (`marco`), así cada pestaña conserva sus filtros. Enlaces de navegación: «Ver turnos» en la fila (solo
> Instrucción; `AccionesFila` acepta varias `propia`) y «Ausente dd/mm–dd/mm» abren la cobertura con la persona
> en el buscador (`enfoque`; la ausencia, en su mes); en la cobertura el nombre abre el MISMO `PanelAusencias`
> (`onVerAusencias`), y registrar o quitar una ausencia relee la matriz (`recarga`). **Cajón de Ausencias
> (Personal y Flota):** «Registrar ausencia» en el pie junto a [Cerrar], estado «✓ Se bloquearán N días (dd/mm al
> dd/mm)» o «Revise las fechas» (apagado), errores en línea con el texto del servidor (`textoSolape` de cada
> envoltorio), ayuda bajo las fechas (`ayudaFechas`) y las pasadas dicen «Historial» en vez de «Quitar».
>
> **«Personal y disponibilidad» (P-07), rediseñada el 2026-10-08.** Maestro con cabecera de una
> fila y fija, 10 por página, filtro segmentado **Activos** (por omisión) | Inactivos | Todos y un
> solo contador «N funcionarios · X activos de Y en el maestro» (Y = sus direcciones). La columna
> Estado sale de **una** consulta (`GET /administracion/personal/ausencias`), no de una por fila.
> «Editar» y «Ausencias» visibles; el «⋮» solo con Dar de baja / Reactivar, ambos con modal de
> confirmación (la baja conserva su motivo obligatorio). Alta en dos pasos: el paso 1 oculta a quien
> ya tiene ficha **vigente** (`tieneFichaActiva`, casilla para mostrarlos), muestra las bajas sin poder
> elegirlas, filtra por dependencia y avanza con doble clic; el paso 2 va por secciones, valida
> teléfono `09…` y correo personal (espejo del servidor) **solo tras intentar guardar** y envía
> `origen: "AUTH" | "MANUAL"` —con AUTH el servidor toma el correo institucional de Auth—. Modal de
> ausencias con mensaje en vivo (`utils/ausencias.util.ts`), aviso de los operativos que la ausencia
> **no** retira y estado En curso / Próxima / Pasada (las pasadas no se quitan). Contrato:
> `transporte-backend/docs/CONTRATO-personal-rediseno.md`.
>
> **Eliminar una ficha sin relaciones (2026-11-06).** Las acciones de la fila son [Editar] [Ausencias]
> [Desactivar | Reactivar] [Eliminar] (más «Ver turnos» en Instrucción). «Eliminar» va al final, en
> `peligro` con la papelera; con `puedeEliminar = false` (llega en `GET /administracion/personal`) se ve
> apagado (`aria-disabled`) y el `Tooltip` dice `motivoNoEliminable` tal cual («Tiene 1 operativo.
> Desactívelo en su lugar.»). Confirma con `MensajeModal` peligro «¿Eliminar a <nombre>?» — «Se borrará su
> ficha del maestro. Esta acción no se puede deshacer.» (botón rojo relleno) y llama a
> `PersonalService.eliminar` → `DELETE /administracion/personal/:id/permanente`. Un 409
> `PERSONAL_CON_REGISTROS` (por ejemplo, le asignaron un operativo mientras tanto) deja el MISMO modal en
> error con el texto del servidor. Hecho: toast «Ficha eliminada» y la tabla se relee. La columna «Acciones»
> y las de dato corto (Cédula, Área, Zonal, Jornada, Teléfono, Estado) van con `w-px whitespace-nowrap`
> (encabezado «Acciones» a la derecha); «Apellidos y nombres» y «Correos» se reparten el espacio libre.

> **«Catálogos del cuadro» (P-08), rediseñada el 2026-10-12.** Cabecera con el selector del
> formulario que se configura (`SelectorFormularioCabecera`, con su color; pregunta si hay áreas sin
> guardar), áreas en barra plegable, tres pestañas (`tabs tabs-border`) con el número de activos y
> una barra común (buscar, Todos | Activos | Inactivos, contador, alta). Zonales en acordeón
> (`AcordeonZonales`; las abiertas las guarda la página, abierta la primera, la búsqueda abre las
> que coinciden). Crear y editar en un cajón (`DrawerValorCatalogo`, `ancho="md"` desde el cajón estándar) con aviso de
> duplicado en vivo (`utils/catalogos.util.ts`, espejo del 409 del servidor). «Eliminar» llega
> apagado con el motivo del servidor (`puedeEliminar`). Se retiraron `SelectorFormularioAdmin` y
> `PanelPuntosEncuentro`; `TablaCatalogo` y `ModalCatalogo` se retiraron el 2026-10-13.
> **Desde el 2026-10-13 cada formulario tiene su configuración PROPIA**: zonales, puntos, tipos e
> instituciones son del formulario elegido, todo viaja por `/administracion/catalogos/:codigo/…`
> y no hay copias ni «Disponible en los formularios». **Desde el 2026-11-05 un formulario no crea
> zonales: AGREGA zonas del maestro** con «+ Agregar zonales» (`catalogos/DrawerAgregarZonales.tsx`,
> `md`): casillas de las zonas activas que aún no tiene («Zonal Calderón · Norte»), buscador, «N zonas
> por agregar» y un solo `agregarZonales(codigo, zonaIds)`. Sin zonas libres, lo dice y enlaza a
> «Zonas de la ciudad». El nombre y el sector de la cabecera del acordeón son los del maestro; la
> zonal ya no tiene «Editar» (solo Desactivar/Activar y Eliminar) y `DrawerValorCatalogo` ya no tiene
> el tipo zonal. Al cambiar de formulario se recarga todo, se limpia la búsqueda y se cierran los
> acordeones. `GET /zonales` (zonas de la ciudad) sigue sirviendo a personal, flota y
> cobertura. Contrato: `transporte-backend/docs/CONTRATO-zonal-por-formulario.md`.
> **Desde el 2026-10-24 el selector del formulario va BAJO EL TÍTULO** (`debajo` de `EncabezadoPagina`): rótulo
> azul en mayúsculas, caja de 44 px con borde azul de 2 px y, pegado, el `CuadroFormulario` (`lg`, 40 px) con su
> color y número; a su derecha, en la misma línea, las áreas («ÁREAS DE PERSONAL ADMITIDAS» + «Cambiar», que
> despliega el mismo cuerpo de chips). Ya no hay panel azul de áreas.
> Acepta `?formulario=<código o id>&areas=abierto` (2026-10-13): abre con ese formulario y la barra
> de áreas desplegada. Es el ÚNICO sitio donde se editan las áreas de un formulario.

> **«Zonas de la ciudad» (2026-11-05): la tabla maestra de las zonales, PRIMERA PESTAÑA de Catálogos del cuadro.**
> Nació como pantalla aparte y el mismo día pasó a ser la primera pestaña (`?tab=zonas`): es la pestaña por omisión
> si la dirección no pide otra ni un formulario (`?formulario=` abre sus puntos), y cambiar de pestaña escribe `?tab=`
> con `history.replaceState` (la página se monta también sin enrutador). **Con ella activa NO se muestran el selector del
> formulario ni las áreas (2026-11-06; del 5-NOV al 6-NOV se veían apagados con la nota «Común a todos los formularios»)**:
> el formulario elegido sigue en el estado y en `?formulario=` (cambiar de pestaña o de formulario escribe los dos), así que
> `?tab=zonas&formulario=PMO` abre Zonas y, al pasar a Puntos, aparece PMO. Piezas: `hooks/useZonasCiudad.ts` (carga solo al pedirla) y
> `administracion/PanelZonasCiudad.tsx` (la tabla; la página pone «+ Nueva zona», la nota y el cajón).
> `/administracion/zonas-ciudad` redirige aquí; el menú ya no la tiene. Administra `t_zonal` por `/administracion/zonas`
> (`services/zonasCiudad.service.ts`): tabla Zona (nombre y código) · Sector · Uso (una línea desde el 2026-11-06: «6 formularios · 64 puntos», «Sin uso», o «En uso» si solo
> la usan operativos, fichas o garajes; `textoUso`) · Estado · Acciones (`AccionesFila` texto: Editar, Desactivar | Reactivar,
> Eliminar). Desactivar y Eliminar llegan apagados según el servidor (`puedeDesactivar`, `puedeEliminar`) y el detalle
> va a su `Tooltip`: «No se puede eliminar: la usan 6 formularios, 120 operativos, 64 puntos, 4 fichas y 2 garajes o
> talleres. Desactívela.» (`motivoEliminarZona`) y «Primero desactive su zonal en los formularios 1, 2, 3.»
> (`motivoDesactivarZona`); el DMQ conserva su motivo y, sin uso que nombrar, se muestra el del servidor. El
> DMQ no se edita. Alta y edición en `administracion/DrawerZonaCiudad.tsx` (`md`): nombre (repetido en vivo, espejo
> del 409), sector y orden; cambiar el sector con `paresSinTiempo` > 0 lo advierte. Reglas puras en
> `utils/zonaCiudad.util.ts`. Una zona nueva aparece sola en personal, flota y traslados; en cada formulario se agrega
> en Catálogos con «Agregar zonales», cuyo «+ Crear zona nueva» abre `DrawerZonaCiudad` ENCIMA (la pila de capas de
> `DrawerLateral` cierra solo el de arriba) y, al guardar, la zona llega marcada (`zonaNuevaId`). Renombrar una zona que usan formularios avisa «El nuevo nombre se verá en los N
> formularios que la usan» (`avisoRenombre`). Contrato: `transporte-backend/docs/CONTRATO-zonas-ciudad.md`.

> **«Flota y garajes» (P-12), rediseñada el 2026-10-14.** Cuatro indicadores clicables
> (`TarjetaIndicador`, de `GET /administracion/flota/resumen`: vehículos activos, documentos por
> vencer con `DAF_DIAS_AVISO_VENCIMIENTO`, vehículos sin conductor habitual, conductores con datos
> incompletos) que abren su pestaña con su filtro, visible como ficha que se quita. Tres pestañas
> (`tabs tabs-border`) en lugar de tres tablas apiladas, con la pestaña y el filtro en la URL
> (`?tab=vehiculos|conductores|garajes&filtro=documentos|sin-conductor|incompletos`); `?conductor=<id>`
> sigue abriendo esa ficha. Barra común con Activos | De baja | Todos (Vigentes en garajes) **que
> arranca en Activos**. Distintivos de `Insignia` (nueva variante `error`): documentos, «⚠ Sin
> conductor habitual», «⚠ Sin vehículo», «⚠ Sin jornada» (antes «⚠ Sin contrato»), «⚠ Sin zonal: no se sugerirá»; patrón en
> fichas de la paleta de «Turnos del mes» (`utils/paletaTurnos.util.ts`). Acciones con `AccionesFila`
> (Editar + ⋮ con Dar de baja / Reactivar). Alta y edición en `DrawerVehiculo`, `DrawerConductor` y
> `DrawerGaraje` (`ancho="md"` (conductor `lg`) desde el cajón estándar, pie con estado, errores tras intentar guardar, repetidos de
> placa —sin guion—, cédula y nombre en vivo, descarte del cajón estándar); el patrón se arma con
> `ConstructorPatron`. La placa AAA-999/AAA-9999 se exige solo al crear o cambiarla (D4). La baja
> pregunta antes `impacto-baja`: con transporte asignado desde hoy no se ofrece (el servidor daría 409
> `RECURSO_CON_ASIGNACION`), y la de un vehículo nombra a quienes quedan sin él (D3). Garajes: sin
> combo de zonal ni alta en línea, y una sola baja (D2: «vigente» = activo y autorizado). La ficha que
> abre «Planificar el día» es el mismo `DrawerConductor` con `senalarFaltantes` desde el 2026-10-15 (D6).
> Se retiraron `ModalVehiculo`, `PanelUbicaciones`, `esquemaConductor` y `esquemaVehiculo`. Contrato:
> `transporte-backend/docs/CONTRATO-flota-y-garajes.md`.
> **Ajustes del 2026-10-15:** placa NORMALIZADA (`normalizarPlaca`, espejo del servidor: `PMA3370`,
> `pma-3370` y `PMA 3370` son `PMA-3370`) al guardar, buscar, comparar y mostrar; tope de kilometraje
> `DAF_KM_MAXIMO` (`resumen.kmMaximo`) solo al crear o al cambiarlo; «Documentos por vencer» dice
> «N sin fechas registradas» (`resumen.vehiculos.sinFechas`, borde ámbar suave si es lo único) y abre
> `?filtro=alertas-documentos` (vencidos + por vencer + sin fechas; distintivo `avisoSuave`); bajo la
> placa solo la descripción real (`descripcionVisible`: nada si repite el tipo); nombre de garaje tal
> cual se escribe; pie gris / rojo / verde; segmentado como grupo con borde. **Paginado en el
> navegador** con `Paginacion numerada ocultarSiUnaPagina` (10/25/50, `?page=&size=`, cada pestaña
> recuerda su página, vuelve a la 1 al filtrar, va a la página de la fila guardada y retrocede si una
> baja vacía la página). El menú ya no le pone `?fecha=` (`sinFechaDaf`) y la página la quita si llega.
> **Ajustes finales del 2026-10-15:** acciones como botones visibles (`AccionesFila modo="botones"`: Editar · Dar de baja en rojo · Reactivar en verde) bajo el encabezado «Acciones»; Conductores con columna «Identificación» (cédula) y «Teléfono», y solo «Licencia X» bajo el nombre; paginador numerado a 32 px / 13 px; documentos `INCOMPLETO` («Falta SOAT», «Falta matrícula») y «Sin fechas» en ámbar suave (`avisoSuave` = `badge-soft badge-warning`), rojo solo lo vencido, y la tarjeta dice «N con fechas faltantes»; kilometraje inusual (`kmSospechoso`: sobre el tope o desde 500.000) con «Revisar».
> **Ausencias de los conductores (2026-10-16, plan «ausencias-conductores-flota»).** Permiso `flota:ausencias` (DAF, Administrador DAF y Administrador). En la pestaña Conductores, «📅 Ausencias» en la fila (`AccionesFila` `propia`, apagada para un conductor de baja) abre `flota/AusenciasConductor.tsx`, que es el MISMO cajón de Personal: `ausencias/PanelAusenciasBase.tsx` (desde esta fecha `personal/PanelAusencias.tsx` es su envoltorio, sin cambio de comportamiento). Mismas situaciones y reglas (409 `AUSENCIA_SOLAPADA` / `AUSENCIA_PASADA`, en el cajón). Al registrar, los tramos que el conductor YA tiene en el rango (`tramosAfectados`) se avisan en ámbar: la ausencia no los retira; se reasignan en «Planificar el día». La columna «Estado» suma «Ausente dd/mm–dd/mm» (en curso) o «Ausencia dd/mm–dd/mm» (próxima), de UNA consulta (`hooks/useAusenciasDeLaFlota.ts`, `GET /administracion/conductores/ausencias`, sin motivo). El cajón de ausencias y el de edición nunca están abiertos a la vez. Contrato: `transporte-backend/docs/CONTRATO-ausencias-conductor.md`.
> **Mantenimiento en Vehículos, pestañas y baja real (2026-10-20, plan «flota-mantenimiento-baja»).**
> - **Pestañas:** Conductores · Vehículos · Garajes autorizados, con **Conductores por omisión** (`?tab=` sigue mandando).
> - **Cinco indicadores**, en este orden:
>   - Conductores activos;
>   - Vehículos activos;
>   - **En taller hoy** (`resumen.vehiculos.enTallerHoy`): ámbar si hay alguno y «No se ofrecen en Planificar el día». Al pulsarlo abre Vehículos › Lista con la ficha «Solo en taller ese día» (`?filtro=en-taller`);
>   - Documentos por vencer;
>   - Sin conductor habitual.
>
>   «Datos incompletos» dejó de ser tarjeta: en Conductores es el enlace «Ver N con datos incompletos».
> - **Pestaña Vehículos:**
>   - **Barra:** «Estado el día» (hoy en Quito) y [Lista | Calendario semanal] (`?vista=calendario`). Las dos vistas leen `FlotaService.disponibilidad(fecha)`, una consulta por fecha.
>   - **Lista:** columnas Placa · Descripción del vehículo (`descripcionDelVehiculo`: «Camioneta · doble cabina blanca») · Asientos · Kilometraje · Documentos · Conductores habituales · **Disponibilidad** · Estado · Acciones. Disponibilidad es «Disponible» en verde, «En taller hasta jue 22/10» en ámbar con el motivo en el tooltip, o «—» si está de baja.
>   - **Calendario** (`flota/CalendarioTaller.tsx`): placa × 7 días desde la fecha, con ‹ Anterior · Hoy · Siguiente ›, el día elegido resaltado y una barra ámbar por parada con su motivo. Solo muestra activos con paradas («Ningún vehículo en taller esta semana.») y respeta el buscador.
> - **Acciones con icono en las tres tablas.** Vehículo activo: ✎ · 🔧 Programar mantenimiento (apagado sin `flota:mantenimiento`) · ⊘ Dar de baja. De baja: ✎ · ↺ Reactivar.
> - **«Programar mantenimiento»** (`flota/DrawerMantenimiento.tsx`, `md`) reemplaza a «Ver paradas» y «Registrar parada»:
>   - **Parada:** Desde*, Hasta* y Motivo* (`MOTIVOS_PARADA`);
>   - **Cita en el taller (opcional):** taller, hora y zonal, plegada; con hora crea la TAREA;
>   - **Paradas programadas:** con su estado y Eliminar;
>   - **Cruce con otra parada:** se dice en rojo y apaga Guardar (`paradaQueSeCruza`, espejo del 409);
>   - **Traslados ya asignados:** un `MensajeModal` advertencia antes de guardar (`impactoMantenimiento`), porque la parada no los retira;
>   - **Al guardar:** toast «Mantenimiento de PMA-7057 programado» y se releen la disponibilidad, el calendario y los indicadores.
> - **Página y menú:** `MantenimientoFlotaPage`, `SemanaMantenimiento`, `TransporteService.consultarVehiculos` / `consultarSemanaMantenimiento` y `VehiculoDeLaFlota` se retiraron.
> - **La baja ya no se bloquea antes de preguntar:**
>   - `MensajeModal` peligro «¿Dar de baja PMA-7056?» («Su historial se conserva y puede reactivarlo después.»);
>   - el servidor decide y su 409, con el motivo real, queda en el mismo modal;
>   - hecha: toast «PMA-7056 dado de baja» con [Deshacer], que reactiva;
>   - «De baja» lleva en su tooltip cuándo y quién (`flota/EstadoRegistroFlota.tsx`, `bajaEn` / `bajaPorNombre`);
>   - la baja y la reactivación esperan hasta 15 s.
>
> Contrato: `transporte-backend/docs/CONTRATO-flota-y-garajes.md` §9.

> **«Formularios del cuadro» (rediseño del 2026-10-13).** Tabla propia (`TablaFormularios`) con
> buscador, Vigentes | Inactivos | Todos (arranca en Vigentes) y distintivos de `Insignia`; alta y
> edición en `DrawerFormulario` (`ancho="lg"`, cinco secciones sin número). Número y código fijos al
> editar; repetidos de número, código y prefijo en vivo; color repetido solo avisa; áreas en solo
> lectura con enlace a Catálogos; política de vehículo en tres opciones (REQUERIDO y OBLIGATORIO se
> leen «Siempre requiere vehículo» y no se reescriben si no se tocan). Reglas puras en
> `utils/formularioAdmin.util.ts`. Contrato: `transporte-backend/docs/CONTRATO-formularios-rediseno.md`.

> **QUIÉN ABRE CADA PANTALLA SE DECIDE POR PERMISO, no por rol (RBAC, 2026-09-16).** La
> columna «Perfiles» describe los roles que HOY tienen el permiso de cada pantalla, pero el
> gate es el permiso (`routes.tsx` → `permisos`, `navigation.ts` → `requiredPermissions`). Ver
> la regla 4 de §6. Cambiar quién entra es marcar una casilla en «Permisos por rol», no editar
> estas listas.

> **`user.rolCode` pasó a `user.rolCodes`, en plural, el 2026-08-19.** Una persona puede
> tener varios roles y ve la unión de lo que cada uno abre. Desde el RBAC (2026-09-16) la
> intersección se comprueba sobre **`user.permisos`**, no sobre los roles.

**Las nueve están construidas desde M-29.** Se declaran en `config/routes.tsx`, en el mapa
`CONSTRUIDAS`, tipado como `Record<Ruta, ReactNode>`: si agregas una ruta a `pantallas` sin su
pantalla, TypeScript lo dirá. Cada una va en su propio fragmento diferido.

---

> **Plantilla visual única (2026-10-24).** Las once pantallas de Cuadro de Colores (Registro, Mis
> operativos, Jornada, Matriz, Órdenes) y de Administración (Personal, Catálogos, Formularios, Ventanas,
> Roles, Cuentas) usan las mismas piezas, sin cambiar lo que hacen: `common/EncabezadoPagina` (antetítulo
> = módulo, chip «Perfil: <rol de la pantalla>» —`rolDePantalla` de `hooks/useRolesDeSesion.ts`: el primero de
los roles de la pantalla que la persona tenga, o su rol principal; nunca `rolName`, que guarda el nombre—, chips código · fecha · semana · estado, selectores a la
> derecha), `common/PanelTabla` (cabecera azul #20347d `rounded-3xl` desde el 2026-11-06, como Ejecución; solo título o pestañas `sobreBarra`
> sin números, botones a la derecha que toman solos las variantes de barra, barra blanca de filtros, nota
> al pie con `NotaPanel`), `common/EtiquetaEstado` (estado único) y `AccionesFila modo="icono"` en todas
> las tablas. **Sin contadores** en cabeceras ni barras: el total está en «Mostrando X–Y de Z». La fecha
> en un solo formato (`fechaEnPalabras`: «Sábado 24 de octubre de 2026») y el horario en una línea
> (`horarioLegible`: «08H00 a 16H30»). «Activar» se lee «Reactivar» y «Retirar» (Roles) «Desactivar».
> `BotonEnlace` también lee `BarraOscuraContexto`.
> **Y en Transporte DAF (2026-10-24):** Planificar el día (cada paso es un `PanelTabla` «PASO N · …» vía
> `TarjetaPaso`; la ventana «La asignación abre a las…» salió de la lista del paso 1 y es un aviso info bajo el
> encabezado, `AvisoVentanaJornada`), Turnos de conductores (mes y estado en el encabezado por el render prop
> `marco` de `MatrizCobertura`), Flota y garajes (pestañas en la cabecera, sin números) y Traslados
> (`PanelTabla`, «Guardar cambios» en la cabecera). En «Ventanas y parámetros», con una sola pestaña visible
> (administrador DAF) la cabecera lleva el título y no pestañas.
>
> **«Flota y garajes» según el prototipo (2026-11-24, plan `transporte-backend/docs/PLAN-flota-garajes-prototipo.md`; reemplaza lo anterior donde choca).**
>
> | Pieza | Qué fija |
> |---|---|
> | Tarjetas | Seis con «Ver →» (`TarjetaIndicador` suma `accion` y `pie`): Conductores activos («cubren X de Y vehículos» y barra de cobertura), Vehículos activos, En taller hoy, Documentos por vencer (matrícula, SOAT o licencia; D4: abre Vehículos o, si solo hay licencias, Conductores), Sin fechas de documentos («N vehículos · N licencias») y Sin conductor habitual. Marcada mientras su filtro está puesto |
> | Filtros | `?filtro=` `por-vencer`, `sin-fechas`, `sin-conductor`, `incompletos`, `licencia-por-vencer`, `sin-zonal`, `en-taller`. Chips naranjas con su número (`flota/ChipFiltroFlota.tsx`); los que solo pone una tarjeta salen con «✕». Se retiraron la ficha y «Ver datos incompletos». «Datos incompletos» = faltantes o licencia sin vencimiento (D2, `conductorIncompleto`) |
> | Pestañas | Con su número (activos o vigentes); 25 filas por omisión |
> | Conductores | «Licencia» («Tipo C» + «vence mm/aaaa» o «Falta fecha de vencimiento»), «Turno fijo» (el patrón o «—»), «Disponibilidad y turnos» y la nota «N conductores cubren X de Y vehículos…». El cajón suma «Licencia vence» |
> | Vehículos | Placa · Vehículo (`textoVehiculo`, «Falta año») · Asientos · Kilometraje («Revisar» con `textoRevisionKm`) · Matrícula · SOAT (mm/aaaa) · Conductor habitual · Hoy (Asignado / Disponible / En taller / De baja) · Acciones (🔧 «Enviar a taller»). Un solo banner para sin fechas y sin conductor. «Disponibilidad del». El cajón suma marca, modelo y año y avisa el salto; al guardar, `MensajeModal` «¿Confirma el kilometraje?» envía `confirmarSaltoKm` |
> | Garajes | Dirección, Capacidad («X de N hoy» de `ocupadosHoy`), Uso reciente (chips «placa · hoy / programado mañana / hace N d», máx. 3 + «+N»), «Asignar zonal» (cajón con la zonal enfocada) y «Parece un registro de prueba» (`pareceDePrueba`) |
>
> **«Turnos de conductores» según el prototipo (2026-11-24, plan `transporte-backend/docs/PLAN-turnos-conductores-prototipo.md`).** Todo detrás de `config.modoConductores` (Instrucción no cambia). Popover del turno en la celda (D, N, E, L, A, Sin turno) y Mayús + clic para un rango de la misma fila; ausencias rayadas; sábado y domingo sombreados; hoy con borde; «Turno base: …» bajo el nombre; rachas de más de `maxDiasSinLibre` días (banner rojo, «⚠ N días seguidos sin libre», raya bajo el tramo); fila «Cobertura · con turno / requeridos» y banner naranja; «＋» «Asignar turnos solo a <nombre>»; estado «Publicado · N cambios sin publicar» (contra `celda.publicado`) y «Publicar cambios (N)», que confirma si alguien supera el máximo; «Exportar ▾»; «Generar propuesta del mes…» dentro del cajón. El cajón suma «Escalonar descansos» (`desfaseEscalonado`), Del / Al y la vista previa por conductor con la cobertura del rango. Reglas puras en `utils/turnosConductores.util.ts`.
>
> **«Traslados entre zonales» según el prototipo (2026-11-24, plan `transporte-backend/docs/PLAN-traslados-zonales-prototipo.md`).** Matriz cuadrada agrupada por sector (Base, Norte, Centro, Sur, Valle; `ordenarPorGrupo`), encabezado y primera columna fijos, nombres sin «Zonal»; mapa de calor (tokens `--app-calor-1…4`), regla general punteada, diagonal fija, ↺ al pasar, punto violeta (`--app-asimetria`) y ▲ (`rutaAlternativa`); la celda se confirma al salir (5–240, si no se descarta); «Aplicar también al regreso (B→A)» activo; «Guardar cambios (N)»; «Restablecer todo…» con modal; «Pares sin tiempo propio: N»; «Completar con el tiempo de regreso»; la base Matriz con «confirmar zonal» y su propuesta precargada (`PROPUESTA_BASE`); nota de DMQ y puntos sin zonal. En Planificar el día, un traslado con DMQ usa el mayor tiempo (`paresEstimadosDmq`) y dice «⚠ tiempo estimado (DMQ)». Reglas puras en `utils/matrizTraslados.util.ts`.

> **Ajustes de presentación (2026-11-25, planes `transporte-backend/docs/PLAN-ajustes-turnos-traslados-flota.md` y `PLAN-tarjetas-kpi-pie.md`; sin cambios de lógica).**
>
> | Dónde | Qué fija |
> |---|---|
> | Turnos | La cobertura cuenta desde hoy: el banner ignora los días pasados (`diasConCoberturaInsuficiente(..., desde)`) y en la fila esos días van sin color (`data-pasado`, `text-app-disabled`). Sin requeridos, «—» con «Sin operativos registrados aún». Mes «noviembre de 2026» (sin `capitalize`). «Sin turno» en el color de Día/Noche. «Ver todos los totales» sin subrayado, primario y 600. Leyenda solo con los símbolos |
> | Traslados | Fila de sectores en el `thead` (`th scope="colgroup"` con `colSpan`, centrada y fija; la de zonales, fija debajo con `top-6`). «Confirmar zonal» y los enlaces sin subrayado; «N puntos de encuentro sin zonal» lleva a `/home/administracion/catalogos-cuadro?tab=puntos` |
> | Flota · Conductores | Columna «Sector · turno»: «Turno base: Día» (de la matriz del mes de Turnos, en lectura, `turnoBase`) o «—»; «⚠ Sin jornada» se conserva |
> | Tarjetas KPI | `TarjetaIndicador` según la opción A de `Prototipo_Tarjetas_KPI.html` (plan `PLAN-tarjetas-kpi-chevron.md`; reemplaza la opción B del mismo día): sin pie; círculo de 24 px con «›» a la derecha (`pr-10`, `data-chevron`); al pasar, borde primario, `shadow-lg` (D1) y sube 1 px, y el chevron se pinta de azul y se corre 3 px; activa, borde interior de 2 px y «✓». La acción («Ver vehículos», «Completar fechas»…) es el `title` y abre el `aria-label`, seguida del dato (D3). Una sola marcada: las de navegación con su pestaña en «Activos» y sin filtro de tarjeta (un segundo clic no hace nada, sin chip); las de filtro con su filtro en la pestaña actual (un segundo clic lo quita). Bajo la fila, el chip «Filtro: <tarjeta> ✕» (`data-chip-tarjeta`) |

> | Paginación de Flota | Plan `PLAN-flota-paginacion.md` (D1-D5): sigue en el navegador (la lista llega entera y los filtros son del navegador); 10 filas por omisión (antes 25: con 19 vehículos no se veía); «Filas por página» siempre visible con filas (`selectorSiempre` de `Paginacion`, solo Flota) y los botones solo con más de una página; cambiar de pestaña vuelve a la 1 (antes cada pestaña recordaba la suya). `cargar` lee `setParams` de una referencia: con él en sus dependencias, cada cambio de URL (pasar de página) volvía a pedir las listas y el resumen |
> | Acciones y «Eliminar» de Flota | Plan `PLAN-flota-acciones-eliminar.md` (D1-D6). Las tres tablas en `AccionesFila` modo texto con `tonos="flota"`: Editar · Turnos (antes «Disponibilidad y turnos») / Taller (nombre accesible «Enviar a taller») · Dar de baja o Reactivar · Eliminar. Variantes de `Boton` nuevas: `neutroAzul`, `bajaSuave` (`--color-aviso-*`) y `eliminarSuave` (`--color-error-*`), solo para Flota (D3). «Eliminar» apagado con «Tiene historial de asignaciones: use «Dar de baja»» (`MOTIVO_NO_ELIMINABLE`) si la fila trae `eliminable: false`; `flota/ModalEliminarFlota.tsx` sobre `MarcoModalAprobacion` pide escribir el nombre o la placa (`coincideConfirmacion`, D5) y deja el 409 en el modal; hecho, aviso y `cargar()`. `FlotaService.eliminar(tipo, id)` → `DELETE …/:id/permanente`. La dirección del garaje se muestra sin «, Quito» |
> | Horario por persona en el registro | Plan `PLAN-registro-horario-por-persona.md` (D1-D5). En «Seleccionados» del alta (`registro/PasoPersonal.tsx`), «Horario del operativo: …» sobre los chips (`data-horario-base`) y en cada chip el botón «🕘 08H00–16H30 ▾» (22 px, `rounded-badge`, «Cambiar el horario de esta persona») que abre `registro/PopoverHorarioPersona.tsx` (330 px: inicio y fin con la lista :00/:30 —D2, no `type="time"`—, atajos de `horariosFrecuentes` que llenan sin aplicar, «Usar horario del operativo», Cancelar, Aplicar; Enter aplica, Escape y el clic afuera cierran sin guardar). Un solo popover a la vez: el del horario y el del trámite comparten `abierto`. La excepción se DERIVA (D1, `esExcepcionDeHorario`): chip `aviso-*` (`data-excepcion-horario`) y la barra «Horario … · N distinto» (`distintivo` del resumen). Validación de experiencia (`motivoHorarioDePersona`): formato, fin distinto del inicio y «Tiene otro operativo de HHHMM a HHHMM» con `operativosDelDia`. Toasts «🕘 Horario de <Apellido> actualizado» y, al cambiar el paso 1, «N personas mantienen su horario distinto». `cambiarHorario` compara con el ÚLTIMO horario completo (`useRef`): con «16:3» a medio escribir ya no deja a nadie con el viejo. El envío no cambia (horario de cada persona, RN-66); los cajones siguen con `SelectorPersonal` (D4). **Sin desborde** (plan `PLAN-popover-horario-desborde.md`, D1-D3): 340 px con el padding incluido y `overflow-hidden`; pie en dos filas («Usar horario del operativo» solo con excepción, oculto si no; debajo, filete y [Cancelar] [Aplicar] a la derecha); título «HORARIO DE <APELLIDO NOMBRE>» (`nombreCortoDePersona`) truncado con el nombre completo en el `title`; posición con `usePanelFlotante` (portal fijo, desplazado para quedar en la ventana, `seguir`); Escape, Cancelar y Aplicar devuelven el foco al botón del chip |
> | Aviso de carga alta en el registro | Plan `PLAN-aviso-carga-alta.md` (D1-D5, D2 = A). En el alta en la página, la lista, el botón «Ver reparto de carga · N baja · N media · N alta» y el cajón vuelven a decir «Carga baja · media · alta» (`TEXTO_CLASE`; el cálculo contra la cuota del puesto no cambia). El aviso sale solo con «Carga alta» (`pideAvisoCargaAlta`, la vara de la lista; ya no `nivelCarga` ROJO) y nunca con «Completar». `registro/ModalCargaAlta.tsx` sobre `MarcoModalAprobacion` (⚖, «CARGA ALTA · <PUESTO>», «<nombre> tiene carga alta»): tarjeta naranja con barra de índice en la escala de la lista, «N operativos esta semana», «1,5× la cuota justa» y «Carga alta»; alternativas de `alternativasDeCarga` (mismo puesto, disponibles en el horario, no elegidas, menos índice, por índice; tres, la primera «Sugerido», y «Ver reparto de carga (N más)»); «Agregar en su lugar» (toast «✓ X agregado en lugar de Y»); «Agregar a X igual» (`advertencia`) con motivo opcional, que deja la nota «Agregado con carga alta: <nombre> · índice · cuota · Motivo: …» en las observaciones de la captura (`notaCargaAlta`; sale sola si se retira a la persona) y el toast «⚠ X agregado con carga alta». Mismo modal desde el cajón «Reparto de carga». Los cajones de edición y adicional (`SelectorPersonal`) conservan su modal (D4) |
> | Planificar el día, pasos 1 y 2 | Plan `PLAN-planificar-dia-pasos-1-2.md` (D1 = A: «Dejar y retirar» se lee «Solo traslado» en todo el sistema; D2–D6). Ventana: `planificar/ChipVentanaJornada.tsx` bajo la fecha («⏱ Abre 5:45 PM · quedan 29 min» / «✓ Asignación abierta desde 5:45 PM», `textoDeApertura`, `minutosParaAbrir`); se retiraron `AvisoVentanaJornada` y `faltaParaAbrir`; el motivo de lo apagado es «Disponible a las 5:45 PM». Paso 1: tres tarjetas (`capacidadDelDia`: operativos y formularios, conductores con turno «alcanza / faltan N», vehículos con conductor habitual), requisitos en tres niveles (✓ / ! bloquea / ⚠ «no bloquea»; lo que bloquea sigue siendo `preparacion.listos`), avisos de días seguidos sin libre (`conductoresConRachaLarga` = `rachasSinLibre` sobre la matriz de Turnos) y de licencias (`preparacion.licencias`; la vencida en rojo sin bloquear, D2; con licencias que revisar no se muestra «Datos de conductores completos»), vehículos en chips por conductor habitual con su tipo (sale / no sale; taller fijo, D3), «Confirmar N vehículos» y «Corregir». Paso 2: «🔒 Solo lectura hasta las …» en la cabecera (sin banner), «⚙ Reglas de asignación» (tooltip `textoReglasActivas`), «✨ Asignar sugeridos (N)» (el mismo optimizar + confirmar; N de la propuesta en vista previa), «Sin conductor» en lista compacta (`FilaSinConductor`: sugerencia con «Desde X llega en N min», «estimado (DMQ)» y motivo de `llegada`; «Asignar» = `propuestaDeUna`; «Elegir otro ▾» con `conductoresParaElegir` y «Más opciones…» al cajón), línea con la fila «Sin conductor» (barras rayadas, `carrilesSinConductor`), huecos libres en el `title` y leyenda Turno · Operativo asignado · Sin conductor; tabla con «Punto · zona» y «Asignar sugerido» / «Quitar» (abre el cajón, que confirma); pie «Continuar a fin del día» (deja continuar con pendientes, D5) |
> | Planificar el día · Vehículos de hoy | Plan `PLAN-planificar-vehiculos-de-hoy.md` (D1 = A, D2–D4; reemplaza los chips del paso 1 donde choca). «Vehículos de hoy» con su ayuda, contadores «● Salen · ● No salen · ● En taller» (`data-contador`), «Marcar los N sin conductor como «no sale»» (`sinConductorQueSalen`) y «Restablecer todos» (`borradorRestablecido`: todo sale salvo el taller de Flota). Dos recuadros: con conductor habitual (una fila por vehículo con `nombreCortoDePersona` de `conductorHabitual`) y sin él (rejilla `minmax(118px, 1fr)`). Cada vehículo es un botón `h-9` con ✓ / ✕ tachado / 🔧 y el `title` «PLACA · Tipo · estado · clic para cambiar»; el clic abre `planificar/MenuEstadoVehiculo.tsx` (`role="menu"`, `menuitemradio` con el actual marcado, `usePanelFlotante`: clic afuera y Escape cierran). «En taller» pide el motivo (`MOTIVOS_PARADA`) y exige `flota:mantenimiento` (sin él, apagado con el motivo). El borrador (`BorradorVehiculos`: `salen`, `taller`, `quitar`; `conEstado`, `estadoEnBorrador`) es solo de la pantalla. «Confirmar · N salen»: primero las paradas (D3) —`impactoMantenimiento` avisa si la placa ya tiene traslados; `registrarMantenimiento` de UN día con el motivo; `retirarMantenimiento` solo de la parada de un día de esa fecha (`paradaDeUnDia`, D2); la de varios días dice «En taller del 24/11 al 27/11: se cambia en Flota»— y después el mismo `PUT`; si una parada falla no se envía. Confirmados, se ven en solo lectura (`aria-disabled`, sin menú) y «Corregir» los habilita. La parada creada es la que cuenta «En taller hoy» de Flota |
> | Paso 2 en vista dividida | Plan `PLAN-planificar-paso2-vista-dividida.md` (D1–D8; reemplaza «Sin conductor» en lista compacta y la fila «Sin conductor» de la línea donde chocan; solo presentación: la asignación, las sugerencias y los endpoints no cambian). La página va centrada a 1500 px (`ds-planificar`) con el `Stepper` `compacto` en una línea. Paso 2: franja de resumen en una línea («N de M operativos cubiertos» con barra y el detalle de `lineaDeDetalle` en el `title`, Sin conductor, Conductores con turno, Vehículos disponibles y «Ver turnos del mes»); «✨ Asignar sugeridos (N)» con N = `pendientesConSugerencia` (asignaciones y `compartidos`), apagado con N = 0 y su motivo; vista dividida `ds-vista-dividida` (`clamp(320px, 28%, 400px)` | `minmax(0,1fr)`, una columna bajo 1250 px, columnas con scroll propio y alto `--ds-alto-vista-dividida`). Izquierda `planificar/ListaPorAsignar.tsx`: «Por asignar» con contador y orden Por horario · Por zona · Más personas primero (`gruposPorAsignar`); por horario, el grupo dice «N libres» o «0 conductores libres» (`libresEnFranja`); tarjetas `aria-pressed` (`por-asignar-<id>`) con id, formulario y chips; por omisión, el primer pendiente; tareas de taller y «Sin conductor al cierre» al final. Derecha: barra «Asignando: …» (`data-barra-asignando`) con la sugerencia, «Asignar sugerido» (`propuestaDeUna`), «Más opciones…» (cajón) y «Dejar sin conductor» (solo en la pantalla, D3); `LineaConductores` en tres columnas (`ds-fila-linea`): conductor con «Hoja de ruta» y el icono de operación, carril (turno `ds-linea-turno`, asignados en azul con texto blanco, seleccionado `ds-linea-seleccion`) y Acción («Libre» + «Asignar» u «Ocupado» con el motivo bajo el carril: `estadoConductorPara` y, si eso no lo ocupa, el candidato del servidor; «Asignar» = la sugerencia si es el sugerido o `tramos/asignar` con el vehículo del candidato). Eje cada 2 h, cada 6 h bajo 900 px (`horasPorMarca`). Al asignar queda elegido el siguiente (`siguientePendiente`). Pie fijo (`DataPanel pieFijo`, D4): «Quedan N sin conductor» y «Continuar con N sin cubrir →» / «Continuar a Fin del día →». Se retiraron `FilaSinConductor`, `conductoresParaElegir`, `carrilesSinConductor`, `anchoDeLinea` y `ds-linea-sin-conductor*`. Prueba visual: `pruebas-visuales/planificar-paso2.spec.ts` (1366 × 768 y 1920 × 1080, API simulada) |
> | Ajustes del paso 2 | Plan `PLAN-planificar-paso2-ajustes.md` (2026-11-30, solo presentación; reemplaza lo anterior donde choca). «Tabla» oculta «Por asignar» y ocupa todo el ancho (`ds-vista-completa`; `?vista=tabla` no cambia). Bajo la barra «Asignando», «✓ N conductores libres en ese horario» (`data-libres-elegido`) o `Alert` warning `compacto` (prop nueva, `ds-alerta-compacta`) «Ningún conductor libre de 8:00 AM a 4:00 PM» con «Ver turnos del mes» y «Dejar sin conductor»; los libres se cuentan con `motivoDe`, la misma regla de la columna Acción. «Asignar sugeridos (0)» en outline apagado con el `Tooltip` «No hay sugerencias: ningún conductor libre en esos horarios». Franja: número de 20 px (700) con la etiqueta de 12 px debajo y filete a la izquierda (`DatoResumen`); «Sin conductor» en `text-aviso-texto`. Tarjeta: sin la línea «N personas» (el chip «N pers.» toma `registro.personas` si hace falta) y cada zona de `tambienAtiende` como chip «+ Zonal» (`data-chip-zona`). «Más opciones…» → «Elegir otro conductor» (mismo cajón). Según `Prototipo_Planificar_Ajustes.html`: horario y personas de la barra como chips (`Chip` de `ListaPorAsignar`, `data-chips-asignando`), el aviso sin libres suma «Los N conductores del día no están disponibles a esa hora.» y en la tabla lo dejado sin conductor se lee «Sin cubrir» (ghost). **Vista Tabla según `Prototipo_Planificar_Ajustes_v2.html`** (plan `PLAN-planificar-paso2-tabla.md`): los títulos se perdían al desplazar porque la caja de la tabla (`overflow: auto`) iba dentro de la columna con scroll propio; ahora la columna crece con la página (`ds-vista-completa`, sin scroll interno) y la tabla se pagina de 25 en 25 con la paginación siempre visible (DS v3). Títulos Operativo · Horario · Punto · zona · Transporte · Conductor · Vehículo · Acción («Acción» visible) y debajo un filtro por columna; Conductor con select «Todos · Sin conductor · Con conductor». `ui/Table` pone `scope="col"` en los títulos. «Dejar sin conductor» una sola vez: en el aviso sin libres; en la barra con libres o mientras se calcula |
> | Paso 1 con modal y Turnos con «Corregir descansos» | Plan `PLAN-planificar-paso1-modal-y-turnos-descansos.md` (D1 = A, D2 = A, D3 = A; reemplaza la fila anterior donde choca). **Paso 1:** sin las tarjetas de capacidad (`capacidadDelDia` se retiró) ni el bloque de vehículos; cada requisito con su distintivo «bloquea» (rojo) o «no bloquea» (gris, `neutro-*`); el cuadro en preparación (OK con `VER_MATRIZ`) dice «Pendiente de aprobación de Dirección» y «Puede planificar ahora…»; días seguidos con «Corregir descansos» (`/home/administracion/turnos-conductores?fecha=…&corregir=descansos`, contado desde la fecha de la jornada, D5). La fila «Vehículos de hoy» reemplaza a la del servidor: resumen «N salen · N no salen · N en taller · N con conductor habitual» (`resumenVehiculos`), «Gestionar vehículos» y «Confirmar · N salen» sin abrir nada; confirmada, «Vehículos confirmados» con «Ver o corregir» (vuelve a pendiente y aparta «Continuar»). `planificar/ModalVehiculosDelDia.tsx` (820 px, `MarcoModalAprobacion` suma `ancho={820}`): pastillas, buscador por placa sin guion, filtros con número (`FILTROS_VEHICULOS`, `vehiculosVisibles`), selección con «seleccionar todos» solo del filtro y barra masiva (atajo «Marcar los N sin conductor»), tabla con encabezado fijo y selector ✓ Sale / ✕ No sale / 🔧 Taller (motivo de la parada nueva en la fila), «Restablecer todos» · Cerrar (deja el borrador) · «Confirmar · N salen». `MenuEstadoVehiculo` se retiró. Pie: «Falta: …» (`TEXTO_FALTA`) o «✓ Listo para asignar · quedan N avisos que no bloquean». **Turnos de conductores:** el aviso rojo lleva «Corregir descansos», que abre «Asignar turnos» con los afectados, «5 de día + 2 libres», escalonado y desde hoy; quien ya llegó al máximo antes de «Desde» arranca en su libre y, escalonando, el segundo afectado trabaja un día más (`desfaseDeArranque`, `diasSeguidosAntes`, D4); `?corregir=descansos` lo abre al cargar. Días pasados (solo en la pantalla, D1): celdas al 45 % (`data-pasado`), sin popover y con el aviso «Día pasado: no se puede modificar», omitidos en los rangos; «Desde» arranca en hoy con lo anterior apagado (`indiceDesdeHoy`); rachas solo desde hoy (`rachasSinLibre(…, desde)`). Pie del cajón «Cambia N días (del X al Y) · N pasan a libre · N conductores» o «Sin cambios: el patrón ya coincide con lo cargado»; relleno al final del cuerpo; «Propuesta del mes» pasó a tarjeta (D3). **Flota (D2):** «Turnos» abre `?conductor=<id>` (solo ese conductor, fila resaltada, ficha «Solo X ✕»); las ausencias se abren con el nombre en Turnos (mismo `AusenciasConductor`, con `flota:ausencias`) |
> | Paginación del personal en el registro | Plan `PLAN-registro-paginacion-personal.md` (D1 = A, D2 = A). En el paso 3 del alta (`registro/PasoPersonal.tsx`) la lista va de 3 filas por página: 6 personas en 2 columnas y 3 bajo 900 px (`hooks/useAnchoMinimo.ts`, `matchMedia`; sin él, 2 columnas). Sin scroll interno (`min-h-[196px]`, `content-start`) y con el `Paginacion` común («Mostrando X–Y de N», ‹ Anterior, números, Siguiente ›). En el navegador: la lista ya llega completa. `paginaDePersonal` (`utils/listaPersonal.util.ts`, pura) corta por personas la lista ya ordenada de `agruparPorPuesto`; un puesto partido repite su encabezado con «(cont.)» (`data-continuacion`) y conserva los datos del puesto entero. Buscar, «Ver solo» y el horario vuelven a la página 1 (la página guarda la clave de esos filtros); cambiar de formulario remonta el paso; fuera de rango, la última válida. Agregar o quitar no cambian la página; «Completar», los chips y los contadores siguen sobre la lista entera |
> | Registro en dos columnas | Plan `PLAN-registro-dos-columnas.md` (D1 = A; reemplaza la «fila 1 / fila 2» del alta donde choca). `registro/RegistroHorizontal.tsx`: grilla `minmax(0,1fr) 440px` desde 1300 px (`data-grilla-registro`); a la izquierda «1 Horario» (`s-h`: franja nocturna e Id —OC/IC en el 7— en el encabezado, Inicio a Fin hasta 560 px y, en el 8, «Tipo de personal» con las dos tarjetas en fila) y «3 Personal» (`s-p`); a la derecha «2 Datos del operativo» (`s-d`: Zonal | Punto / Instituciones | Tipo de control en 2 × 2, `[&>*]:min-w-0`), «4 Transporte» (`s-t`) y «5 Observaciones». Bajo 1300 px, una columna en ese orden (cada columna es un `flex-col`). Los `id` salen de `ID_PASO_REGISTRO` (`utils/registroConfigurable.util.ts`): destino de los chips de la barra y, en la página, del foco al primer error de personal (`FocoAlPrimerError idPersonal`; el cajón sigue con `bloque-personal`). En el 8, la nota «se eligen por zona» y `registro/TarjetasZonas.tsx` (una tarjeta por zona con Id, «Quitar la zona N», 2 × 2 y Cantidad) reemplaza a `TablaZonas`, con las mismas reglas de `registroPorZonas.util.ts`. Cantidad con `common/ContadorNumero.tsx` («− [n] +», 38 px, «Restar»/«Sumar», ↑/↓, escribir y acotar al salir, sin flechas nativas; máximo `MAX_CANTIDAD_POR_ZONA` = 50, D1). Persona bloqueada en el 8: «Elija el tipo de personal (arriba, en Horario)…». Campos, envío y pasos sin cambios |
> | Franja de la jornada en el registro | Plan `PLAN-registro-franja-jornada.md` (2026-12-01, D1 = A, D2 = A; solo presentación). La fecha va en `?fecha=AAAA-MM-DD` (`esFechaDeCalendario`; sin ella o mal escrita, mañana) y el puntero de la sesión ya no la decide (solo el formulario). Se retiró «Fecha de la jornada» del `HeaderPage`. `registro/FranjaJornada.tsx` va en la prop nueva `franja` de `DataPanel`, a todo lo ancho bajo la barra azul: «REGISTRANDO PARA LA JORNADA DEL», la fecha en palabras (1.6rem, 800), distintivo y línea de `estadoDeJornada` (`utils/jornada.util.ts`): mañana verde «Mañana» · posterior naranja «En N días» · hoy o antes rojo «Hoy / Ayer / Hace N días» con el motivo del bloqueo de siempre (`motivoDeBloqueo`: ventana cerrada o estado del cuadro); «‹ Día anterior», «Día siguiente ›», calendario y «Volver a mañana» (solo fuera de mañana); clases `ds-franja-jornada*`. Chip de cierre: «Cerrado» si la fecha está bloqueada; si no, «⏱ Cierra hoy 1:46 PM · quedan X» (la ventana es diaria: no se fija ninguna hora). La fecha se repite en el Id (`partesDelIdentificador`, `ds-id-fecha`), en Personal («…disponible el miércoles 2 de diciembre»), en la barra (chip navy `ds-chip-jornada` «Jornada 02/12/2026») y en el botón («Registrar para el 2 de diciembre →»). Cambiar de fecha con datos escritos pregunta (`mensaje.confirmar`, «¿Cambiar de fecha?»); lo escrito queda guardado con su fecha y vuelve al regresar (D2). Capturas `28-registro-anticipado` y `29-registro-hoy` |
> | Ventana de carga por jornada | Plan `transporte-backend/docs/PLAN-ventana-por-jornada.md` (2026-12-01; reemplaza el bloqueo y el chip de la fila anterior donde chocan). El registro de la jornada D cierra el día D − 1 a la hora del departamento, y solo ella. `hooks/useVentanaJornada.ts` pide `GET /ventanas/jornada?fecha=` (`CatalogoCuadroService.obtenerJornada`) al cambiar la fecha y cada minuto, y un temporizador en el instante del cierre pasa a cerrado con el toast «El registro para el 2 de diciembre acaba de cerrar»; la regla no se repite en el navegador. Registro: sin `?fecha=`, mañana o, si ya cerró, la próxima fecha abierta con el aviso en la franja («El registro para mañana ya cerró. Está registrando para el …»); `bloqueado` depende solo de la fecha elegida; se retiraron el aviso global de la ventana, «todavía no está abierta» y el chip «Cerrado» de la cabecera de página; los chips de la cabecera solo si el cuadro cargado es el de esa fecha. Chip en el header del formulario (`textoChipDeJornada`): «Cerrado», «⏱ Cierra hoy 1:46 PM · quedan X» o «⏱ Cierra el martes 1 a la 1:46 PM». Franja: abierta mañana verde, posterior naranja, cerrada roja con «Mañana / Hoy / Ayer / Hace N días» y «El registro para esta jornada cerró el … a la …»; botón «Volver a mañana» o «Ir a la próxima fecha abierta». Mis operativos y Jornada del Día usan el mismo hook con la fecha que muestran; las filas siguen con `admiteEdicion` del servidor y la jornada DEVUELTA se edita aunque haya cerrado. El 409 `JORNADA_CERRADA` se muestra tal cual. `useVentanaCarga` queda para la DAF. Doble de pruebas: `pruebas/jornadaDePrueba.ts` |
> | Selector de hora `TimePicker` | 2026-12-02. `ui/TimePicker.tsx` reemplaza a `TimeField` (retirado) en todos los campos de hora: Registro (`CampoHorario`), horario por persona (`PopoverHorarioPersona`), `SelectorPersonal`, Ventanas, Parámetros, Turnos (`DrawerJornadaLaboral`, antes dos `Select`) y Mantenimiento. Sin `<datalist>`: en Chrome abría la lista nativa de 48 horas en 24 h. El campo muestra 12 h (`formatHora12`) con reloj; hacia afuera sigue «HH:mm». Popover de 220 px (`ds-popover-hora`, portal con `usePanelFlotante` y `data-panel-hijo`, que el panel de afuera no cuenta como clic afuera) con SOLO las columnas Hora · Min (`pasoMinutos`: 15; 30 en los horarios de operativos y de jornada, RN-07) · AM/PM: sin accesos rápidos ni pie; elegir AM/PM, el clic afuera, Esc o Enter lo cierran (hora y minutos no). Con hora, una «✕» en el campo (izquierda del reloj) la borra sin abrir el popover. Escritura libre con `interpretarHora` («830p» → 20:30); lo no válido marca el borde, dice «Hora no válida (ej. 8:30 AM)» y sube tal cual para que la validación de la pantalla impida guardar. `horaInicio` en el Fin: duración (`minutosDelHorario`) y «+1 día». Teclado: flecha abajo o Enter (vacío) abren; flechas en las columnas (sin cerrar); Esc y Enter cierran con el foco en el campo. Captura `38-registro-selector-hora` |
> | «Vehículos de hoy» por conductor y taller único | Plan `transporte-backend/docs/PLAN-vehiculos-hoy-rotacion.md` (2026-12-03, prototipo `Prototipo_Vehiculos_Hoy_Final.html`; reemplaza el modal por vehículo y el select de conductor donde chocan). `ModalVehiculosDelDia` (ancho `extenso`, prop nueva de `Modal`): «¿Qué vehículo lleva cada conductor?» con «Conductores con turno hoy (N)» (turno, sector, habitual con «En taller», `SelectorVehiculo` y su nota) y «Estado de la flota» (Sale · conductor / No sale · queda en garaje / En taller hasta … con «Registrado en Flota», y Disponible / Taller). `SelectorVehiculo`: popover de 380 px (`Popover selector`) con buscador y lista; en taller o asignado a otro, apagado con el motivo; Escape cierra solo el popover. El borrador es conductor → vehículo (`AsignacionDelDia`, `asignacionInicial`, `proponerRotacion`: habitual disponible o el menos usado de la semana). «Taller» abre el MISMO cajón «Programar mantenimiento» de Flota (`DrawerMantenimiento`, 2026-12-03, decisión A) encima del modal (`Drawer sobreModal`), con kicker «Planificar el día · Vehículos de hoy» y la jornada en Desde y Hasta; al programar reasigna al conductor («PMA-3370 a taller: X pasa a PMA-7895», `onProgramado`) y relee. Sobre una placa en taller, el cajón resalta la parada que cubre la jornada. «Disponible» confirma y pasa la parada a LISTO (`PlanificacionService.cambiarEstadoMantenimiento`, como «Marcar listo»). Sin conductor no es error; «Confirmar» solo se apaga si un conductor queda sin vehículo o si la jornada aún no tiene cuadro abierto (`motivoSinCuadro`, lee el requisito «CUADRO» «No hay cuadro para esta fecha»; el servidor daría 404). Fila del paso 1: «N salen · N en taller». Flota: el KPI con la fecha de «Disponibilidad del» («En taller el 04/12»). Captura `40-vehiculos-hoy-rotacion` |
> | Pila de capas y popover de taller | 2026-12-03. Los z-index viven SOLO en `ds-capas.css` como tokens: `--z-cajon` 40 < `--z-menu` 9999 < `--z-aviso` 10001 < `--z-modal` 10003 < `--z-popover` 10005 < `--z-tooltip` 10006 (prueba `styles/capas.spec.ts`). `usePanelFlotante` (Popover, TimePicker, MultiSelect) y `Combobox` usan `var(--z-popover)`: siempre sobre el modal o cajón del que se abren (el «Taller» de «Vehículos de hoy» se abría detrás). Además se acomodan dentro de la caja del `.ds-modal` / `.ds-cajon` del disparador. `Popover` atiende Escape y no lo deja subir al modal. Un cajón abierto desde un modal (`Drawer sobreModal` → `data-sobre-modal`) va en `--z-modal` y, montado después, se pinta encima; sus confirmaciones, aún encima. Mientras el cajón de taller está abierto, el toggle queda pendiente (`SegmentedControl pendiente` → `data-pendiente`); «Disponible», «Cancelar» o Escape lo cierran sin cambios. «Paradas programadas» (`ordenarParadas`): abiertas por fecha, «Sin cerrar» en las pasadas (solo «Marcar listo» / «Eliminar»), «Cubre la jornada» resaltada, las LISTO en «Historial» plegado. Captura `41-taller-programar-mantenimiento` |
> | Horario de operativos en 24 h | 2026-12-03. Solo los formularios de crear y editar operativo (`FormOperativo`: registro de todos los formularios y edición desde Registro, Mis operativos y Jornada del Día; y `PanelPersonalJornada`) van en 24 h: los envuelve `<FormatoHora formato="24h">` (`context/FormatoHoraContext.tsx`). `TimePicker` tiene `formato` ("12h" por omisión; sin prop toma el del contexto): en 24 h, popover de 170 px con Hora 00–23 · Min (30 por omisión), cierra al elegir los minutos, campo «HH:mm» («ej. 08:00»), escritura sin AM/PM (`interpretarHora24`: «8», «830», «1830», «18:30», «18.30»; si no, «Hora no válida (ej. 18:30)»), opciones con `tabIndex={-1}` (Tab pasa de Inicio a Fin). Los textos de horario de esos formularios usan `useTextoHora()` (atajos, barra «Horario …», «Horario del operativo», carga alta, ocupación y cruces, «¿Aplicar …?», «Turno …»); las utilidades `estadoDePersona`, `motivoHorarioDePersona`, `etiquetaOcupacion`, `cierreOcupacion`, `avisoCruceSeleccionado` y `lineaOperativoDelDia` reciben el formateador con 12 h por omisión. Los horarios rápidos salen de `HORARIOS_FRECUENTES`. El resto del sistema sigue en 12 h (`formatHora12`); al servidor va «HH:mm» |
> | Punto de encuentro y hora con buscador | 2026-12-04 (decisión B). **Punto de encuentro**: `SelectorZonalPunto` usa `ui/SelectUnicoBuscable` (el buscador de `MultiSelect` con selección única) en el registro y en el cajón de edición: búsqueda por el nombre sin tildes («chaqui» → «PMO CHAQUIÑAN»), lo que coincide resaltado, solo el nombre en cada fila y en el chip (2026-12-04, «por zonal»: con varias zonales, un encabezado por zonal `ds-lista-grupo`; la búsqueda es sobre el nombre), chip con ✕ (al quitarlo vuelve el foco), ↓ ↑ Enter Esc. La lista es la de las zonales elegidas (sin zonal, apagado con «Elija primero una zonal»). Sin coincidencias: «Sin resultados para «texto»» y, donde se permite agregar, «+ Agregar punto de encuentro «TEXTO»», que abre el formulario en línea con el nombre precargado (el punto queda pendiente y se crea al registrar). Se guarda el id. **Hora en 24 h**: con texto, el popover del `TimePicker` pasa a la lista filtrada (`horasQueCoinciden`, `horario.util.ts`): «N coincidencias», franja (madrugada/mañana/tarde/noche), dígitos resaltados, la hora válida fuera de la lista primera («2015» → 20:15); ↓ ↑ mueven, Enter elige (y deja pasar la tecla), Tab y salir confirman la activa; sin opciones, «Hora no válida · usa 00:00 a 23:59». Helper común `utils/busqueda.util.ts` + `ui/TextoResaltado` |
> | Horario de operativos con «H» | 2026-12-04 (decisión A). El horario de los operativos se lee «08H00 a 16H30», sin AM/PM y sin «+1 día» (un turno nocturno, «20H00 a 04H00»): helper único `utils/horarioOperativo.util.ts` (`formatHoraOperativo`, `formatHorarioOperativo` → «—» sin una hora, `horarioOperativoDeTexto` para el texto del servidor). Lo usan Registro (horarios rápidos, barra, tabla), Mis operativos (tabla, `GrupoPorZonas`, detalle, drawer), Jornada y Matriz (tablas y horario por persona); `useTextoHora` en 24 h lo aplica a todos los textos de los formularios. `CeldaHorario`: una línea (`ds-sin-salto`); el 12 h con raya (Órdenes) sigue en dos. `TimePicker` 24 h: «08H00», placeholder «ej. 08H00», error «Hora no válida (ej. 18H30)», acepta «0800», «08:00», «08.00», «08h00», «08H00»; las sugerencias del buscador también con «H». «+1 día» se retiró del `TimePicker` (en todo el sistema); la duración sigue contando el cruce (20:00 a 04:00 = 8 h). Las exportaciones del servidor ya decían «08H00 a 16H30». Órdenes de servicio y Planificar siguen en 12 h |
> | Limpiaparabrisas 2, PMO 3 y sugerido de Limpiaparabrisas | 2026-12-04. Solo dato (migración del backend `20261204120000_limpiaparabrisas_2_pmo_3`): Limpiaparabrisas pasa al 2 y PMO al 3 (número y orden; color, código y prefijos OCL/OCPMO van con el formulario) y Limpiaparabrisas sugiere «Vehículo de otra institución». El frontend no tiene números ni sugeridos fijos: selector, Recientes, Registro, Mis operativos, Jornada, Matriz y Administración leen `numero`/`orden`/`tipoTransportePorDefecto` del catálogo. El sugerido se edita en Administración > Formularios («Transporte por defecto al registrar»); el número es campo fijo |
> | Registrar sin personal | 2026-12-04. Donde el operativo tiene un solo código (`admiteSinPersonal`: ni `variosPorPersona` ni `cantidadPorZona`; hoy 1, 2, 3, 4, 7, 9, 10, 11 y 12; el 4 y el 9, patrullas de un código, desde el 2026-12-08) el personal es opcional en el alta del Registro y en la edición: «Personal y horario» sin asterisco, el paso 3 no queda pendiente, la barra dice «Personal 0 · opcional» y sale el aviso `AVISO_SIN_PERSONAL` (no bloquea). Sin nadie, la página envía el horario del paso 1 como `horaInicio`/`horaFin` del operativo (el servidor ya lo admitía). Con personas, todo como antes (horario de cada una obligatorio, RN-66). Las patrullas de un código por persona (5 y 6), Inspecciones (8) y el adicional siguen pidiendo personal; esa regla la aplica el frontend (el servidor solo la exige en el registro por zonas). Jornada y Matriz ya pintaban «Sin asignar» |
> | Personal mínimo para aprobar (Unidad de Operativos) | 2026-12-08. Con `aprobacion.sinPersonal` (operativos de los formularios 1 a 4 sin ninguna persona, de cualquier área): aviso «Operativos sin personal» sobre la tabla (`data-aviso-sin-personal-aprobacion`; al Aprobador «No se puede aprobar: devuelva…», a quien llena «Asígnelo antes de enviar…»), «Aprobar» apagado con `MOTIVO_SIN_PERSONAL` (el servidor daría 409 `OPERATIVO_SIN_PERSONAL`), «Devolver» con la observación escrita. **Desde el 2026-12-10 tampoco se envía:** «Enviar/Reenviar a aprobación» sigue activo y, al pulsarlo, en lugar del modal sale el mensaje informativo «Falta personal en los operativos» con la lista de identificadores (`mensaje.info` con `mensajeSinPersonalAlEnviar`, `jornada/mensajeSinPersonal.tsx`; el servidor daría el mismo 409). Si el modal llega a abrirse, `Alert` error en `data-envio-sin-personal` con el botón principal apagado (`MOTIVO_SIN_PERSONAL_ENVIO`). A quien llena, la línea del panel dice «Asígnelo antes de enviar: sin personal no se puede enviar la jornada.» |
> | Trámite por identificador (formulario 8) | Plan `transporte-backend/docs/PLAN-f8-tramite-por-identificador.md` (2026-12-10, D1–D5 = A). Con `catalogos.tramitePorIdentificador` (y `cantidadPorZona`), bajo la Cantidad de cada zona va UNA línea de resumen (`cuadro/ResumenTramiteZona.tsx`, en `registro/TarjetasZonas` y en `BloqueZonas` del cajón; ventana del mismo día, plan `transporte-backend/docs/PLAN-f8-tramite-ventana.md`, D1–D3 = A): «Trámite por operativo · N de M completos» (verde o rojo, `resumenDeFilas`), barra de avance, «Completar» / «Editar» y un chip por id corto en verde o rojo con su estado en texto. El botón abre `cuadro/ModalTramiteZona.tsx` («FORMULARIO 8 · ZONA N», «Memorando u oficio y motivo por operativo»): tabla con scroll propio (`ds-tabla-ventana`, 52vh) con Id completo, Trámite («Sin trámite»), Memorando u oficio y Motivo (inputs de una línea, vacíos con `border-error-borde`; con trámite, «Con trámite: no requiere datos manuales»), «Copiar la primera fila a las vacías» (`copiarPrimeraAVacias`), pegado de varias filas de Excel en Memorando (`pegarDesdeExcel`: memorando ⇥ motivo hacia abajo, salta las filas con trámite), pie «N de M completos · puede cerrar y completar después» y «Listo». Edita las filas en el acto: no hay descarte. En cada fila: el id completo («IG-002-11-DIC-2026», `idsDeFilas`: lo guardado o la vista previa), el selector «Sin trámite de Inspección» + los trámites de la persona (`rotuloTramite`) y el chip «Con trámite» / «Sin trámite»; sin trámite, «Memorando u oficio» (60, «Ej. GADDMQ-AMC-DMIP-2026-0123-M») y «Motivo» (250), obligatorios. Elegir un trámite limpia los dos. Un trámite ya elegido en otro id sale apagado «· Ya está en IG-001» (D3). Sin Inspección, el selector se apaga y un `Alert` warning dice el motivo del servidor. Subir la cantidad agrega filas; bajarla quita las últimas y, si alguna tenía datos, pregunta «¿Quitar operativos con datos?». La barra dice «Datos · falta memorando/motivo en IG-001, IG-002, IG-003 y 2 más» (`faltantesDeTramite`, tres ids y el resto contado) y, tras intentar, la línea de la zona va en rojo (`data-incompleta`). El kicker toma `formularioNumero` (prop de `FormOperativo`). El trámite de la persona (popover de `PasoPersonal`) no se ofrece en estos formularios. Envío: `comoZonasDelRegistro(zonas, true)` manda `tramites` por zona (`tramitesParaEnviar`). Jornada y Matriz: «Sin trámite - <memorando> - <motivo>» bajo el identificador (`cuadro/LineaSinTramite.tsx`). Administración: «Trámite por identificador» en «Comportamiento al registrar», solo si el formulario registra por zonas (D1). Piezas: `hooks/useTramitePorIdentificador.ts` (una consulta de trámites, ids, usados, cambio de cantidad) y `utils/tramitePorIdentificador.util.ts`. Pruebas: `utils/tramitePorIdentificador.util.spec.ts`, `cuadro/resumenTramiteZona.spec.tsx` y `cuadro/registroPorZonas.spec.tsx` |
> | Jornada del Día · panel «Estado de la jornada» | Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md` (2026-12-08, D1–D4; reemplaza las franjas de ancho completo, `BarraAprobacion` —retirada—, el popover de «N alertas» y el aviso `data-aviso-sin-personal-aprobacion` donde chocan; la tabla no cambia). Bajo la franja de fecha, `jornada/PanelEstadoJornada.tsx` (`data-panel-estado`, `data-plegado`): a la izquierda `jornada/EstadoEnvio.tsx` (región «Aprobación de la jornada», distintivo, quién y cuándo, la observación del Aprobador como cita `data-cita-aprobador` con «↳ Relacionada con: …», y las mismas acciones; sin Aprobador, `data-estado-sin-aprobador`); a la derecha los pendientes en tres grupos con su nombre: «Bloquean el envío» (al Aprobador, «Bloquean la aprobación»), «Dependen de otros» e «Informativo» (plegado). Una línea por alerta (`data-alerta`, `data-gravedad`) con su número, el detalle, «observado por el aprobador» si la cita la repite, y «Ver» o «Asignar aprobador». La lista única sale de `listaDeAlertas` (`utils/alertasJornada.util.ts`, por `hooks/useAlertasJornada.ts`): ALV-01 y `sinPersonal` son una línea (bloquea solo con `sinPersonal`, D1), ALV-02/03/04 otra, el aporte faltante saca los operativos de su texto; personal pendiente, formularios vacíos, aportes vacíos y sin aprobador son informativos. «Ver» pone el filtro por los operativos de la alerta (chip «Alerta: <mensaje> (N) ✕»), limpia formulario, buscador y segmentado (D2) y lleva a la tabla. El chip de la franja (`AlertasJornada`) ya no abre nada: cuenta las LÍNEAS que bloquean o dependen de otros (D3, `pendientesDelChip`), despliega el panel y lleva a él. Plegado: con bloqueos arranca abierto (D4); sin ellos, «Sin bloqueos · N avisos» con los botones del estado en la misma línea; la cabecera guarda la elección en `localStorage` (`sigoc.jornada.panelEstado.<userid>`). Pruebas: `utils/alertasJornada.spec.ts`, `jornada/panelEstadoJornada.spec.tsx`; las de la página despliegan el panel con `pruebas/panelEstado.ts`. **«Ver» (2026-12-09):** pone el filtro, PLIEGA el panel (`plegar()`, no se guarda) y desplaza solo el `<main>` con `desplazarHasta` (`utils/desplazamiento.util.ts`; nunca `scrollIntoView`, que movía el marco del armazón y sacaba la barra superior de la vista); margen `scroll-mt-3`, porque la barra no tapa el `<main>`. El marco y el cuerpo de `AppShell` recortan con `overflow: clip`. Quitar el filtro no reabre el panel. `select-none` en rótulos de grupo, cabecera y botones del panel |
> | La DAF espera la jornada aprobada | Plan `transporte-backend/docs/PLAN-daf-tras-aprobacion.md` (2026-12-09; reemplaza en «Devolver con observaciones» las alertas de la DAF desmarcadas). `utils/jornadaAprobada.util.ts` (`isJornadaAprobada`) lee `cabecera.jornadaAprobada` del servidor (sin dato, aprobada). Sin la jornada aprobada por todas las áreas: `listaDeAlertas` no arma «La DAF no ha asignado conductor» ni «Transporte liberado» (`EntradaAlertas.jornadaAprobada`), así que no van al panel ni al chip; `transporteDeFila(fila, jornadaAprobada)` devuelve `vehiculoDaf` («Vehículo DAF» / «Se asigna cuando se apruebe la jornada», ghost); el filtro «Sin conductor» no incluye nada. Aprobada: «Sin conductor» / «La DAF asigna el conductor» y, con conductor, «Conductor asignado - <placa>». `TablaJornada` recibe `jornadaAprobada`. El modal «Devolver» nunca lista alertas de la DAF (se retiró la clase `daf`) y el aporte faltante lleva el subtítulo `subtituloDeAporte` («DMIT · Instrucción - PATRULLA ECU DIURNA (OCECU-001)», de `aporteFaltante.detalle`). Matriz: con `fila.esperaDaf` y sin conductor, celda neutra sin amarillo; el chip «con alerta logística» ya llega sin contarlas. Pruebas: `utils/alertasJornada.spec.ts`, `utils/devolucion.util.spec.ts`, `jornada/jornadaFranja.spec.tsx`, `jornada/jornada.spec.tsx`, `jornada/modalFlujoAprobacion.spec.tsx` y `matriz/matriz.spec.tsx` |
> | Devolver con observaciones | 2026-12-09, prototipo `Prototipo_Devolver_Observaciones.html`; reemplaza el texto precargado de «Devolver» (`textoInicial`, retirado). `ModalFlujoAprobacion` recibe `observaciones` (`observacionesParaDevolver` sobre la MISMA lista del panel, `utils/devolucion.util.ts`): «Observaciones detectadas» con casilla por alerta y «N de M seleccionadas» —lo que bloquea y lo de otro departamento (aporte faltante, no ingresados) marcado; daf-sin-conductor y transporte-liberado desmarcados con «Lo resuelve la DAF»; lo informativo no se lista—, cada una con su distintivo, detalle e identificadores cortos; «Observación adicional (opcional)»; y «Motivo de la devolución · vista previa», la lista numerada que se guarda (`motivoNumerado`: marcadas y la adicional al final). «Devolver» se apaga sin nada marcado ni escrito («Marque al menos una observación…») o si el motivo pasa de 2000 caracteres (`MAXIMO_MOTIVO`; no recorta identificadores). Se envían el motivo y `alertas` (tipo + identificadores, `alertasIncluidas`) por `AprobacionService.ejecutar`. Vista del departamento: la cita «Devuelta» se lee como `<ol>` (`itemsDelMotivo`, `data-cita-lista`) y cada alerta de `general.alertas` lleva «observado por el aprobador» (`tiposObservados` en `listaDeAlertas`; sin ellas, la comparación de texto de antes) sin «↳ Relacionada con». El kicker de toda capa (`ds-capa-kicker`) lleva `select-none`. Pruebas: `utils/devolucion.util.spec.ts`, `modalFlujoAprobacion.spec.tsx`, `aprobacionJornada.spec.tsx`, `aprobacionPorPersona.spec.tsx` y `utils/alertasJornada.spec.ts` |
> | Reporte de distribución en el Paso 4 | Plan `transporte-backend/docs/PLAN-reporte-distribucion.md` (2026-12-02; solo lectura de lo planificado: no cambia la planificación ni las hojas de ruta). El Paso 4 suma el segmentado «Hojas de ruta | Reporte de distribución». `planificar/ReporteDistribucion.tsx` pinta el modelo de `GET /transporte/distribucion/:fecha` (`services/distribucion.service.ts`, `interfaces/Distribucion.ts`) con los tonos del DS: título, TURNO DÍA · INFORMACIÓN A CONSIDERAR · TURNO NOCHE, coordinación (`data-coordinacion` guarda o custodio), Supervisor y horarios, Vehículos sin asignar con TOTAL (taller en `bg-warning`), Citas y notas con «Quitar» y «SIN CUBRIR». Descargas: «Descargar Excel del día», «Excel del mes» (una hoja por día) y «PDF» (errores del `Blob` con `conCuerpoLeido`). «Agregar nota o cita de taller» (modal: tipo, conductor y placa de la cita, detalle) guarda por jornada. Se vuelve a pedir con cada resumen nuevo (pasos 1 a 3) y tras una nota. Parámetros `DAF_REPORTE_*` en «Transporte DAF · Flota y fin del día» |
> | Conductor del día en «Vehículos de hoy» | Plan `transporte-backend/docs/PLAN-vehiculos-hoy-conductor.md` (2026-12-02; reemplaza los filtros y la selección masiva del modal y lo anterior donde choca). El vehículo habitual es opcional y solo sugiere: ficha con «Sin vehículo fijo» y la ayuda «Opcional: solo se sugiere al planificar…» (vacío viaja `null`, no cuenta como campo por completar); tabla «Sin vehículo fijo» en gris; `VEHICULO_HABITUAL` salió de `FaltanteConductor`; KPI «Sin conductor habitual» informativo («Ver sin habitual») y sin el chip «Sin conductor»; el banner solo dice los sin fechas. `ModalVehiculosDelDia`: «¿Qué vehículos salen y quién los conduce?», columnas Placa y tipo · Conductor habitual · Conductor de hoy · Sale hoy; el select ofrece `conductoresConTurno` (D, N, E o A y sin ausencia) y llega con `conductoresIniciales` (lo confirmado o el habitual con turno: `select-success` y «Sugerido: conductor habitual»); el conductor ya elegido sale apagado «· en PMA-XXXX»; «No sale» o «Taller» lo sueltan; sin conductor, `select-warning`, «Elija conductor o márquelo «No sale»» y «Confirmar» apagado (también en la fila). «Asignar automáticamente» (`asignarAutomaticamente`, aviso con los que quedan sin conductor) y «Marcar los sin conductor como «No sale»»; contadores Salen con conductor · Falta conductor · No salen / taller · «N conductores libres de M»; buscador por placa o conductor. `BorradorVehiculos` suma `conductores`; el PUT envía `paresDelBorrador`. La fila dice «N salen · N con conductor · …» |
> | Acciones con texto y panel de turnos en Flota | Plan `transporte-backend/docs/PLAN-flota-acciones-texto-panel-turnos.md` (2026-12-02, D1–D4 = A; solo frontend, sin cambios de lógica ni endpoints; reemplaza lo anterior donde choca). **Acciones:** `RowActions` suma `conTexto`: todas con icono y rótulo en una fila a la derecha y, bajo 1366 px (`useAnchoMinimo`), cuadradas con tooltip. Las tres tablas de Flota lo usan (Editar · Turnos / Enviar a taller · Dar de baja o Reactivar · Eliminar). «Eliminar» apagado dice el motivo del servidor con `motivoParaEliminar` (`flota.util.ts`): «No se puede eliminar: tiene 1 traslado. Use «Dar de baja».». **Conductores:** sin las columnas Teléfono y Turno fijo; el teléfono va bajo la cédula («Tel. …» o «Sin teléfono» en aviso) y el turno fijo bajo el sector («Turno base: Día · sin turno fijo» o las `FichasPatron`). `NOMBRE_SECTOR` pasó a `flota.util.ts`. **Panel de turnos:** «Turnos» ya no navega: abre `flota/PanelTurnosConductor.tsx` (`Drawer` `md` en lectura, kicker «Turnos del conductor», nombre con `nombrePropio` de `texto.util.ts`, «Sector · Turno base · vehículo habitual») y pone `?turnos=<id>` (cerrar lo quita; al cargar lo abre). Lee `TurnosConductoresService.obtenerMatriz(mes)` y muestra SOLO lo publicado (`turnosPublicadosDe`, D2): ‹ mes ›, «Publicado» / «Con cambios pendientes», cuatro tarjetas (`resumenDelMes`: día + administrativo, noche + ECU noche, libres, sin turno; D4), «Hoy (mié 2): … · próximo libre: …» solo en el mes en curso (`proximoLibre`), calendario LU–DO con la letra y el color de la paleta, ausencias con su código, pasados con `ds-turno-pasado` y hoy con borde; sin turnos publicados, «Aún no hay turnos para <mes>». Pie «Cerrar» (`textoSalirLectura`, prop nueva de `Drawer`) y «Editar en Turnos del mes ↗», que navega a `/home/administracion/turnos-conductores?conductor=ID`. Pruebas: `flota/flota.spec.tsx`, `flota/panelTurnosConductor.spec.tsx`, `ui/rowActions.spec.tsx` y `utils/panelTurnosFlota.spec.ts`; captura `39-flota-panel-turnos` |
> | Nuevo conductor desde Auth central | Plan `transporte-backend/docs/PLAN-conductor-desde-auth.md` (2026-12-01). `DrawerConductor` en dos pasos con `PasosCapa` cuando recibe `directorio` (la página lo pide al abrir el alta, con `personal:directorio:ver`): paso 1, el MISMO `personal/PasoBuscarPersona` con `paraConductor(conductores)` (cruce por cédula con el maestro de la flota, «Ya es conductor» oculto y no elegible, «Mostrar quienes ya son conductores», arranca en la Dirección Administrativa Financiera por `dependenciaPorDefecto`); pie «¿No aparece? Registro manual» y «Continuar →». Paso 2, la ficha de siempre: con persona de Auth, tarjeta «Desde Auth central» con «Cambiar persona», cédula y nombre bloqueados y el teléfono de la ficha de Personal precargado; con «Registro manual», todo editable y el aviso «Registro manual: esta persona no se encontró en Auth central»; pie «← Volver», «N campos por completar», Cancelar y Guardar. El alta envía `authId`; el 409 `CONDUCTOR_YA_REGISTRADO` se muestra tal cual («Ya es conductor»). El propósito suma `textoMostrar`, `textoYaLoTienen` y `dependenciaPorDefecto`; Personal y Cuentas no cambian |
> | Jornada del Día · franja, pestañas y tabla | Plan `transporte-backend/docs/PLAN-jornada-dia-franja.md` (2026-12-01, solo presentación; reemplaza lo anterior donde choca). Se retiraron los chips de la cabecera (código, fecha, semana, estado, operativos, alertas, «N de N editables», «Modo revisión») y «Fecha del cuadro». **Franja**: la de Registro (`FranjaJornada` con `rotulo`, `subtitulo`, `extra` y `sinDestino`), «JORNADA DEL», la fecha en palabras con su distintivo, «AMC-… · Semana N» debajo y a la derecha «N operativos», «⚠ N alertas ▾», el chip de cierre por jornada, ‹ › y el calendario; la fecha va en `?fecha=` (cambiarla quita `historial` y los filtros). **«N alertas»** (`jornada/AlertasJornada.tsx`, reglas en `utils/alertasJornada.util.ts`): las `fila.alertas` agrupadas por código y los departamentos sin Aprobador; «Ver» filtra la tabla (chip «Alerta: … ✕») y «Asignar» lleva a Cuentas del cuadro (con `usuarios:administrar`). **Pestañas-tarjeta** (`Tabs tarjetas`, `ds-tabs-tarjetas`/`ds-tab-tarjeta`; `TarjetasJornadasDelDia` con el mismo aspecto): distintivo y línea; sin Aprobador, «Sin aprobador» (warning) y «No pasa por aprobación». **Un solo aviso** (`data-aviso-sin-aprobador`): «N departamentos sin aprobador (A, B): sus operativos no pasan por aprobación» + «Asignar aprobador». **Tarjeta de estado**: `BarraAprobacion` con icono, título (`tituloDeEstado`: «Borrador · sin enviar», «Enviado a aprobación» / «En revisión», «Devuelta · corrija y reenvíe», «Reabierta», «Aprobada») y la descripción de siempre, con las mismas acciones; sin Aprobador, «Sin aprobación» o «Solo lectura». **Panel** «Jornada · <depto>» con contador, buscador (id, persona, zonal), distintivo «Edición habilitada» / «Solo lectura» (`data-modo-panel`) y «Exportar Excel». **FilterBar** con formulario, Todos · Sin conductor · Con observaciones y «Limpiar filtros» solo con filtros. **Tabla**: franja del formulario con punto de color, «N. Formulario · departamento · N operativos» y 🔒 si no se edita; Estado «Sin enviar» (ghost) en borrador; Transporte como distintivo (`transporteDeFila`: Propios medios / Otra institución, Sin conductor, el conductor) con su línea y el motivo de la alerta en el `title` (sin celda amarilla); «Sin teléfono» en aviso (`NombreConCargo`, en todas las tablas). Pruebas: `jornada/jornadaFranja.spec.tsx` |
> | Áreas de personal en Formularios del cuadro | Plan `transporte-backend/docs/PLAN-formularios-areas.md` (2026-12-01; reemplaza lo anterior donde choca: las áreas ya no se editan solo en Catálogos). `cuadro/AreasAdmitidasSelector.tsx` es el selector único, en dos modos: `popover` (anclado a un botón, [Cancelar] [Guardar]; Guardar solo con cambios y al menos un área; «Cancelar» descarta y cerrar con Escape o clic afuera conserva el borrador) y `campo` (dentro de un formulario). Resumen de `resumenAreas`: «2 áreas · 27 personas · 1 cambio», «… · sin cambios» o «Elija al menos un área». Las dos pantallas leen y guardan por `CatalogoCuadroService.obtenerAreas` / `reemplazarAreas` (`/administracion/formularios/:codigo/areas`). **Catálogos:** `PanelAreasFormulario` usa el selector y suma «Ver en Formularios ›». **Formularios:** aviso `Alert warning` con los vigentes sin áreas y «Ver solo esos» (`vigentesSinAreas`); casilla «Solo sin áreas» en la `FilterBar`; columna «Áreas de personal» con hasta dos chips primarios, «+N» (el resto en el `title`) y «Cambiar», o el botón «⚠ Sin áreas · elegir»; los dos abren el selector junto al botón y, al guardar, toast «Áreas guardadas para el formulario N»; columna «Comportamiento» con «Transporte: <tipo>» y las reglas en gris (`lineaDeTransporte`; se retiró «Transporte por defecto»). **Cajón** en tres tarjetas: Identificación (número, código y prefijo con «Fijo: no se puede cambiar» al editar, nombre, dueño, nombre corto y color), Áreas de personal admitidas (obligatorias; al crear, ninguna marcada; sin ninguna, borde de error y «Elija al menos un área») y Comportamiento al registrar (política de vehículo, transporte por defecto y permitidos, Id operativo y banderas). Validación con Yup (`erroresDe`); pie «N campos por completar» / «Listo para guardar» (edición: «Cambios sin guardar»). El alta envía `areas`; la edición las guarda por su recurso después del formulario (`areasCambiadas`) |
> | Catálogos del cuadro en dos niveles | Plan `PLAN-catalogos-dos-niveles.md` (2026-12-01, D1–D3 = A; reemplaza las cuatro pestañas juntas, `SelectorFormularioCabecera`, `AcordeonZonales` y el interruptor «Solo zonales con puntos», retirados). Segmentado «Por formulario | Zonas de la ciudad · común a todos» en `?nivel=` (el viejo `?tab=zonas` abre Zonas); `?formulario=` y `?tab=puntos|tipos|instituciones` (`leerPedidoCatalogos`, `direccionCatalogos`). Por formulario: `catalogos/ListaFormularios.tsx` (290 px, sticky, número en su color y resumen de `useResumenFormularios`, D1: los endpoints de siempre en paralelo), tarjeta «CONFIGURANDO EL FORMULARIO» con `PanelAreasFormulario` (chips primarios, «Cambiar», `Popover amplio` de 360 px con filas de casilla y «N personas activas» de `personasPorArea` del servidor —D2—, pie con `resumenAreas` y [Cancelar] [Guardar]), `DataPanel` con pestañas y su contador, buscador y la alta de la pestaña. Puntos en lista + detalle (`catalogos/ZonalesYPuntos.tsx`, 270 px): «activos/total» en warning con 0 activos (`TITULO_SIN_PUNTOS`), aviso con «Agregar punto», «+ Punto en esta zonal» y «Quitar zonal del formulario» (D3: sin uso elimina, con uso desactiva; `quitarZonalElimina`); en la barra «Zonales del formulario: N · + Agregar zonales». `DrawerAgregarZonales`: «DISPONIBLES PARA AGREGAR · N» con «Marcar todas» y «usada en N formularios», «YA EN EL FORMULARIO · N» plegada, «¿Falta una zona?» y «Agregar N»; al agregar, la primera nueva queda elegida. Columna «Uso» (`textoUsoCatalogo`) y acciones en una fila (`catalogos/AccionesCatalogo.tsx`; eliminar con `motivoParaNoEliminar`: «No se puede eliminar: usado en N operativos.»). Zonas: «Uso» en dos líneas. Capturas `30-catalogos-zonas` y `31-catalogos-agregar-zonales`. **Ajustes v2** (`PLAN-catalogos-ajustes-v2.md`, D1 = A): la dirección se completa al entrar (`?nivel=formulario&tab=puntos&formulario=<primero>`, un solo efecto con `replaceState`); «Limpiar filtros» solo con búsqueda o estado distinto de «Activos» (`FilterBar ocultarSinFiltros`, solo aquí); el popover de áreas `alinear="fin"` (`usePanelFlotante`/`Popover`: borde derecho con el del botón); nombres de formulario en tipo título (`nombreEnTitulo`, `utils/texto.util.ts`: conectores en minúscula, siglas intactas) en dos líneas con «…» y el `title` completo (`ds-catalogo-formulario-nombre`); la `Card` de `DrawerValorCatalogo` sin título repetido. Captura `32-catalogos-areas` |
> **Cobertura por turnos simplificada (2026-10-24, prototipos IN1/IN2), igual en Instrucción y en Turnos de
> conductores** (`MatrizCobertura` + `cobertura/configMatriz.ts`; las banderas de aspecto se retiraron):
> - **Encabezado y panel por `marco`:** la matriz entrega sus piezas (`estadoMes`, `selectorMes`, `acciones`,
>   `filtros`, `contenido`, `nota` y `panel`, más `disponible` = no hubo 404) y la página las coloca: la DAF en
>   su `EncabezadoPagina`, «Personal y disponibilidad» en su pestaña. Sin `marco`, solo el panel. Estado del
>   mes, «Guardado hace un momento» y ‹ mes › en el encabezado; cabecera azul «Turnos de <mes>» con Exportar y
>   «Publicar mes», sin contadores.
> - **Mes sin turnos:** tarjeta de estado vacío con «Asignar turnos del mes» (y «Copiar mes anterior» en la DAF).
>   Quien no tiene ningún turno: aviso «N personas no tienen ningún turno en <mes>».
> - **Sin selector de modo.** El clic simple cambia el turno en el orden de `config.estados` (D → N → — →
>   vacía), encolado y optimista, con «Deshacer». Mayús+clic o arrastrar marcan un rango en la fila SIN cambiar
>   nada; con dos días o más aparece la barra «<Nombre> · del 3 al 7 (5 días) · Poner: [D · Diurno]…», que
>   escribe en un lote. Una línea fija sobre la grilla explica los dos gestos. Teclado igual (D, N, -, Supr,
>   flechas, Mayús+flechas, Ctrl+Z). Ausencias con 🔒 y «Vacaciones: se edita en Ausencias»; vacía punteada, «Sin
>   restricción».
> - **Grilla:** la zona es solo un título (sin subtotal); fila con «Asignar turnos a esta persona» y «Cambiar
>   zona» (`BotonIcono`, iconos `asignarTurnos` y `cambiarZona`); pie con las filas `principal` y «Sin turno»,
>   el resto tras «Ver todos los totales»; leyenda simple (`significado`) bajo la grilla.
> - **Un solo cajón, `cobertura/DrawerAsignarTurnos.tsx`** (reemplaza a `ModalAplicarPatron` y
>   `ModalContinuarRotacion`). Desde el icono de una fila el alcance es SOLO esa persona (`unaPersona`: tarjeta
>   fija con iniciales, nombre y zona; pasos 1 · ¿Qué horario? y 2 · ¿Desde cuándo?); desde la barra, el estado
>   vacío o el aviso, el paso 1 es ¿A quién? (casillas, Todos · Ninguno · Solo quienes no tienen turno).
>   ¿Qué horario?: «Lunes a viernes de día» alineado al calendario, los `patronesRapidos`, «Seguir el ciclo de
>   <mes anterior>» con `proponerRotacion` (apagado si no hay ciclo; solo llena días vacíos) y «Personalizado»
>   con casillas tocables. ¿Desde cuándo?: sin «solo celdas vacías»; asignar SIEMPRE escribe el horario desde
>   esa fecha (`soloVacias: false`, solo viaja lo que cambia) y nunca toca las ausencias. Vista previa de dos
>   semanas: «Se asignarán X días de N personas», las ausencias y «Y días que ya tenían otro turno se
>   reemplazan»; sin cambios, «Ya tiene ese horario». UN lote; el aviso «Turnos asignados a <nombre>» (o «a N
>   personas») trae «Deshacer». Lógica pura en `utils/asignarTurnos.util.ts`.
>
> **«Ventanas y parámetros» en pestañas, con guardado único (2026-10-24, prototipos CARGA1–3).** Tres
> pestañas —Ventanas de carga · Jornadas laborales · Parámetros—, cada una con su permiso
> (`ventanas:administrar`, `jornadas:administrar`, `parametros:administrar`; la ruta y el menú aceptan
> cualquiera), recordada en `?tab=`. **Ventanas**: estado EN VIVO (`utils/estadoVentana.util.ts`, espejo
> del evaluador del servidor), barra de 24 h y aviso «El mensaje no coincide con el horario» con «Usar
> mensaje sugerido» (`detectarHoraInconsistente` / `mensajeSugerido` de `mensajeVentana.util.ts`).
> **Jornadas**: «N fichas de personal →» abre Personal con `?jornada=<id>` (`filtrosDesdeUrl`).
> **Parámetros**: secciones de `config/catalogoParametros.ts` (grupo, etiqueta y «Afecta»; lo no
> catalogado cae en «Otros»), buscador y filtros, «Modificado» contra `valorSiembra` con «↺ Restaurar»,
> «Sin configurar», nombre de quien lo cambió. **Sin «Guardar» por fila**: el borrador vive en la página
> y `PUT /parametros` guarda todos o ninguno tras confirmar el resumen; un rechazo vuelve en
> `detalles.errores` y se pinta bajo su fila (`erroresPorClave`). `TablaParametros` se retiró.
>
> **«Jornada laboral» reemplaza al «Tipo de contrato» (2026-10-23).** Nombramiento y Ocasional se dieron
> de baja. Cada ficha de personal y cada conductor tienen una jornada de un catálogo que se administra
> en «Ventanas y parámetros › Jornadas laborales» (`components/administracion/PanelJornadasLaborales.tsx`,
> permiso `jornadas:administrar`). Se lee con `useJornadasLaborales` (caché del módulo; quien escribe
> llama a `recargar`) y se nombra con `utils/jornadaLaboral.util.ts`. Las fichas guardan solo
> `jornadaLaboralId`: **sin jornada no se convoca** (el servidor responde `JORNADA_NO_ADMITE_TURNO` y,
> para el conductor, `SIN_JORNADA`), y Personal y Flota lo dicen con «⚠ Sin jornada». En las pruebas el
> catálogo lo simula `pruebas/configuracion.ts` con las dos jornadas sembradas (`pruebas/jornadasDePrueba.ts`).

> **Aprobación de la Jornada del Día (2026-11-12, prototipo «Jornada del Día — aprobación»).** **Desde el 2026-11-13 son tres roles, uno por departamento** (`APROBADOR_DMIP_OPERATIVOS`, `APROBADOR_DMIP_INSPECCIONES`, `APROBADOR_DMIT_INSTRUCCION`; prototipo «Aprobadores por departamento»): el departamento sale del rol y `GET /auth/session` trae `user.apruebaDepartamentos` (uno por rol; `aprobadorDe` se retiró). La barra dice el nombre del rol, que ya lleva el departamento. Quien aprueba (o llena) más de un departamento elige en «Jornada de» (encabezado de P-13, con «· aprueba» o «· llena»), que pide `?departamento=` a la jornada y a su Excel: cada departamento es una aprobación independiente. En los formularios compartidos (4 y 6) el servidor le manda solo los operativos de su departamento. Solo los departamentos con Aprobador pasan por el flujo (hoy la Unidad de Operativos); sin él, `jornada.aprobacion` llega `null` y no hay barra.
> - **P-13:** `BarraAprobacion` sobre la tabla (borde de la familia del estado, distintivo con símbolo y palabra, «N observaciones abiertas», «Historial»); quien llena «Enviar/Reenviar a aprobación» y «Retirar envío»; el Aprobador «Devolver con observaciones» (`Boton` `advertencia`) y «Aprobar» (`exito`). `ModalAprobacion` (Enviar, Aprobar, Devolver con comentario obligatorio, observación por operativo) sobre `MensajeModal`; `HistorialAprobacion` (cajón `md`, lectura). La observación general va en `AvisoEnLinea` sobre la tabla.
> - **Multirol: pestañas «Jornada de» (2026-11-18, prototipo «Jornada del Día — usuario multirol»):** con dos o más departamentos (los que aprueba o llena, también sin Aprobador) el combo pasó a `SelectorDepartamentoJornada` en el `debajo` del encabezado: una pestaña (`role="tab"`) por departamento con su distintivo de estado y una línea (`lineaDePestana`: «Se enviará a X · basta con que apruebe uno», «En revisión con X desde HH:MM», «Devuelta por X», «Aprobada por X · HH:MM», «Sin Aprobador asignado»). La elección va en `?dpto=` (se sigue leyendo `?departamento=` de la campana). TODO sigue al departamento que devolvió el servidor (`jornada.departamento`): chip «Perfil», formularios, conteos, «N de N editables», la ventana (`useVentanaCarga([departamento])`), el título del panel («Jornada del día · DMIT · Instrucción») y la barra («<departamento> · …», `detalleDeEstado`). «Enviar a aprobación» abre `ModalEnviarJornada` (salió de `ModalAprobacion`): título «Jornada de <departamento>», «SE ENVÍA A» con iniciales y «Basta con que apruebe uno», «SE ENVÍAN N OPERATIVOS» por formulario con la marca Aporte, «NO SE ENVÍA» con las otras jornadas que llena y su estado, comentario opcional y el botón «Enviar a <Aprobadores>». Nombres cortos con `nombreCorto`/`listaDeNombres` (dos primeras palabras). Pruebas: `components/jornada/jornadaMultirol.spec.tsx`.
> - **Jornada multirol, segunda vuelta (2026-11-18):** el chip de estado del encabezado es el del DEPARTAMENTO elegido (`data-estado-departamento`, distintivo de `DISTINTIVO_ESTADO`; nada si no tiene Aprobador); el del cuadro («Listo para aprobar») solo para la Dirección pura o con el cuadro cerrado. Un formulario al que el departamento APORTA sin operativos dice en neutro «<departamento> no aportó personal en este formulario.» (`TablaJornada`, `departamentoNombre`); el rojo «no fue ingresada» queda para los propios. Arriba, dos avisos separados: «N formularios propios sin operativos: <lista>» (advertencia) y «N aportes sin personal: <lista>» (neutro); las secciones en lectura (Dirección) conservan el aviso RN-53. `ModalEnviarJornada` advierte «No tiene operativos: <formularios propios>» sin bloquear. Bajo las pestañas, por cada departamento sin Aprobador, «Asignar Aprobador» → Cuentas del cuadro, solo con `usuarios:administrar` (fuera del `tablist`). **`MensajeModal` admite `antetitulo`**: tarjeta de 560 px con encabezado azul en degradado (`app-cajon-barra`), antetítulo en versalitas y título, cuerpo a la izquierda y pie con borde y los botones a la derecha (el principal al final); mismo foco, Escape, «Procesando…» y error en el mismo modal. Lo usa el envío («ENVIAR A APROBACIÓN · <fecha>», «Jornada de <departamento>»).
> - **Solo movilización (2026-11-18):** séptima opción de «Transporte requerido», junto a «Completo» (`OPCIONES_TRANSPORTE`): conductor y vehículo de inicio a fin solo para movilizarse, sin dejar ni retirar. Es SIEMPRE exclusiva (`esExclusivoPorTipo`, `macroSegunTipo` espejo del servidor): en lugar de la casilla del macrooperativo, la nota `NOTA_EXCLUSIVO_POR_TIPO`; elegirla limpia la solicitud de compartir y `SugerenciaCompartirUnidad` no consulta coincidencias.
> - **Reabrir jornada (2026-11-18):** con la jornada APROBADA, el Aprobador de ese departamento ve «Reabrir jornada» (`Boton` `advertencia`, `accionesDisponibles(...).reabrir`). `ModalAprobacion` modo `reabrir` («¿Reabrir la jornada aprobada?», «Motivo para reabrir» obligatorio) llama a `AprobacionService.ejecutar(..., "reabrir", motivo)`; la jornada queda DEVUELTA, el departamento agrega operativos aunque la ventana haya cerrado y la reenvía. Quien llena no ve el botón. El Historial pinta `REABRIR` en la familia advertencia.
> - **Aporte compartido pendiente (2026-11-16):** con `aprobacion.aporteFaltante`, `AvisoEnLinea` advertencia «Falta el aporte de otro departamento» bajo la barra (al Aprobador en revisión, además «No se puede aprobar: devuelva la jornada con esta observación…»), «Aprobar» apagado con `MOTIVO_APORTE_FALTANTE` (el servidor daría 409) y el modal de «Devolver» abre con la observación escrita (`textoInicial`), editable.
> - **Aprobación por persona (2026-11-19, prototipo `docs/Prototipo_Aprobacion_Parcial.html`; plan `transporte-backend/docs/PLAN-aprobacion-por-persona.md`):** en los formularios compartidos (4 y 6) a cada persona la aprueba el departamento de SU área, no el que registró el operativo. Los formularios no compartidos no cambian. Todo se activa con los campos nuevos del servidor (son opcionales: sin ellos la pantalla se comporta como antes).
>
>   | Dónde | Qué mostramos |
>   |---|---|
>   | Franja (`BannerJornada`) | «COMPARTIDO» con `seccion.compartido`, y «APORTE DE PERSONAL» si además el acceso es `APORTA`. «<departamento> no aportó personal en este formulario.» solo con `compartido` y `personasDelDepartamento === 0` (`sinAporteDelDepartamento`, que también decide el aviso «N aportes sin personal») |
>   | Persona (`TablaJornada`, `Fila` y `GrupoForm6`) | Solo con `fila.aprobacionCompartida`: un chip corto en una línea bajo el cargo (2026-11-19, prototipo «Chips de atribución»): «Usted aprueba» (azul tenue), «Lo aprueba DMIT» (gris), «No requiere aprobación» (gris punteado) y, para quien llena o la Dirección, solo «DMIT». El nombre completo va en el `Tooltip`. Los nombres cortos salen de `config/departamentos.ts` (`NOMBRE_CORTO_DEPARTAMENTO`) y los textos de `etiquetaDepartamentoPersona`. Contexto `PorPersonaJornada` |
>   | Columna Estado | Bajo el estado de transporte, «! Pendiente» / «◐ Aprobación parcial · N de M» / «✓ Aprobado por todos» con una línea por departamento («· aprobó 09:21» en hora de Quito, «· falta») |
>   | Encabezado | Al Aprobador, «N operativos · N personas de su departamento» (`cabecera.personasDelDepartamento`) |
>   | Barra y modal | Con `aprobacion.parte`: «Usted aprueba solo al personal de <depto>…» y «Aprobar mi parte». `ModalAprobacion` («Aprobar/Devolver la parte de <depto>») lista «Personal que aprueba/devuelve (N)» y «Formularios compartidos», pide motivo al devolver y la página envía `asignacionIds`. El 409 `PARTE_CAMBIO` relee la jornada y deja el mensaje en el modal |
>   | Aviso tras aprobar | «✓ OCECU-001 aprobado por todos los departamentos» o «✓ Su parte aprobada · OCECU-001 queda con aprobación parcial 1 de 2» (`avisoTrasAprobarParte`, con la jornada releída) |
>   | Matriz | Departamento bajo cada persona y el mismo estado del operativo compartido; la franja de un formulario compartido lista `seccion.aprobaciones`. `ModalAprobarCuadro` advierte «Operativos con aprobación parcial» (`operativosParciales`) |
>
>   Las piezas de presentación están en `components/cuadro/AprobacionPorPersona.tsx` y los textos puros en `utils/aprobacion.util.ts`. Pruebas: `components/jornada/aprobacionPorPersona.spec.tsx`, `components/matriz/matriz.spec.tsx` y `utils/aprobacion.util.spec.ts`.
> - **Entrega unificada (2026-11-19, plan `transporte-backend/docs/PLAN-aprobacion-jornada-unificada.md`, contrato `CONTRATO-aprobacion-jornada-unificada.md`, prototipo `docs/Prototipo_Aprobacion_Completo.html`):** columna «Aprobación» (antes «Estado») en la Jornada, la Matriz y `GrupoPorZonas` con `CeldaAprobacion` (`AprobacionPorPersona.tsx`): un solo distintivo de `fila.aprobacionOperativo`, el detalle por departamento en los compartidos y «Validación: <estado de transporte>» (D1); todas las celdas `align-top`. Persona de un departamento sin Aprobador: «<depto> · no requiere aprobación» punteado; para la Dirección, aviso neutro con «Asignar Aprobador». Tarjetas `TarjetasJornadasDelDia` (`jornada.jornadasDelDia`) para quien llena un solo departamento y la Dirección. Reabierta (`aprobacion.situacion`/`motivo`): «↺ Reabierta», «Reabierta por X» y «Motivo de reapertura · X:». Propios vacíos en advertencia solo si puede actuar. Observaciones resueltas plegadas en el chip «✓ N revisiones resueltas» (2026-11-19, prototipo «Revisión resuelta»: ▼ que gira, `aria-expanded`, tarjeta con borde verde «<Apellido>: <texto>» y «dd/mm HHhMM · envío K», sin «Ocultar»; las abiertas siempre a la vista; lo desplegado es por operativo y no se guarda), chip «editado» (`aprobacion.editados`), ✎ «Edición bloqueada» y 💬 «Solo durante la revisión». **`ModalFlujoAprobacion`** reemplaza a `ModalEnviarJornada` y a `ModalAprobacion` (Observar pasó a `ModalObservacion`): sobre `MensajeModal` con `antetitulo` (que suma `variantePrincipal`, `notaPie` y `onPrincipalApagado`), motivo obligatorio con `aria-disabled` y «Escriba el motivo.», personal propio contado por persona y resultados simulados (`alAprobar`/`alDevolver`); `Boton` suma `advertenciaRelleno`. Historial en cajón `sm` con icono por tipo (`utils/iconoEvento.util.ts`). Campana de 380 px: pestañas «Todas»/«Sin leer (N)», grupos Hoy/Ayer/Anteriores, tiempo relativo, sin agrupar por enlace y sin la línea «sin reportes nuevos». Todo lo nuevo es opcional: sin esos campos la pantalla se comporta como antes. Pruebas: `modalFlujoAprobacion.spec.tsx`, `aprobacionJornada.spec.tsx`, `aprobacionPorPersona.spec.tsx`, `campana.spec.tsx`, `matriz.spec.tsx` y `aprobacion.util.spec.ts`.
> - **Por fila:** el contexto `revisionJornada.ts` (lo provee la página) lo leen `AccionesRevision` (✎ «Editar operativo», apagado con el motivo en revisión o aprobada; 💬 del Aprobador con el contador) y `ObservacionesDeFila` (bajo las notas, con «Marcar resuelta» en DEVUELTO). **Desde el 2026-11-16 el ✎ no sale de la Jornada** (ver «Editar operativo en la Jornada», más abajo).
> - **Encabezado del panel:** «Edición habilitada / Edición bloqueada / Modo revisión / Solo lectura» (`utils/aprobacion.util.ts`). Reenviar con observaciones abiertas no abre el modal: avisa «Marque como resueltas las N observaciones antes de reenviar».
> - **Matriz:** la franja dice la aprobación del departamento dueño; «Cerrar cuadro» lista los pendientes y pide un motivo obligatorio (`CuadroDiarioService.cerrar(fecha, motivo)`). **Solo la Dirección desde el 2026-11-13** (`config/matriz.ts`, `ROLES_DE_MATRIZ`, en `ROLES_REQUERIDOS` de la ruta y `requiredRoles` del menú, como Órdenes y Reportes): el Aprobador no la ve en el menú y, por URL, ve «Sin permiso»; el servidor le responde 403 en la consulta y las dos exportaciones. Subtítulo: «Solo Dirección ve el compilado completo.». La Dirección ve la Jornada del Día en lectura (`jornada:ver`); en `pantallas` la Jornada va después de Matriz y Órdenes para que la Dirección aterrice en la Matriz.
> - **Campana y vista del Aprobador (2026-11-13, prototipo «Aprobador · revisión»):** la campana agrupa los avisos por jornada (`utils/campana.util.ts`: `agruparAvisos` por el enlace del servidor, el más reciente con «(+N anteriores de esta jornada)» desplegable), con punto azul (`badge-primary`) y negrita en lo no leído; el número cuenta las JORNADAS con algo sin leer (`gruposSinLeer`). El clic marca leído el grupo (`CampanaService.marcarLeidas(ids)`) y navega a `/home/cuadro/jornada?fecha=…&departamento=…&historial=1`; la Jornada aplica esa consulta al cambiar (también estando en la pantalla) y abre el Historial. Para el Aprobador (`vistaAprobador`: aprueba el departamento y no lo llena), por estado (`utils/aprobacion.util.ts`): subtítulo (`subtituloAprobador`), chip «Modo revisión» / «Solo lectura · aprobada | devuelta» (`chipModoAprobador`) en lugar de «N de N formularios editables», franjas «· revisión» / «· solo lectura» (`BannerJornada`, `rotuloFranjaAprobador`), «Exportar Excel» con «Solo los operativos de <departamento>» (el servidor ya lo recorta) y el 💬 apagado con «Jornada aprobada», «Esperando reenvío» o «Esperando el envío de la jornada» (`motivoSinObservar`). Las observaciones abiertas del Aprobador llevan la insignia «Revisión»; las resueltas se pliegan en «✓ N revisiones resueltas» en cualquier estado (las abiertas, siempre a la vista).
> - **«Aprobar cuadro» (2026-11-14, reemplaza a «Cerrar cuadro»):** en la Matriz, solo Dirección. `components/matriz/ModalAprobarCuadro.tsx` pide el resumen (`CuadroDiarioService.resumenAprobacion`, `GET /cuadros/:fecha/aprobacion`): cada departamento con su distintivo (✓ Aprobado, ⟳ En revisión, ↩ Devuelto, Sin información, Sin Aprobador), formularios sin información y operativos con alerta logística; **desde el 2026-11-17, con un departamento con operativos sin aprobar no se firma**: aviso de error con cuántos faltan, «Aprobar y firmar» apagado con `MOTIVO_PENDIENTES` y sin pedir la clave (se retiró el motivo para firmar igual; el servidor da 409 `CIERRE_CON_PENDIENTES`); la clave del certificado UNA vez (`type=password`, `autoComplete=off`, se borra al cerrar). `aprobarFirmar` (60 s de espera). Si la firma falla, el motivo del servidor queda en el mismo modal con «Reintentar» y el cuadro no cambia. Firmado: chip «✓ Aprobado y firmado · dd/mm/aaaa HH:MM», el botón PDF pasa a «Descargar PDF firmado» (el servidor entrega el guardado) y «Reabrir cuadro» anula la firma. `nombreEstadoCuadro`: `APROBADO` → «Listo para aprobar», `CERRADO` → «Aprobado y firmado»; un cerrado sin firma dice «Cerrado (sin firma)».
> - **«Aprobar cuadro» según el prototipo (2026-11-23, plan `transporte-backend/docs/PLAN-aprobar-cuadro-modal.md`, `Prototipo_Aprobar_Cuadro.html`; reemplaza lo anterior donde choca):**
>
>   | Pieza | Qué fija |
>   |---|---|
>   | Marco | `common/MarcoModalAprobacion.tsx`: 600 px, alto máximo `calc(100vh − 32px)` con scroll solo en el cuerpo, `rounded-panel` (D1: 18 px está fuera de la escala), cabecera en degradado con el icono en caja translúcida, antetítulo, título y aspa, pie con nota a la izquierda. Misma conducta que `MensajeModal` (`usePanelAccesible`); con `bloqueado` no cierran Escape, velo ni aspa. `MensajeModal` no cambia |
>   | Modal | `ModalAprobarCuadro` (props `firmante`, `puedeIrAOrdenes`, `onCerrar`, `onFirmado`, `onIrAOrdenes`, `onResumen`): «APROBAR Y FIRMAR · dd/mm/aaaa» / «Aprobar el cuadro <código>»; tres tarjetas (formularios sin información en `aviso` si > 0); caja «Aprobación por departamento» con «N de M aprobados» (`requeridos`/`aprobados` del servidor) y por fila `lineaDeDepartamento` + `DISTINTIVO_DEPARTAMENTO` en una línea (`utils/aprobacionCuadro.util.ts`) |
>   | Bloqueo | Con `pendiente` en algún departamento (la regla del 409; los sin Aprobador nunca): aviso «No se puede aprobar todavía. <depto> aún no aprueba su parte.», sin clave, botón apagado y «Esperando a <depto>» en el pie. Un 409 al firmar deja su texto en el modal y relee el resumen |
>   | Firma | Aviso info con «Ver vista previa del PDF» (PDF sin firma en otra pestaña), tarjeta del firmante (iniciales, nombre de la sesión y rol), clave con 🔒, «Mostrar/Ocultar», foco al abrir y Enter envía; el 400 de Auth bajo el campo con borde rojo, tal cual (sin intentos restantes, D3). Botón `exitoRelleno` (variante nueva de `Boton`, `--app-exito-relleno` #1f8f6e). «Firmando…» apaga campo y Cancelar |
>   | Firmado | El MISMO modal: «CUADRO APROBADO · fecha» / «<código> firmado», «Firmado por <titular> · fecha hora», aviso «Edición bloqueada…», [⬇ Descargar PDF firmado] [Ir a Órdenes de servicio →] (o [Cerrar] sin acceso). La página relee la matriz; se retiró su `mensaje.exito` |
>
>   Pruebas: `matriz/modalAprobarCuadro.spec.tsx` y `matriz/matriz.spec.tsx`.
> - **Sin permiso (2026-11-13):** `RutaProtegida` ya no redirige a /home; muestra `AvisoEnLinea` error «Sin permiso». La matriz pantalla × rol la fija `common/accesoPorRol.spec.tsx` (menú y ruta por cada rol).
> - **Campana:** `useCampana` (`GET /campana`, cada minuto con la pestaña visible) y `ListaCampana`; reemplazan a `AlertList`, `BadgePriority` e `interfaces/Alert.ts`, retirados. **Una sola campana para todos desde el 2026-11-13:** antes, quien tenía reportes (la Dirección) veía en su lugar el botón del centro de descargas y no recibía los avisos de la aprobación (una cuenta con DIRECTOR y DMIP Operativos no se enteraba de la devolución). Ahora el número suma avisos sin leer y reportes listos sin ver («Notificaciones: N sin leer»), y para quien tiene reportes la primera línea es «Reportes listos: N sin ver», que lleva al centro en «Listos».
> - **Campana · ciclo de vida (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §4 y §6, prototipo «Notificaciones · ciclo»):** `GET /campana` devuelve `PanelCampana` (`{ avisos, sinLeer, masAntiguas }`: 7 días, máx. 50, sin obsoletos sueltos) y `CampanaService.todas(pagina)` pide `GET /campana/todas` (`PaginaCampana`, máx. 50). `AvisoCampana` suma `leidaEn`, `motivoCierre` (`LEIDA`/`RESUELTA`/`OBSOLETA`) y `anteriores`. `useCampana` guarda el panel: el número y «Sin leer (N)» son el `sinLeer` del servidor (D3) y marcar leídos lo ajusta con `descontarLeidos` (`utils/campana.util.ts`; sin `ids`, 0). `avisosSinLeer` se retiró. `ListaCampana`: «▸ N anteriores de esta jornada» (singular «1 anterior») como botón HERMANO del aviso, que despliega los obsoletos con borde izquierdo sin marcar leído ni navegar; chip «Resuelta · ya no pide acción»; pie «Últimos 7 días · N más antiguas» + «Ver todas →»; vacíos «Está al día» (Sin leer) y «No tiene notificaciones» con «Las de más de 7 días están en «Ver todas».». Las pestañas y «N anteriores» detienen la propagación: el `onClick` del menú de `SubMenuDropdown` cerraba el panel con cualquier clic. «Ver todas →» abre `navbar/TodasLasNotificaciones.tsx` (`DrawerLateral` `md` en lectura, «Se conservan 90 días»): tabla icono · Notificación · Fecha («fuera del panel» con más de 7 días, `fueraDelPanel`) · Estado (`estadoDelAviso` + `CHIP_ESTADO_AVISO`: Sin leer info, Leída neutro, Resuelta éxito, Obsoleta aviso), pie «N notificaciones · página X de Y» con Anterior / Siguiente / Cerrar y el error «No se pudieron cargar las notificaciones. Intente de nuevo.». El icono circular salió a `navbar/CirculoAviso.tsx`. La línea de «Reportes listos» sigue igual (D4). Pruebas: `navbar/campana.spec.tsx`, `navbar/todasLasNotificaciones.spec.tsx` y `hooks/useCampana.spec.tsx`.
> - **Campana · prototipo «Notificaciones · operativos» (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-prototipo-operativos.md` §3, `docs/Prototipo_Notificaciones_Operativos.html`):** la causa de que el encabezado y las pestañas salieran apilados y centrados era la clase `menu` de daisyUI en el `<ul>` de `SubMenuDropdown` (cada `li` en columna y cada hijo en rejilla con `text-wrap: balance`). `SubMenuDropdown` suma `variante="menu" | "panel"`: en `panel` va sin `menu`, `p-2` ni radio propio, en columna y sin scroll (solo la lista del panel se desplaza); el teclado (`li > button`) sigue igual y el perfil y los «⋮» siguen en `menu`. `ListaCampana`: encabezado en una fila con «Marcar todas como leídas» como enlace de 12 px sin subrayado, **apagado** (`aria-disabled`, «No tiene notificaciones sin leer») con `sinLeer` en 0; pestañas en pastillas de 26 px (activa `bg-secondary`); círculo de 30 px (`CirculoAviso`, un solo tamaño; los anteriores llevan el símbolo en línea); título 13 px (negrita sin leer, 600 leída), detalle a 12 en `text-ayuda`; etiqueta en línea de `etiquetaDelAviso` (`utils/campana.util.ts`): RETIRO «Sin acción pendiente» (neutro) › RESUELTA «Resuelta» (éxito) › ENVIO sin leer «Pendiente de su revisión» (info), reemplaza al chip «Resuelta · ya no pide acción»; vacío «Está al día» / «No tiene jornadas pendientes de revisar.» en las dos pestañas; pie «Últimos 7 días» (se retiraron `textoPieCampana`, la prop `masAntiguas` del panel y `masAntiguas` de `useCampana`; el servidor lo sigue enviando). Cajón: subtítulo «<nombre de la sesión> · se conservan 90 días». Medidas en la escala (`escalaDiseno.spec.ts`): 15/12,5/11,5/10,5 px del prototipo pasan a 16/13/12/11 y el radio de 14 px a `rounded-card` (10). Pruebas: `navbar/campana.spec.tsx`, `navbar/todasLasNotificaciones.spec.tsx`, `common/subMenuDropdown.spec.tsx` y `hooks/useCampana.spec.tsx`.
> - **Campana · panel compacto (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`, `docs/Prototipo_Notificaciones_Compacto.html`; reemplaza lo anterior donde choca):** el panel no crece con la cantidad.
>
>   | Pieza | Qué fija |
>   |---|---|
>   | Tamaño | 400 px (`w-[25rem]`) y alto máximo `min(520px, 100vh − 120px)` con la prop `altoMaximo` de `SubMenuDropdown` (`ALTO_MAXIMO_CAMPANA` en `Navbar`). Encabezado, pestañas y pie fijos; solo el cuerpo (`app-alert-panel-body`, scrollbar fino también en claro con `--app-alert-panel-scrollbar`) se desplaza, con los títulos de sección `sticky` |
>   | Datos | `PanelCampana` = `{ atencion, hoy, anteriores: { total, sinLeer, items }, masEnVerTodas, sinLeer }`; cada `AvisoCampana` suma `requiereAccion`, `fechaJornada`, `departamento`, `departamentoCorto` y `eventos`. `useCampana` devuelve `panel`, `noLeidos`, `marcarLeida(id)` y `marcarTodas()`: marca con `PATCH` (`CampanaService.marcarLeida` / `marcarLeidas`), ajusta en el acto (`descontarLeidos`: la tarjeta leída pasa de «atención» a «Hoy») y vuelve a preguntar |
>   | «Requiere su atención (N)» | La ÚNICA tarjeta completa: `CirculoAviso` de 30 px, título, «detalle · hace N min», etiqueta naranja (`aviso`) «Corregir y reenviar» (devuelta, reabierta) o «Pendiente de revisión» (envío, cambio) de `etiquetaDeAtencion`, y punto azul |
>   | «Hoy (N)» | Filas de una línea (`min-h-9`): `CirculoAviso tamano="sm"` (22 px) · título en 600 · «dd/mm · depto» (`contextoDeFila`) · chip «×N» si `eventos > 1` · hora corta (`tiempoCorto`: «40 min», «3 h», «ayer», «4 d»). `truncate` y el `title` con el texto completo. Los reportes listos son la primera fila, solo con alguno sin ver |
>   | «Anteriores» | Acordeón cerrado (`aria-expanded`) con tres íconos apilados y «Anteriores · N · todas resueltas o leídas» (`resumenAnteriores`); abrirlo no cierra el panel |
>   | Límite y vacío | «+N más en «Ver todas»» con `masEnVerTodas`; vacío «✓ Está al día · No tiene notificaciones sin leer» |
>   | «Ver todas» | Semanas ISO del servidor en acordeón (la en curso abierta, `lunesDeLaSemana`; título `tituloDeSemana`: «Semana 47 · 16–22 nov»), una fila por jornada con «×N» y estado (`estadoDelAviso` → `SIN_LEER`/`LEIDA`/`RESUELTA`/`OBSOLETA`), filtros tipo · departamento · estado · fecha de la jornada (cambiar uno vuelve a la página 1), de 50 en 50, subtítulo «se conservan <retencionDias> días» |
>   | Retirado | `avisosPorDia`, `diaDelAviso`, `textoAnteriores`, `etiquetaDelAviso`, `fueraDelPanel` y «▸ N anteriores de esta jornada» |
>
>   Pruebas: `navbar/campana.spec.tsx`, `navbar/todasLasNotificaciones.spec.tsx`, `hooks/useCampana.spec.tsx` y `reportes/reportesAcceso.spec.tsx`.
> - **Cuentas del cuadro (2026-11-13):** las casillas van en dos grupos, «Operación» y «Aprobación» (los tres Aprobadores, `aprobadores` de `useCatalogoRoles`, que lee `tipo` y `departamento` del catálogo), y se pueden marcar varios; un Aprobador sin correspondencia lleva «Sin rol en Auth». Ya no hay casilla genérica ni combo «Departamento que aprueba». Una cuenta con el rol de un departamento y el Aprobador de ese mismo departamento lleva «⚠ Llena y aprueba <departamento>» en la tabla y un aviso en el cajón, uno por cada departamento en conflicto (`llenaYAprueba(roles, departamentoQueAprueba)`, `utils/rolesAuth.util.ts`): avisa, no impide; el servidor no deja aprobar lo que la misma persona envió.
>
> **Roles de Auth central leídos de Auth (2026-11-12, prototipo «Roles de Auth»).** «Nuevo rol de Auth» (`ModalRolAuth`) ofrece un combo con los roles de Transporte de Auth aún sin correspondencia («126 · Transporte - Aprobador Operativos», sin fecha porque el API de Auth no la entrega; `GET …/roles-auth/disponibles`), con buscador por id o nombre y el botón «Actualizar» (`?actualizar=1`, salta la caché de 60 s del servidor); al elegir uno, «Nombre en Auth» se llena solo y no se edita, y el rol del cuadro se sugiere por el nombre (`sugerirRolDelCuadro`: «Aprobador Operativos» → Aprobador · DMIP · Unidad de Operativos, «Aprobador Inspeccion» → Aprobador · DMIP · Inspecciones, «Aprobador Instruccion» → Aprobador · DMIT · Instrucción; «Operativos Conductor» no sugiere nada). Si la lista falla, el texto es siempre «No se pudo leer la lista de roles de Auth central. Ingrese el id manualmente o pida a soporte que revise la conexión.» (`MOTIVO_SIN_AUTH`). Sin roles nuevos: «No hay roles nuevos de Transporte en Auth. Créelo primero en Auth central.». «Ingresar id manualmente» (o Auth sin leer, con el motivo del servidor) verifica el número (`GET …/verificar/:idAuth`, 400 ms): ya registrado, inexistente, de otro subsistema o sin el prefijo de Transporte se dice bajo el campo, el pie dice «1 error por corregir» (`errores` de `estadoPieDrawer`) y Guardar se apaga. Desde el 2026-11-13 el combo del rol del cuadro ofrece los tres Aprobadores como los demás roles (sin departamento aparte); elegido uno, un aviso dice qué jornada aprobará. «Sin rol en Auth central» nombra cada Aprobador sin correspondencia por separado. La página avisa «Hay N roles de Transporte en Auth sin correspondencia» con [Revisar].
>
> **«Reportes» · generador y centro de descargas (2026-11-10, reemplaza la pantalla de gráficos del 2026-11-09).** **Solo Dirección por ahora:** los cuatro permisos son solo de `DIRECTOR` (espejo en `pruebas/permisos.ts`; lo fija `reportes/reportesAcceso.spec.tsx`). Una ruta, `/home/reportes`, y una entrada de menú, con los cuatro permisos (OR). `pages/ReportesPage.tsx` según la referencia visual: «Generar reporte» con el selector de plantilla y «Guardar como plantilla» (`ModalGuardarPlantilla`: nombre obligatorio, periodo relativo); paneles `PanelTabla` «1 · Reporte y filtros» (`FiltrosReporte`: tipo con `SelectorSegmentado`, atajos Hoy · Esta semana · Este mes · Últimos 90 días, Desde/Hasta con su validación —borde `input-error`, mensaje con `role="alert"` y botón con `aria-disabled` y el motivo— contra `rangoMaxDias` de `/reportes/configuracion`, departamento solo si `alcance.todaLaAmc`, zonal, formulario, resumen y «Limpiar filtros»), «2 · Columnas del reporte» (`SelectorColumnas`: catálogo del servidor, subir/bajar/quitar con botones, mínimo 1, Restaurar; el orden es el del archivo), «3 · Formato y envío» (`FormatoYModo`: formato y modo como `radiogroup`; «Descargar ahora» solo hasta 31 días, si no se fuerza segundo plano; estimación de filas con espera de 400 ms) y «Centro de descargas» (`CentroDescargas`: estado con icono y texto, progreso, motivo, tamaño, caducidad, filtros con conteo, acciones por estado, «Quitar caducados» y vacíos). El tipo y los filtros viven en la URL (`?tipo&desde&hasta&departamento&formulario&zona`; `?centro=LISTO` filtra el centro y marca vistos). **Un solo sondeo** (`providers/CentroDescargasProvider.tsx`, montado en `MainLayout`; se lee con `hooks/useCentroDescargas.ts`): cada 10 s solo mientras haya algo en cola o generándose y con la pestaña visible; alimenta la campana del `Navbar` (listos sin ver; clic → centro en «Listos») y el aviso breve al terminar. `LimiteErrorReporte` (ErrorBoundary) envuelve el generador y el centro por separado. Los gráficos, sus componentes y los tokens `--app-serie-*` salieron el 2026-11-10. Contrato: `transporte-backend/docs/CONTRATO-reportes.md` §11.
>
> **Ajustes del 2026-11-10 (contrato §12).**
> - **Acceso por rol:** `config/reportes.ts` (`ROLES_DE_REPORTES = ["DIRECTOR"]`, espejo del servidor) lo leen `ROLES_REQUERIDOS` de la ruta, `requiredRoles` del menú y `CentroDescargasProvider`. Un permiso de reportes concedido a otro rol ya no abre nada.
> - **Barra superior:** muestra «Reportes / Generar reporte» en lugar de «SIGOC». La publica `EncabezadoPagina` (título de texto) en `context/RutaActualContext.tsx` (`providers/RutaActualProvider.tsx`, en `MainLayout`), así que vale para TODAS las pantallas con encabezado; sin él, «SIGOC». El encabezado lleva `scroll-mt-20`.
> - **Generador:** paneles 1 y 2 con `items-start`; disponibles como chips «+ Nombre» en dos columnas (borde punteado, sólido azul al pasar o enfocar); elegidas con número, subir/bajar y ✕ gris (azul al pasar): quitar no es destructivo; campos y listas a 13 px y selects de 36 px; la tarjeta «Descargar ahora» apagada (más de 31 días) dice su motivo en el `Tooltip` común.
> - **Centro:** Reporte (30 %) · Formato · Estado · Periodo · Tamaño · Solicitado (con «Caduca …» debajo, 11 px) · Acciones; acciones con `BotonIcono` y tooltip (Descargar y Reintentar `acento`, Cancelar y Quitar `secundario`); fila con fondo tenue al pasar. El nombre es el `titulo` del servidor (plantilla, o reporte y filtro principal), sin periodo.
> - **Duplicados:** con una plantilla elegida el pedido lleva `plantillaId`. Ante el 409 `REPORTE_YA_LISTO` (`ejecucionRepetida`), `AvisoEnLinea` info «Ya tiene este reporte listo» bajo el panel 3 con [Descargar] [Generar de nuevo] (`repetir`) [Cerrar]; un cambio de configuración lo oculta. Los errores de las descargas `Blob` se leen como JSON (`conCuerpoLeido`) para mostrar el mensaje del servidor.

## 6. Reglas invariables de interfaz

> **DESIGN SYSTEM DE EJECUCIÓN (2026-11-26; reemplaza el «sistema de diseño propio» del 2026-11-14 y la
> decisión del 2026-11-06 de conservar el modo oscuro).** Plan `transporte-backend/docs/PLAN-design-system-ejecucion.md`,
> contrato `docs/design-system-ejecucion.md`, **referencia vigente `sigoc-cco/docs/SIGOC_Design_System_v4.html` (desde el 2026-12-11, plan `transporte-backend/docs/PLAN-design-system-v4.md`: `SearchSelect` único —simple, múltiple y dependiente—, `TimePicker` 12/24 h, `JornadaStatusPanel` + `ChipPendientes`, `DevolverModal`, `ProgressSummary` + `BulkEditModal`; horario de operativo «08H00 a 16H30» en todo el sistema, también Planificar y Órdenes; Jornada y Matriz paginadas de 25 filas sin partir un registro agrupado, `utils/paginarSecciones.util.ts`; avisos de la Matriz en el panel de estado; sin «…» en chips, tarjetas y KPI)**, referencia anterior `sigoc-cco/docs/SIGOC_Design_System_v3.html` (la carga sigue por operativos de la semana, `nivelCarga` de la API), referencias anteriores `sigoc-cco/docs/SIGOC_Design_System_Ejecucion.html` y
> `SIGOC_Diseno_Ejecucion.html`, inventario `sigoc-cco/docs/inventario_diseno.md`. Todo SIGOC se ve igual que Ejecución.
>
> | Pieza | Dónde y cómo |
> |---|---|
> | Tema | `src/index.css`: el tema daisyUI `light` de la sección 21, TAL CUAL. **Solo tema claro** (D1): no hay tema oscuro, ni `ThemeProvider`, ni interruptor en el perfil; `index.html` fija `data-theme="light"` |
> | Tokens | `src/styles/foundation/design-tokens.css`: el `:root` de la sección 21 tal cual (`--app-muted`, `--app-line`, radios, alturas, sombras, `--app-toast-top`…) y los complementarios de SIGOC |
> | Escala | `@theme` de `index.css`: `rounded-field` .5 · `rounded-control` .85 · `rounded-card` 1 · `rounded-modal` 1.05 · `rounded-kpi` 1.25 · `rounded-panel` 1.5 rem · `rounded-badge`; `shadow-card/pop/panel`; `h-ctl-sm` 2 · `h-ctl-md` 2.5 · `h-ctl-modal` 2.6875 · `h-ctl-filter` 1.85 rem; familias tenues (`bg-exito-fondo`…) solo para fondos de tarjetas y celdas. **Ningún texto bajo 12 px** |
> | Componentes | **Solo `src/components/ui`** (nombres del mapa de la sección 22): AppShell/Topbar, HeaderPage, KpiCard, Button/ButtonLink/ModalButton, Field/Input/Select/Textarea/Checkbox/Radio/Toggle/TimePicker, MultiSelect, NumberStepper, Tabs, SegmentedControl, Badge, StatusBadge (diccionario único `ui/estados.ts`), ChipPlazo, Tooltip, DataPanel, Table (TanStack) y TableShell, Pagination, RowActions, MenuFila, BulkBar, EmptyState, Skeleton, Alert, ToastContainer, NotificationsPopover, Modal, ConfirmDialog, Drawer, Card, Popover, Dropdown, StepBar. Los componentes viejos de `common/` (Boton, MensajeModal, DrawerLateral, PanelTabla, Paginacion, AccionesFila, EncabezadoPagina, AvisoEnLinea, Insignia, Pestanas, TarjetaIndicador…) **se retiraron** |
> | Prohibido en páginas y features | hex, `rgb()`, `text-[..]`, `rounded-[..]`, `shadow-[..]`, `tracking-[..]`, `h-/w-[NNpx]`, colores en corchetes y `style` de presentación. Lo hace cumplir la regla `reglasDeEstilo` de `eslint.config.js` (errores). Si falta algo, se extiende el componente de `ui/` |
> | Excepciones (D8) | el color que manda el servidor (franja y chip del formulario, `style` con valor calculado) y la geometría calculada (barras en %, línea de tiempo, franja de 24 h) |
> | Horas | toda hora que se MUESTRA en 12 h: `formatHora12`, `rangoHora12`, `horarioEn12` (`utils/horario.util.ts`). Lo que se envía al servidor sigue en «HH:MM»; los textos guardados (mensaje de ventana) y los documentos del servidor conservan «08H00» (D2, D12) |
> | Toasts | arriba a la derecha (72 px), tarjeta blanca con borde izquierdo de color, 3 s; errores 5 s; como mucho 3 (D3). `toast.*` y `mensaje.*` no cambiaron de API |
> | Paginación | « ‹ › », campo «Página», «de N», tamaño 10/25/50 y «Mostrando X–Y de Z» (D4). **Siempre completa**, aunque haya una sola página (botones deshabilitados, 2026-11-27) |
> | Filtros (2026-11-27) | `ui/FilterBar`: buscador SIEMPRE en la cabecera del panel (`DataPanel buscador`); segmentado, `FiltroSelect` (200–260 px) y chips en UNA fila; «Limpiar filtros» a la derecha. Un solo contador por pestaña |
> | KPI y cajones (2026-11-27) | `KpiCard` siempre blanca, todas con «›»; la atención va en el color del icono. `Drawer` con la cabecera del modal: `kicker` (sin él, el nombre de la pantalla del menú), subtítulo en una línea; pie con Cancelar rojo y principal azul |
> | Tablas completas (2026-11-27) | Se ve toda la información, sin efectos: `table-layout: auto` al ancho del panel, sin scroll horizontal, sin columnas fijas, sin «…», `line-clamp` ni popovers. Celdas en varias líneas (`overflow-wrap: break-word`, arriba); solo no saltan el identificador, el horario (dos líneas) y las acciones (`ds-sin-salto`, grilla 2 × 2). Datos agrupados con `ui/Celda.tsx` (Operativo, Personal con «Tel.», Lugar, Transporte); `COLUMNA_UNIDA` dice qué columna va dentro de otra. Una fila por operativo (la patrulla y el registro por zonas, una por código). Matrices: `TableShell matriz`. Lo vigila `pruebas-visuales/tablas-completas.spec.ts`. Plan `transporte-backend/docs/PLAN-tablas-completas.md` (reemplaza a `PLAN-tablas-sin-desbordes.md`) |
> | Carga y alertas (2026-11-27) | Carga del personal en semáforo: baja success · media warning · alta error; desde el 2026-11-30 el nivel es el `nivelCarga` de la API (operativos de la semana, `claseDeNivelCarga`) y la equidad solo de respaldo (`utils/cargaPersonal.util.ts`, `ui/CargaRing`, `cuadro/PersonaConCarga`, `estados.ts`; plan `transporte-backend/docs/PLAN-carga-circular.md`, que reemplazó el «nunca error» de la mañana). La DAF conserva `BadgeCarga`/`TONO_CARGA`. `Alert` no tiene variante gris. El rojo es solo para Cancelar y Eliminar. Plan `transporte-backend/docs/PLAN-ajustes-design-system.md` |
> | Barra superior | navy de 60 px con la marca, «Conectado» (según la sesión, D9), campana y avatar; **sin migas** (D10) |
> | Errores | páginas 404 (`/home` desconocida), 403 (sin permiso) y 500 (`LimiteDeError`) en `pages/errores/` |
> | PDF de la Matriz | no se tocó (D11) |
> | Capturas y test visual | Playwright (`playwright.config.ts`, `pruebas-visuales/`), con el Chrome de la máquina contra el contenedor local; la sesión la firma el contenedor `transporte-app`. `npx playwright test` compara cada ruta con `pruebas-visuales/aprobadas/`; `--update-snapshots` aprueba; `CAPTURAS_DIR=<carpeta>` solo guarda |
>
> **Catálogo vivo:** `/dev/design-system` (`pages/DesignSystemPage.tsx` + `pages/design-system/Seccion*.tsx`), solo con
> `import.meta.env.DEV`. axe lo revisa en `pruebas/accesibilidad.spec.tsx`. El contraste lo calcula `styles/contraste.spec.ts`
> y la escala la vigilan `styles/escalaDiseno.spec.ts` y `styles/tipografia.spec.tsx`.
>
> **La fuente es la del
> sistema en los dos proyectos**: ninguno carga Montserrat. Para comparar con Ejecución hay un clon de
> solo lectura y un arnés de capturas con Playwright fuera de los repositorios (ver el informe de la
> alineación). El detalle de clases vive en `docs/FASE5-diseno-interfaz.md` §2.2.
>
> **Antes (2026-09-14) el estándar era `instruccion-frontend`**, del mismo sistema de diseño AMC:
> esquinas `rounded-3xl`, tablas con `table-zebra`, botones de color planos y los mensajes
> `MensajeModal` (theme-aware; `MarcoModal` se retiró el 2026-10-16). Ejecución lo reemplaza como
> referencia visual.

1. **No se introducen clases CSS nuevas fuera del inventario** de `docs/FASE5-diseno-interfaz.md`
   §2.2. Desde el 2026-11-06 el inventario se amplía, sin más trámite, con las clases corporativas
   de `ejecucion-frontend` que ya traen las hojas compartidas (`app-data-table*`, `app-section-*`,
   `app-shell-*`…), porque el aspecto lo dicta Ejecución; cualquier otra clase nueva se avisa antes.

   > **Texto y contraste (2026-10-08): `docs/estilos.md`.** Cuatro utilidades —`text-app-strong`,
   > `text-app-label`, `text-app-muted`, `text-app-disabled`— y ningún gris suelto: el lint marca
   > `text-base-content/NN`, `opacity-NN` sobre texto y `text-gray-*`/`text-slate-*` como error.
2. **Los colores del tema de daisyUI en `src/index.css` son los de `ejecucion-frontend`**, valor por
   valor en claro y en oscuro (autorizado por el negocio el 2026-11-06; ese día se igualaron el texto
   sobre el naranja, #2d1605, y el error en oscuro, #cb1f03). Se tocan solo para seguir a Ejecución.
   Los tokens propios de Transporte (traslados, notas, cajón, turnos, tooltip, detalle, insignias)
   viven en `foundation/design-tokens.css`, derivados de esa paleta y con su contraste medido.
3. **Los colores de banner los entrega el backend.** El frontend no los define ni los interpreta.
   Única excepción, y es de legibilidad: el **color del texto sobre el banner** se elige entre blanco
   y negro por luminancia (`banner.util.ts`), porque `colorAcento` sigue llevando relleno (PV-25).
4. **Las pantallas se montan según el PERMISO** (RBAC, 2026-09-16), no se ocultan controles. Un
   perfil no autorizado no tiene el componente en memoria.

   > Antes se gateaba por rol quemado (`rolUser`, `allowedRoles`, `roles`). Ahora la sesión trae
   > `user.permisos: string[]` (de `GET /auth/session`) y se gatea por permiso atómico
   > (`modulo:accion`): `RutaProtegida` recibe `permisosPermitidos`, `routes.tsx` declara
   > `permisos` por pantalla, `navigation.ts` declara `requiredPermissions`, y el filtro del menú
   > (`MenuDropdownParts`) y `InicioSegunRol` comparan contra `user.permisos`. Basta tener UNO
   > (intersección). El hook `usePermiso('...')` / `tienePermiso` decide dentro de una pantalla
   > (p. ej. `AdminVentanasPage` muestra «Ventanas de carga» solo con `ventanas:administrar`).
   >
   > **El servidor sigue siendo la autoridad** (`PermisosGuard`): esto solo evita ofrecer lo que
   > daría 403. **Ruta y menú deben declarar los MISMOS permisos** —`rolesDeAdministracion.spec`
   > lo fija—, o quien ve la entrada y la abre rebota. Los **nombres** de rol siguen viniendo del
   > servidor (`useCatalogoRoles` → `GET /administracion/roles`).
   >
   > **Sigue por rol, a propósito** (es lógica de dominio, no de acceso): la ventana de carga
   > (`useVentanaCarga`, `ROLES_DE_CARGA`/`ROLES_DE_TRANSPORTE`), el aviso de personal pendiente y
   > el acceso a operativo por fila (`accesoOperativo.util`, contra `creado_por_rol`).
   >
   > **La matriz rol↔permiso se administra en «Permisos por rol»** (`administracion/permisos`,
   > `AdminPermisosPage`, permiso `permisos:administrar`): marcar/desmarcar y guardar cambia el
   > acceso sin desplegar. Las pruebas de gating derivan los permisos de los roles con
   > `pruebas/permisos.ts` (espejo de la semilla del servidor).
5. **Los campos calculados no son campos.** Número de semana, identificador y fecha se muestran
   como `badge badge-ghost badge-sm`, nunca como `input` deshabilitado.
6. **Ninguna información depende solo del color.** En un sistema llamado *cuadro de colores*
   esto exige atención deliberada: toda señal cromática lleva equivalente textual.
7. **Los mensajes de error del servidor se muestran tal cual.** Están redactados para el
   funcionario; no los reescribas ni los reemplaces por textos genéricos. **Desde el 2026-10-16
   pasan por `traductorErrores`** (regla 19), que CONSERVA ese texto como mensaje y solo le pone
   un título; los textos técnicos (estado HTTP, código, seguimiento, el `message` de axios o de
   pdf.js) van al detalle colapsable, nunca como mensaje principal. Lo único que se sustituye es lo
   que el servidor no redactó para nadie: un 500 sin código de negocio, un tiempo agotado, sin red.
8. **Peticiones solo por `httpClient`.**

    Y una consecuencia nueva desde el 2026-08-19: **el nginx de la imagen sirve una
    Content-Security-Policy estricta**, con `script-src 'self'` y `connect-src 'self'`.

    - **No agregues recursos externos** —ni una fuente de Google, ni un script de CDN, ni una
      imagen remota— sin declararlos en `nginx.conf`. Si no, el navegador los descarta **sin
      error visible en la interfaz**: el aviso sale en la consola. Hoy todo es local: la fuente es la del
      sistema (no se carga Montserrat, aunque el manual de marca la nombre).
    - **No llames a otro origen desde el navegador.** En Docker la API va por el proxy del
      mismo origen; `connect-src 'self'` lo respalda. Esto es deliberado: aunque alguien
      lograra ejecutar código, no podría enviar los datos del cuadro fuera.
    - `dangerouslySetInnerHTML`, `innerHTML` y `eval` **no aparecen en este proyecto**, y la
      CSP es la red por si un día aparecen. Los mensajes del servidor se muestran tal cual
      (regla 7) y es seguro **porque React escapa**, no por casualidad.
9. **La DAF escribe exactamente dos campos** de un operativo: conductor y placa (RN-40). Desde el
   2026-10-08 P-03 ya no tiene un formulario del operativo: asigna por TRAMOS (`POST
   /transporte/tramos/asignar`, conductor y vehículo) desde el cajón de candidatos, y no hay ningún
   control para el resto de campos. La garantía de los dos campos vive en el servidor
   (`ActualizarTransporteDto`, regla 3 de su `CLAUDE.md`), y en el frontend la vigila la prueba
   «RN-40 · la DAF solo escribe conductor y placa» de `planificar/planificarDia.spec.tsx`: el
   cajón no tiene ningún control de captura y el envío solo lleva identificación + conductor y
   vehículo. Si agregas un campo, caerá, y debe.
10. **Órdenes de servicio: solo la Dirección y un formato por departamento (2026-10-27).** Quién entra lo
    dice `config/ordenesServicio.ts` (`ROLES_QUE_EMITEN_ORDENES`, espejo del servidor): lo leen la ruta y el
    menú, que la oculta a los demás. «Editar plantilla» tiene tres pestañas (DMIT · Instrucción / DMIP · Unidad
    de Operativos / DMIP · Inspecciones Técnicas y Generales), cada una con sus datos generales, tabla de
    control, apartados y versión; cambiar de pestaña con cambios pregunta «¿Descartar cambios?». La orden sale
    con el formato del ÁREA de la persona; la tarjeta dice «Formato: <departamento>» bajo el número y el cajón
    del documento lo repite en su subtítulo. Quien no tiene formato no recibe orden y la emisión lo avisa
    (`textoSinFormato`, `utils/ordenes.util.ts`).

    **Las órdenes de un operativo van en UN cajón (2026-11-09), `ordenes/CajonOrdenesOperativo.tsx`.**
    «Ver órdenes de X» (o «Revisar y emitir») ya no pinta un panel bajo la tabla.
    - **Lista:** título «Órdenes de <identificador corto>», subtítulo «<formulario> · N órdenes vigentes», tarjetas de `VistaPreviaOrden` y pie [Cerrar] [Emitir órdenes (N) | Reemitir órdenes].
    - **Documento:** «Ver documento» REEMPLAZA la vista en el mismo cajón `lg`: «Orden de servicio · <funcionario>», «← Órdenes», «‹ Orden i de N ›», `DocumentoOrden` (PDF de `hooks/useDocumentoOrden.tsx`) y pie [Imprimir] [Cerrar] [Descargar PDF].
    - **Teclado:** Escape desde el documento vuelve a la lista (`alEscape` de `DrawerLateral`); la X y el velo cierran.
    - **Fila:** queda resaltada mientras el cajón está abierto.

    `VisorPdfMemorando` se retiró.

    **Firma electrónica del Director (2026-11-10).** En el cajón de órdenes, cada tarjeta dice «✓ Firmada
    por <titular> · <fecha>» o «Pendiente de firma», y el pie suma [Firmar órdenes (N)] (vigentes, propias y
    sin firmar; `ordenesPorFirmar` y `motivoParaNoFirmar` de `utils/ordenes.util.ts`), apagado con el motivo
    de `GET /ordenes-servicio/firma/estado` si el Director no tiene firma activa en Auth. `ModalFirmarOrdenes`
    pide la clave UNA vez por lote (`type="password"`, `autoComplete="off"`, no se guarda); un rechazo de Auth
    («Contraseña incorrecta») deja el mismo modal en error. Al terminar se releen las órdenes y el visor trae el
    PDF firmado (`useDocumentoOrden` incluye `firma.firmadaEn` en su clave). Contrato:
    `transporte-backend/docs/CONTRATO-firma-electronica.md`.

    **Plantilla configurable (2026-11-11).** «Editar plantilla» suma la sección Encabezado («Mostrar PARA y
    ASUNTO»), el interruptor «Imprimir tabla de control» (apagada, sus campos quedan deshabilitados con el motivo y
    conservan su valor), «Columnas que se imprimen» del Apartado Cuarto (orden fijo, mínimo una, aviso de 7,5 pt con
    más de 7, IDS repetido con [Quitarla de abajo]), el dato «Funcionarios del operativo» (`{{funcionarios}}` = el
    funcionario de la orden, RN-49) con el aviso de «Verificar apartado 4», la vista previa Marcadores / Ejemplo, un
    punto naranja en la pestaña con cambios (`marca` de `Pestanas`), Guardar apagado sin cambios, Cancelar que descarta
    la pestaña y la confirmación «¿Guardar la Versión N+1?» con la lista de cambios. Reglas puras en
    `utils/plantillaOrden.util.ts`. Contrato: `transporte-backend/docs/CONTRATO-plantilla-orden-configurable.md`.

    **Firma en lote (2026-11-11; reemplaza a «Firmar todas»).** [Firmar pendientes (N)] en la cabecera de

    **Modal único «Firmar órdenes» (2026-11-23, plan `transporte-backend/docs/PLAN-firmar-ordenes-modal.md`; reemplaza lo anterior donde choca).** `ordenes/FirmarOrdenesModal.tsx`, sobre `MarcoModalAprobacion` (620 px lote, 540 una; `ancho`), reemplaza a `ModalFirmarLote`, `CajonAvanceFirma` y `ModalFirmarOrdenes`. Lo abren «Firmar pendientes (N)» y «Firmar órdenes (N)» del cajón (que recibe `pendientesFirma`, `fecha` y `firmante`). Los dos firman por el lote (`firmarLote` + `avanceLoteFirma` cada 1,5 s). Lote: tarjetas órdenes · departamentos · sin transporte, lista por departamento con encabezado fijo y plegable, «⚠ Sin transporte», aviso del lote; una: tarjeta con número, Funcionario/Horario/Conductor/Placa (lo que falta en naranja), aviso sin transporte con «Asignar transporte primero» solo con `transporte:asignar` y «Ver documento» en el pie. Firmante, clave con 🔒, «Mostrar/Ocultar», foco y Enter; el 400 del servidor bajo el campo. Firmando: barra, estados por fila, sin ✕/Escape/velo (`bloqueado` ya no muestra el aspa). Resultado: «X de N órdenes firmadas» con las fallidas primero y «↻ Reintentar N» (`DocumentoService.reintentarLote`, solo esas) o «✉ Enviar por correo (N)» (abre `ModalEnviarCorreo` con esas, cuando la página las relee). Al cerrar con firmas, la página relee tabla y contadores. Se retiraron «Firmar solo las completas», `useFirmaOrdenes.firmar`, `enLotes`, `MAXIMO_POR_PEDIDO`, `DocumentoService.firmarOrdenes` y `ResultadoFirma`. Reglas puras en `utils/firmaOrdenes.util.ts`. Pruebas: `ordenes/firmarOrdenesModal.spec.tsx` y `ordenes/ordenes.spec.tsx`.
    «Operativos de la jornada», siempre visible: con N = 0, `aria-disabled` y «No hay órdenes pendientes de firma».
    Las pendientes salen de `GET /ordenes-servicio/firma/pendientes`. Columna de casillas (todas marcadas por
    omisión) y filtro «Pendientes de firma». `ModalFirmarLote` agrupa por formato, avisa las sin transporte
    ([Firmar solo las completas (Y)] / [Firmar todas (N)]) y pide la clave una vez; `CajonAvanceFirma` pide el
    avance cada 1,5 s («7 de 12», estado por orden, resumen, [Reintentar fallidas], [Ver documento] →
    `CajonOrdenesOperativo` con `codigoInicial`). El cajón conserva [Firmar órdenes (N)] (`hooks/useFirmaOrdenes.ts`).

    **Envío por correo (2026-11-12).** [Enviar por correo (N)] junto a «Firmar pendientes» (N = firmadas aún no
    entregadas; apagado sin firmadas o sin servicio, con su motivo) y [Enviar por correo] en el pie del cajón.
    `ModalEnviarCorreo`: los correos de la ficha de cada funcionario como casillas (el institucional de las no
    entregadas, marcado), el último envío, aviso «Modo de prueba» si el servidor simula, envío en tandas de 10 y el
    resultado por orden con [Reintentar las no enviadas]. El servicio responde «en cola», no «entregado»: los textos dicen
    «En cola de envío». Reglas puras en `utils/correoOrdenes.util.ts`. Contrato:
    `transporte-backend/docs/CONTRATO-envio-correo-ordenes.md`.

    **La orden de servicio tiene cuatro campos** (INV-24, RN-50): horario, funcionario, conductor y
    placa. Se pintan en un solo componente, `components/ordenes/CamposDeLaOrden.tsx`, para que haya
    un único sitio que vigilar. No le agregues ninguno: se decide con el Product Owner y se amplía
    primero en el servidor, que es donde el dato se construye y se guarda.
11. **El operativo adicional es la única escritura que ignora la ventana de carga.** Desde el
    2026-08-20. Se dispone por urgencia el mismo día en que se ejecuta, cuando la carga del
    departamento ya cerró, y por eso en P-02 el botón «Adicional» sigue habilitado con la ventana
    cerrada mientras «Editar» y «Retirar» no. Son **dos varas distintas** —`bloqueado` frente a
    `bloqueadoParaAdicional`— y unificarlas no rompería nada visible: cerraría una puerta que el
    negocio pidió abrir. La excepción es **solo horaria**: el cuadro cerrado sí lo bloquea, un
    adicional no engendra adicionales, y el servidor deja constancia en la auditoría de si la
    ventana estaba abierta. Ver RN-61 a RN-64.

    > **Y solo lo admite el formulario que tiene prefijo para ellos.** RN-61, precisado el
    > 2026-08-24: eran **dos** —`OCAPMO` del **2 · PMO** y, **desde el 2026-09-08**, el
    > **8 · INSPECCIONES** con `IGA`/`ITA`—. En el 8 el prefijo (ordinario `IG`/`IT`,
    > adicional `IGA`/`ITA`) lo decide el **área del personal**: General → `IG`/`IGA`,
    > Técnico → `IT`/`ITA`. Las «A» de `ICA` y `OCA` —DMIT— siguen **ordinarias**, y
    > confundirlas es fácil. El servidor siempre lo hizo cumplir; P-05 y P-02 ofrecían el
    > botón en los nueve y fallaban en los que no lo admiten. Viaja como `admiteAdicionales`
    > en **dos** contratos —el de operativo y el de sección de matriz—, porque las dos
    > pantallas leen de sitios distintos. **Es un `UPDATE` sobre `t_formulario_prefijo`, no
    > un despliegue.**

    > Y no se confunda con `OPCION_ADICIONALES` de `valoresOperativo.util.ts`, que es otra cosa por
    > completo: la captura libre de un punto o un tipo de control (RN-20).

    > **Y se captura en UN SOLO CAJÓN, en las dos pantallas que lo ofrecen (2026-10-08).**
    > `components/cuadro/DrawerOperativo.tsx` en modo `"adicional"` —`DrawerLateral` con `ancho="lg"`— lo
    > usan Órdenes de servicio (que antes lo insertaba encima de la tabla y la empujaba) y Mis
    > operativos. Cuerpo por secciones (Personal y horario · Lugar · Control · Transporte y
    > observaciones, las cuatro tarjetas de `FormOperativo` en `modo="adicional"`), pie fijo con «N de M efectivos ·
    > faltan: …», «Registrar adicional» con `aria-disabled` (se ve apagado, pero al pulsarlo lleva
    > al primer error) y confirmación «¿Descartar cambios?» del cajón estándar si hay cambios. Al
    > registrar: aviso breve, recarga y fila resaltada. El botón de la fila es «+ Adicional»; en
    > Órdenes va en la columna Acción, junto a «Ver órdenes».

12. **Las fechas de calendario viajan como texto `AAAA-MM-DD`.** Las columnas `@db.Date` no tienen
    hora ni huso; convertirlas a `Date` en Quito —UTC−5— las desplaza un día. Compara cadenas: en
    ese formato el orden alfabético es el cronológico. `DateInput` de `FormikField` **sí** convierte
    a `Date`, así que no lo uses para ellas.

13. **Los iconos entran por un solo sitio y son de un solo estilo.** Añadida el 2026-08-24. El
    estilo de marca lo fija la skill `diseno-sigoc` —manual *Nueva Imagen 2025*—, que pide
    minimalismo, cajas rectas y **ningún hexadecimal escrito a mano**. Un icono es un elemento
    más: entra si dice algo.

    | Regla | Qué significa |
    |---|---|
    | **Un único importador** | `components/common/Iconos.tsx` es el **único** archivo que importa de `@fortawesome/*`. Ningún otro, nunca |
    | **Un solo juego: `free-solid`** | Un trazo y un peso. `free-brands` y `free-regular` están declarados en `package.json` y **no se importan en ninguna parte** |
    | **El nombre es un tipo, no una cadena** | El mapa se declara `Record<NombreIcono, IconDefinition>` y el componente recibe `NombreIcono`. Una errata la dice el compilador, no la pantalla |
    | **El icono acompaña, nunca sustituye** | Regla 6. Todo icono va con su texto, o con el nombre accesible del control que lo contiene |
    | **No le pases `aria-label`** | FontAwesome pone `aria-hidden="true"` y `role="img"` por su cuenta. Pasar `aria-label` lo vuelve **anunciable** y el lector de pantalla repite lo que ya dijo el botón |
    | **Sin color ni tamaño propios** | Hereda `currentColor` y el tamaño del texto. Nada de `size="2x"` ni `text-primary` sobre el icono: el color lo pone el control, desde las variables del tema |
    | **Un icono repetido no informa** | Si la misma figura sirve para doce entradas distintas, no está diciendo nada. O cada una lleva la suya, o no lleva ninguna |
    | **Nombres del Cuadro de Colores** | `retirar`, `adicional`, `matriz`. No `expediente`, `dictamen` ni `providencia`: eso es Instrucción, y el aviso de la cabecera de este archivo también alcanza al mapa de iconos |

    > **Cumplido el 2026-09-03.** Hasta esa fecha el código no cumplía y había dos defectos
    > visibles: `iconoMap` **no tenía `temaClaro` ni `temaOscuro`**, de modo que el interruptor
    > de tema del panel de perfil **pintaba signos de interrogación**; y **dieciséis de las
    > dieciocho** entradas del menú compartían `documentacion` (`faFolderOpen`). De los 29
    > nombres del mapa, **22 eran residuo de Instrucción**.
    >
    > Ahora el mapa declara **26 nombres y el proyecto usa 26**: dieciocho de navegación, una
    > por entrada y todas distintas; tres de acción; dos de tema; dos del armazón; y el
    > respaldo. `nombre` es `NombreIcono` —derivado de las claves del propio mapa— y
    > `navigation.ts` declara su `icon` con ese mismo tipo, así que **la errata la dice el
    > compilador**. Lo que el tipo no puede decir —que dos entradas repitan figura— lo fija
    > `iconos.spec.tsx`, que recorre la navegación de verdad.
    >
    > **Un nombre que llega del servidor se comprobaba con `esNombreIcono`**, retirado el
    > 2026-10-15 junto con la tabla genérica (`components/tabla/`), su único usuario: hoy ningún
    > icono llega del servidor. Si vuelve a hacer falta, se comprueba con un guardián de tipo, no
    > con `as`, y lo que no está en el mapa cae en el respaldo.

14. **El registro de operativo se percibe corto, o no se usa.** Añadida el 2026-08-26, del
    rediseño de P-01. La meta declarada es registrar un operativo en dos o tres minutos, y quien lo
    hace es un operador de central **decenas de veces al día**: se optimiza para repetición y
    teclado, no para primera visita. Hoy la pantalla obliga a desplazarse hasta el botón porque el
    formulario convive con la fecha de la jornada, dos avisos y la tabla de la sesión.

    | Regla | Qué significa |
    |---|---|
    | **Tres grupos, no una sábana** | Los campos van agrupados y rotulados con `app-section-heading`: `01 · DATOS DEL OPERATIVO`, `02 · PERSONAL ASIGNADO`, `03 · COORDINACIÓN`. Son subtítulos: **no** abren un `<h1>` nuevo |
    | **La etiqueta del formulario se acorta, el número no** | El nombre completo va en `title`; la etiqueta visible se recorta. Las nueve etiquetas largas empujan el ancho y en tablet parten los tabs en dos filas. El número **siempre** se pinta: es el equivalente textual del banner (regla 6) |
    | **Un selector de formulario, no una rejilla (2026-10-16, R10)** | `SelectorFormulario` vive en la barra azul «FORMULARIO» (la fecha de la jornada pasó al encabezado de la página, a la derecha, con la plantilla visual del 2026-10-24): caja blanca con punto de color, «N. NOMBRE», «N hoy» (`GET /operativos/conteo?fecha=`, `OperativoService.conteo`) y ▾. Al abrir: buscador por número, nombre o código sin tildes (`combobox` sobre un `listbox`, ↓/↑/Enter/Escape), grupos por departamento dueño («DMIP · Unidad de Operativos», «DMIP · Inspecciones Técnicas y Generales», «DMIT · Instrucción»), «N hoy» y ✓; «Sin formularios con ese texto.». Solo `ESCRITURA` y `COMPARTIDO` (con «Aporta personal»; sin `onAportar`, apagado). **RECIENTES** al lado: los tres últimos usados sin el actual («N · CÓDIGO»), en `localStorage` por usuario y SOLO con ids (única excepción a «nada en disco»: no son datos personales). Debajo de la barra, una **línea de ayuda** con lo que declara el formulario (condicionante nocturno, vehículo siempre requerido, transporte sugerido; `lineaDeAyuda`). Reglas puras en `utils/selectorFormulario.util.ts`. Cambiar de formulario (lista o recientes) **no pregunta ni descarta**: aparta la captura bajo su formulario (regla 15) |
    | **Para elegir personal se usa `SelectorTokens`** | No se escribe otro selector. Es el caso que lo originó: se asignan **más de 30** efectivos y con lista plana no hay señal de lo ya elegido. Buscador por **apellido, unidad o cargo** —no solo apellido—, filtros por área con su conteo y, desde el 2026-10-01, candidatos en una **grilla de 2 columnas (2×3, 6/pág)** con TARJETAS donde **solo el botón «+ Agregar» es clicable** (no la tarjeta), orden sugeridos→menor carga→alfabético, pestañas de unidad solo si hay más de una, y el botón de lista «**Completar con N de menor carga**» (se retiró «Asignar visibles» y la pista «↵ asigna el primer elegible»; el modo de tarjeta-botón clicable completo solo lo conserva P-13, que usa `SelectorPersonal` directo). **Desde el 2026-10-16 (bloque 3 del rediseño del registro)** la tarjeta «Personal y horario» —alta, edición y adicional— es: cabecera con «Ver reparto de carga» en la línea del título (lo pinta `FormOperativo` en el `accion` de `SeccionDrawer`; el selector lo recibe con `verReparto`/`onCambiarVerReparto`), «N de M efectivos» (ámbar sin nadie, verde con gente, rojo con «· agregue al menos una persona» tras intentar; icono + texto) y «Horario del operativo *» (desde el 2026-10-31; antes «Horario por defecto»): inicio y fin con la lista de :00/:30, lo hereda quien se agrega y se puede cambiar por persona; arranca con el de la primera persona (`turnoDePrimera`), al editar con el más común (`horarioMasComun`) y en el aporte llega fijo del operativo; cambiarlo pregunta «¿Aplicar el nuevo horario?» a quienes tenían el anterior. No viaja al servidor. Con él cada disponible dice «Ocupado 08H00–16H30» (ámbar) o «Se cruza 18H00–22H00» (rojo; la tarjeta queda blanca con borde rojo suave, `--app-msg-error-fg` al 35 %: la señal es la etiqueta), las dos con el icono de información y `cursor-pointer` porque abren el globito «Ese día ya está en:» (`operativosDelDia` de `GET /personal/elegible`, sin el registro que se edita: `excluirRegistro`; de un formulario ajeno solo el horario, «otro departamento», RN-48). El cruce lo decide `seCruzan` (`horario.util.ts`, espejo de RN-28); quien se cruza va al final, no es «Sugerido», «Completar» lo salta y el modal de carga alta no lo propone (`sugerenciasDeMenorCarga` con el horario; sin nadie, solo «Agregar igual» y «Cancelar»); el subtítulo dice «libres primero · luego ocupados sin cruce · al final los que se cruzan» con la leyenda de las dos etiquetas; elegido, lleva «⚠ Se cruza con OCF-001 (…). Cambie el horario o quítelo.» y el pie dice «Revise los horarios · N persona(s) se cruzan con otro operativo» y apaga Registrar o Guardar cambios (`EstadoEnvio.cruces`, `motivoCruces`). Sin horario: «Ingrese el horario del operativo para ver quién está libre»; franja **SELECCIONADOS** punteada con cada persona, su horario en línea y su «✕» (el motivo de un horario mal escrito, «Termina al día siguiente» si cruza la medianoche y el rechazo del servidor para esa persona —`detalles.funcionarioId`, `funcionarioDelRechazo`— van debajo de ella; vale en el alta y en los cajones de edición y adicional de P-01 y P-02, que reciben `idPersonaRechazada`); «Completar con N de menor carga» con **N = hasta 4** (`cuantosCompletar`); DISPONIBLES solo con quien puede salir, **8 por página** (4×2), tarjeta con el nombre en una línea (`truncate` + `title`) y «Cargo · N op. esta semana»; y «▸ No disponibles (N)» plegado al final, con el motivo en ámbar y «+ Agregar» apagado con el motivo. «Cupo completo» solo con un cupo real (`cupo`): hoy ningún operativo declara un número exigido de efectivos, así que M son los candidatos. Se retiró el «Cambiar turno» de la lista compacta |
    | **La bandeja de asignados tiene alto acotado** | Con desplazamiento propio. Treinta asignados no estiran la página; ese estiramiento es el defecto que se está corrigiendo |
    | **El horario del operativo desapareció; se captura POR PERSONA, con los campos de hora inline** | Desde el 2026-09-08 (RN-66). **El operativo ya no tiene campo de horario en el registro**: cada persona lleva el suyo. **Desde el 2026-10-01 el bloque de personal del ALTA comparte la presentación del cajón de P-02**: AGREGADOS en una columna y DISPONIBLES en una **grilla de 2 columnas (2×3, 6/pág)** con tarjetas (solo el botón «+ Agregar» clicable), filtros en pestañas (`role="tablist"`, solo con más de una unidad), botón «Completar con N de menor carga», contador único y nota de borrador; se retiraron «Asignar visibles» y «↵ asigna el primer elegible», **PERO el horario sigue capturándose POR PERSONA con los dos campos de hora SIEMPRE VISIBLES inline** (regla 14, no detrás de «Cambiar turno»): lo gobierna `horarioInline` de `SelectorPersonal` (`FormOperativo` lo pone en sus tres modos). Cada asignado lleva dos **campos de hora ESCRIBIBLES** —inicio y fin— (`input input-bordered input-sm` + un `<datalist>` compartido con las horas 00:00–23:30 de `horasSeleccionables()`, desde el 2026-09-21): se teclea la hora («14» sugiere 14:00/14:30) o se elige de la lista, y es **OBLIGATORIO**: el vacío es el `placeholder` («Inicio…»/«Fin…»), no «heredar». El `:00/:30` lo garantiza la lista y lo revalida el servidor (RN-07). `FormOperativo.validate` rechaza el envío mientras alguna persona no tenga las dos horas. **Default-from-first**: al agregar a alguien su turno arranca copiando el de la **primera** persona asignada (`turnoDePrimera`), editable; la primera arranca vacía y hay que llenarla. Viaja en `CrearOperativo.personal` (`{ funcionarioId, horaInicio, horaFin }`); **no** se envía `horaInicio/horaFin` del operativo. El **servidor deriva la ventana del operativo** de las personas (`RangoHorario.envolvente`) y lo hace nocturno si **alguna** persona lo es; devuelve la ventana **efectiva** en `PersonaAsignada`. La lista de elegibles se pide **sin horario** (área+ausencia); el cruce lo valida el servidor por persona. El **adicional funciona igual** (por persona): hereda a su equipo en cuanto llegan los elegibles —sin horario, se dispara solo—, y a cada heredado se le fija su horario abajo. La **edición SÍ ofrece horario por persona desde el 2026-09-09**: la bandeja de corrección muestra los mismos dos campos de hora escribibles por persona (con su turno ya lleno) y cambiarlo es un `PATCH /operativos/:id/personal/:funcionarioId` **inmediato** —como asignar o retirar en edición—; el servidor **re-deriva la ventana del operativo** (envolvente) de los turnos y revalida el descanso/cruce de esa persona. `FormOperativo` ya no tiene un «modo clásico» de horario único |
    | **Quien no puede ser convocado se muestra, no se oculta** | Deshabilitado y **con su motivo en palabras** —sin ficha, ausencia, tope de salidas pesadas (RN-25), descanso tras patrulla (RN-24)—. Ocultarlo produce la misma sorpresa que `ficha: null` produjo en P-07 |
    | **Los campos calculados van como distintivo** | `badge badge-ghost badge-sm`, nunca un `input` deshabilitado (regla 5): la semana, el identificador y la fecha (`CamposCalculados`). Desde RN-66 el operativo **ya no tiene horario propio**, así que **no hay distintivo de duración ni de cruce de medianoche** en su formulario; el horario y su cruce viven por persona |
    | **El estado del envío se lee sin color** | **Desde el 2026-10-16 (R7) el pie del alta es `BarraPie`**, al final del bloque, con [Limpiar] y [Registrar operativo]; **en la página va en su tono CLARO** (ajustes visuales del mismo día: blanco, `border-t border-base-200`, sin borde blanco en los botones; el cajón sigue azul). Nombra lo que falta DESDE QUE SE ABRE, en gris —«Falta: personal, zonal, punto de encuentro, institución, tipo de control»—; tras intentar registrar, lo mismo en rojo (`--app-msg-error-fg`), con el campo inválido con borde rojo (y la tarjeta del personal en `border-error` si es lo que falta); completo, «Listo para registrar · N efectivos · <transporte>» en verde (`--app-msg-exito-fg`). Siempre en `role="status"`. «Limpiar» con algo capturado pregunta «¿Limpiar el formulario?» (`MensajeModal` peligro). La lista sale de `utils/politicasOperativo.util.ts` (`nombresQueFaltan`, `estadoPieAlta`), la misma que usa el pie del cajón |
    | **«Cantidad de operativos» genera N operativos por persona, con la misma hora general** | Desde el 2026-09-09. En el ALTA, cada persona lleva un contador «Cantidad de operativos» (columna en el bloque de Personal, con el stepper `[− n +]`; por defecto 1, máx. 50): el servidor crea N operativos independientes por persona, **todos con SU MISMA hora general**. **Desde el 2026-09-14 el horario ya NO se segmenta en tramos** —el negocio pidió una sola hora ini/fin para los N—. Lo enciende el flag **`cantidadPorPersona`** del catálogo (hoy solo el 8), que es **distinto de `variosPorPersona`** (el *split* por persona —un operativo por persona— que también tiene el 5, para que cada área lleve su código, pero SIN ofrecer cantidad). Viaja en `CrearOperativo.personal[].cantidad` (solo si >1) y con N>1 la página **relee** el listado. No se ofrece en edición ni en el adicional. El servidor compone los operativos (`componerOperativosDelRegistro`): el navegador no es el control |
    | **Los N operativos idénticos del 8 se AGRUPAN en las listas** | Desde el 2026-09-14. En las cuatro tablas —registro (P-01), mis operativos (P-02), matriz (P-04) y jornada (P-13)— las copias del 8 (operativos consecutivos de UNA persona, idénticos salvo el identificador) se pintan como **un bloque**: el **identificador** —y, donde existe, la **acción** (editar/retirar)— baja a la fila de cada operativo, y **todo lo demás se fusiona** en una celda que abarca el grupo (`rowSpan`), con el personal mostrando **«Nombre (n)»**. Lo decide `agrupacionForm8.util.ts` (`agruparConsecutivos`) comparando TODOS los campos que se fusionan, así la celda combinada nunca miente; **no cablea ningún número de formulario** —solo el 8 produce copias idénticas de una persona—. Si dos difieren en algo (otro conductor, otro punto), quedan en grupos distintos. Además, la celda fusionada va **centrada** (`align-middle text-center`), como una celda combinada de Excel; el identificador y la acción, por fila, siguen arriba a la izquierda |
    | **En el form 8, al EDITAR no se toca el personal** | Desde el 2026-09-14. Los N operativos del 8 tienen su identificador **ya generado** (uno por operativo, no modificable), así que corregir uno solo cambia **zonal, punto de encuentro, instituciones y tipo de control**; agregar/retirar/editar personal (y su horario y cantidad) queda **bloqueado**. Lo enciende `personalBloqueado` de `FormOperativo` —deshabilita solo el bloque de personal, no el resto—, que la página activa cuando `enEdicion` y el formulario tiene `cantidadPorPersona` (hoy solo el 8). Es UI: el servidor no lo fuerza |
    | **Las observaciones son NOTAS independientes, no un campo de texto** | **Desde el 2026-10-16 una sola pieza, `ObservacionesOperativo`, en el alta y en el cajón** (sustituye a `CapturadorNotas` y al `textarea` simple que el alta tuvo unas horas, R8): se teclea una nota y se **Agrega** (botón o Enter), y cada nota de la sesión —aún no guardada— muestra «Autor · dd/mm/aaaa HHhMM» (Quito) y se **corrige en línea** («Editar»: Enter guarda, Mayús+Enter salta de línea, Escape cancela, una a la vez, vacía no se guarda; no se marca «editada» porque aún no se guardó) o se **quita** (✕). Lo escrito sin «Agregar» (`notaPendiente`, viaja en el borrador con `observacionesHoras`, ninguno se envía) **se suma solo al registrar o guardar** (`conNotaPendiente`, `utils/notasOperativo.util.ts`) y el aviso de éxito lo dice («Se agregó también la nota que estaba escrita.»; en el alta y en «Guardar cambios» de los cajones de P-01 y P-02; el adicional la suma igual pero su aviso no lo menciona). Es solo interfaz: lo que viaja no cambia. Desde el 2026-09-09 (bitácora append-only): al registrar viajan en `CrearOperativo.observaciones` (`string[]`). Cada nota se guarda como una fila propia (`t_operativo_observacion`) con su autor (rol) y fecha. En **corrección** las ya escritas se muestran en **solo lectura** (no se editan ni se borran) y solo se **agregan** nuevas, que viajan en `observacionesNuevas`. La **matriz** las pinta separadas, una por renglón. **En las tablas de P-01 y P-02 (2026-10-19)** la celda «Observaciones» es `NotasObservacion` (`common/`, desde el 2026-10-19 la MISMA pieza de la Jornada y la Matriz, plan «notas-jornada-matriz»): una tarjeta ámbar por nota (`app-nota`, «Autor · dd/mm HHhMM» de Quito debajo, fecha completa en el tooltip) y la solicitud de compartir como tarjeta azul aparte (`app-nota-compartida`, «↗ Comparte con <ID>»: si ese operativo está en la tabla lleva a su fila —a su página, centrada con `scrollIntoView` y con el destello `app-fila-destello` de 1,5 s, `useDestelloDeFila`—; si no, abre su detalle); de la más reciente a la más antigua, como mucho dos con «+ N notas más» / «Ver menos», y «—» sin notas. Vienen del campo `notas` del servidor (`CONTRATO-notas-operativo.md`); el filtro busca en todas, incluido el identificador compartido. **P-02 lleva la columna desde esa fecha.** **Jornada del Día y Matriz** (2026-10-19) pintan las mismas tarjetas con `fila.notas` (`NotasDeFila` + `ProveedorNotas`; sin `notas`, los textos de `observaciones`): la compartida lleva a la fila de X si está en la tabla y, si no, no se pulsa y dice «No está en esta vista» (esas pantallas no tienen cajón de detalle). En la Jornada, una compartida hacia un formulario que el rol no ve llega del servidor SIN identificador ni `operativoRelacionadoId` (RN-48) y no se pulsa. La fusión de las copias del 8 sigue comparando solo los textos (`observaciones`). Cada fila de las cuatro tablas lleva su ancla `data-operativo-id`. Columna de ~220 px (`app-columna-notas`). La columna **Formulario** de P-02 es compacta: punto de su color + «N · CÓDIGO», con el nombre en el tooltip, y se filtra por número, código o nombre. Solo clases del inventario (regla 1) |
    | **Compartir unidad: la sugerencia del grupo «Transporte» (2026-10-19)** | Con fecha, un punto del catálogo, una zonal, el horario del personal y un transporte DAF, `SugerenciaCompartirUnidad` pregunta (`useCoincidenciasTransporte`: 400 ms de espera, cancela la anterior, silenciosa si falla) `GET /operativos/coincidencias-transporte` con la ventana = envolvente del personal (`envolventeDeHorarios`, espejo del servidor). Solo devuelve operativos del PROPIO ámbito (RN-48), y del personal solo el nombre. Con coincidencia: `AvisoEnLinea` info «Se detectó la solicitud X (personal) registrada para el mismo punto y horario. ¿Desea solicitar esta movilización en la misma unidad?» y **UN solo check** «Solicitar compartir unidad con X» («Solicitar usar la misma unidad que X» si no viajan juntos; `rotuloCompartir`). Sin marcar, decide la DAF. Apagado y con el motivo ESCRITO si el servidor dice incompatible o si está marcado el macrooperativo («Un vehículo exclusivo no se comparte.»). **Desde el 2026-10-19 (a pedido del usuario) no hay «Propios medios», «Vehículo exclusivo» ni «Dejar que decida la DAF» en la sugerencia**: repetían «Transporte requerido» y el check del macrooperativo; y la justificación del exclusivo se retiró (opción A: el formulario ya no la pide ni la envía; la de un operativo que la trae de antes no se toca). No bloquea registrar. Si la coincidencia elegida desaparece, la solicitud se limpia y se dice. Viaja `compartirConOperativoId` (`camposCompartirParaEnvio`; al editar, solo si cambió); al editar, `avisos: ['COMPARTIR_RETIRADO']` sale como aviso breve de advertencia. La tabla de P-01/P-02 lleva la insignia «Comparte con X» o «Vehículo exclusivo» en la columna **Observaciones**, junto a las notas (no en Transporte; 2026-10-19, a pedido del usuario). Se llama «compartir unidad», nunca «adicional». No en el adicional ni en la corrección de una patrulla |
    | **Los errores aparecen al primer envío, no antes** | Y el foco va al primer campo inválido. Esquema en `config/validationSchemas.ts` |
    | **El personal asignado SÍ es obligatorio** | Desde el 2026-09-02, y es lo que `FASE5` §7 pedía desde el diseño: «al menos una persona · al enviar · `alert alert-error` sobre el bloque». Esta misma tabla afirmaba lo contrario, y lo construido seguía a la tabla, no al wireframe. **No se valida en Yup**: el personal no es un campo de Formik —vive en la página, y al editar en el propio operativo—, así que lo comprueba `validate` de `<Formik>`, que sí lo alcanza. En modo aporte no aplica: allí no hay botón de guardar |

    > **Un solo formulario: `FormOperativo` (2026-10-16, plan «registro-operativo-rediseno»).** `FormularioOperativo` y sus siete banderas (`enCajon`, `seccionado`, `selectoresFlotantes`, `horarioInline`, `ocultarAcciones`, `bandejaSinTope`…) pasaron a **una prop `modo`**: `"alta"` (P-01, con su pie), `"edicion"` y `"adicional"` (el cajón, que lleva el pie con `idForm` + `onEstadoEnvio`). En el cajón, cuatro tarjetas `SeccionDrawer` —Personal y horario · Lugar · Control · Transporte y observaciones—. **En la página (`variante="pagina"`, por omisión en el alta; ajustes visuales del 2026-10-16)** solo «Personal y horario» es tarjeta: la columna derecha va **sin recuadros ni títulos** —Zonales + Punto · Instituciones + Tipo de control · Transporte + macrooperativo · Observaciones—, cada grupo un `role="group"` con nombre y un filete `border-t border-base-200` (14 px arriba) entre ellos (`SeccionDrawer abierta separada`); a dos columnas desde `lg` (~55/45). Mismos campos y mismo orden en los dos: lo fija `formOperativo.spec.tsx`. El «otro tipo» va **dentro del combobox** de Tipo de control como ficha «OTRO ·» (uno solo: el servidor guarda un texto); `CampoOtroTipo` se retiró. Al quitar la zonal del punto elegido, el punto se limpia. El transporte sugerido va marcado «(sugerido)». **«Requiere vehículo exclusivo (macrooperativo)» solo se ofrece con «Completo» (2026-10-19, a pedido del negocio)**: en Solo dejar, Solo retirar, Dejar y retirar o Propios medios no se muestra y se desmarca al cambiar de tipo; se envía con `macroSegunTipo` (`utils/tipoTransporte.util.ts`, espejo del servidor, que lo guarda en `false` con cualquier otro tipo). **Los seis tipos en todos los formularios (2026-11-10):** el 2026-11-09 los formularios `NO_APLICA` (1 FIJOS, 3 LIMPIA, 9 CBQ) solo ofrecían Propios medios y Vehículo de otra institución; el negocio pidió retirarlo y el selector y «Formularios del cuadro» vuelven a ofrecer los seis en todos. La DAF sigue sin asignar conductor en esos formularios (INV-13 del servidor). Las reglas puras viven en `utils/politicasOperativo.util.ts` y `utils/tipoTransporte.util.ts`; el cruce de horario, el descanso y el cupo siguen siendo del servidor.

    > **Y el pie de acción fijo sigue siendo un punto abierto, con excepciones decididas.** `sticky bottom-0`
    > entró al inventario de `docs/FASE5-diseno-interfaz.md` §2.2 el 2026-10-24 para la barra del
    > guardado único de «Ventanas y parámetros › Parámetros» (`BarraCambiosParametros`, por decisión del
    > usuario) y el 2026-11-27 para el pie del paso 2 de «Planificar el día» (`DataPanel pieFijo` →
    > `ds-panel-pie-fijo`, plan `PLAN-planificar-paso2-vista-dividida.md` D4, también por decisión del usuario). Para todo lo demás la regla 1 sigue sin admitir excepciones por comodidad: **el pie va al
    > final del panel** y el avance se muestra solo con el distintivo. Otra ampliación se decide, no se supone.

    > **Reordenar el pie no unifica las dos varas.** `bloqueado` y `bloqueadoParaAdicional` siguen
    > separadas (regla 11): al mover los botones es tentador dejar una sola condición, y eso
    > cerraría la puerta que el negocio pidió abrir para `OCAPMO`.


    > **Y la EDICIÓN usa ese mismo cajón (2026-10-08).** `DrawerOperativo` tiene `modo`:
    > `"adicional"` (Órdenes, Mis operativos), `"editar"` (Mis operativos y Registro: título «Editar
    > operativo», «Guardar cambios», personal DIFERIDO) y `"personal"` (aporte y «Agregar Personal»
    > de la patrulla). **El aporte se confirma con «Guardar cambios» desde el 2026-10-28:**
    > - agregar, «Completar con N», quitar y cambiar horas solo tocan el borrador, y quien se agregó lleva «Nuevo»;
    > - el pie dice «Sin cambios pendientes» (Guardar apagado), «N cambios sin guardar · +X persona(s) · −Y persona(s) · Z horario(s)» o «Revise los horarios» (apagado). Lo calculan las reglas puras de `utils/borradorPersonal.util.ts`;
    > - Guardar envía el conjunto final en una llamada, `OperativoService.guardarPersonal` → `PUT /operativos/:id/personal/lote`, todo o nada;
    > - si el servidor rechaza a alguien, el motivo va bajo esa persona (`detalles.funcionarioId`) y el borrador queda;
    > - con éxito, toast «Personal guardado: N personas en <identificador>», el cajón se cierra y la tabla se relee;
    > - cerrar con cambios pregunta «¿Descartar cambios?»; con la ventana o el cuadro cerrados, Guardar se apaga con su motivo y el `AvisoVentanaCerrada`.
    >
    > **Desde el 2026-10-29 también la patrulla 5/6, y en un solo lugar.** `hooks/useBorradorAporte.ts` lleva el borrador, el pie y el guardado de TODAS las variantes; lo usan `CajonAportePersonal` (Mis operativos y Registro, sobre `DrawerOperativo` «personal», que ya exige `borrador`) y `PanelPersonalJornada`:
    > - en la patrulla (`esAporteDePatrulla`: `esLote` y `esPatrulla`) el borrador es la persona de cada código del registro (`personalDelRegistro`); una persona nueva dice «Nuevo código <prefijo>… al guardar» (`prefijosPorArea` de catálogos) y Guardar envía el registro entero al mismo `…/personal/lote`, que crea, retira y ajusta códigos;
    > - el título es «Personal del operativo» (2026-10-31; antes «Personal de patrulla») con los códigos del registro unidos con « · » en el subtítulo, nunca el `grupoRegistro`; el aviso, «Personal guardado: N personas en la patrulla A · B»;
    > - quien aporta ve a la gente del dueño con «Del dueño del formulario · lectura» (`puedeTocarPersona`, RF-063) y solo candidatos de Instrucción; agrega con el rol que elige el servidor (`rolQueAgrega`);
    > - el texto superior es «Su departamento aporta personal a este operativo. El resto de los datos los mantiene el departamento dueño del formulario y llega en lectura.»; «Se guarda al instante» se retiró (`SelectorPersonal` ya no tiene `guardadoInmediato`: `conGuardarCambios`; `RepartoCarga` ya no tiene el modo «inmediato»; `personalInmediato` salió de toda la cadena);
    > - la Jornada usa la misma lista compacta, con el horario de cada persona, y monta un solo cajón: el hook se inicia con `iniciar` cuando llega el operativo.
    >
    > Mismo ancho, secciones, pie con
    > su estado, confirmación de descarte («¿Descartar cambios?», regla 18), foco y error del servidor
    > sobre el pie. **Con la ventana o el cuadro cerrados la fila ofrece «Ver»** (el detalle); «Eliminar» se
    > apaga. Si se cierran con la edición abierta, «Guardar cambios» queda apagado con su motivo. **Todo cambio espera a «Guardar cambios» (2026-10-24):** el personal del Form 4 (patrulla SIN grupo, un
    > operativo suelto) ya no se guarda al instante. **Desde el 2026-10-31 tampoco la patrulla CON grupo propia (Form 5/6):** su «Editar» abre
    > `CajonEditarPatrulla` (`DrawerOperativo` en «editar», «Editar operativo», los códigos en el subtítulo, nunca el grupo) con el personal en
    > el borrador de `useBorradorAporte` —cada persona con su código, «Nuevo código IGECU… al guardar» y «Cambiar por…» (misma área), que CONSERVA
    > el código con `reemplazaA` en el lote—; «Guardar cambios» envía primero el lote y después, si cambiaron, los datos comunes (`editarPatrulla`).
    > `RosterPatrulla` se retiró. El aporte (modo «personal») va al borrador desde el 2026-10-28 (la patrulla, 2026-10-29). **Consultar es solo mirar (2026-10-27):** «Ver» y
    > «Ver detalle» abren `DetalleOperativoLectura` (`DrawerLateral` `md`, modo lectura), NO el formulario de
    > edición: Personal y horario (nombre, cargo, teléfono, horario y el trámite solo si lo tiene), Lugar,
    > Control, Transporte (requerido, conductor y placa o «Sin asignar»; «—» con propios medios u otra institución;
    > estado) y Observaciones (`NotasObservacion` o «Sin observaciones»), en pares rótulo/valor, «—» en lo vacío y el
    > horario con `horarioLegible` («08H00 a 16H30»). **Ficha (2026-10-28):** cuerpo gris y una tarjeta blanca por
    > sección con icono (tokens `--app-detalle-*`, prop `claseCuerpo`); arriba, un resumen de tres tarjetas (Horario ·
    > Lugar · Personal: «N personas», «N códigos de patrulla» o «1 código»); el aviso «Transporte pendiente: la DAF
    > todavía no asigna conductor ni vehículo.» solo si hace falta vehículo de la DAF y no hay conductor; cada persona
    > con avatar de iniciales (primer nombre + primer apellido), «☎ teléfono» y el horario a la derecha; «Lugar y
    > control» en 2×2; el estado junto al título de Transporte y «Sin asignar» en ámbar; el pie «Registrado por
    > **<nombre>**» con la fecha debajo. **Patrulla:** la página pasa `grupo` (los códigos del mismo
    > `grupoRegistro` de su lista); el título es «Detalle del operativo» (2026-10-31; antes «Detalle de patrulla»), debajo todos los identificadores con « · »
    > (nunca el UUID), y el personal de todos los códigos, cada persona con su identificador; pie «Registrado por
    > <nombre> · <fecha y hora>» (`registradoPor` del servidor). «Editar» aparece solo si la fila lo ofrecería
    > (propia, ventana y cuadro abiertos) y abre el cajón de edición. `DrawerOperativo` ya no tiene
    > `soloLectura`. Si el operativo tiene transporte
    > asignado y el borrador cambia un turno o las zonales, avisa «Este cambio puede dejar el
    > transporte pendiente de reasignación por la DAF». Se retiraron `DrawerEdicionOperativo` y los
    > `DrawerLateral` sueltos de Registro. La Jornada del Día edita el operativo desde el 2026-11-16 con el mismo cajón
    > (`EditarOperativoDrawer`, ver la regla 15). Las dos varas `bloqueado` / `bloqueadoParaAdicional`
    > siguen separadas.
    >
    > **Una persona y un tipo de personal (2026-10-28, el 8).** Lo deciden dos datos del formulario
    > (`elegirUnaArea` y `maxPersonas = 1` en catálogos), no su número. `FormOperativo` arma
    > `tipoUnico` y `SelectorPersonal` (lista compacta) cambia así:
    > - antes de la lista, «1 · Tipo de personal *» en tarjetas de radio, sin «Todas», con «N disponibles · identificador IG-» (`prefijosPorArea`);
    > - hasta elegir, solo «Elija el tipo de personal para ver los disponibles»; después, la lista, el buscador y «No disponibles» muestran solo ese tipo;
    > - sin pestañas ni «Completar con N de menor carga»; el contador dice «1 persona»;
    > - con alguien elegido, las demás dicen «Reemplazar»: `conPersonaReemplazada` conserva horario, cantidad y quién asignó;
    > - cambiar el tipo con alguien elegido pide `MensajeModal` «¿Cambiar a <tipo>? Se quitará a <nombre>.» [Cancelar] [Cambiar];
    > - al editar, el tipo queda fijo (la persona registrada; el identificador ya lleva su prefijo). El borrador con una baja y un alta se guarda con `reemplazarPersonal` (`reemplazoDelBorrador`), y el personal de un lote del 8 (cantidad > 1) sigue bloqueado.
    >
    > **Personal por área, sin «Todas» (2026-11-04).** Lo deciden las áreas del catálogo (`areasAdmitidas` y `esPatrulla` de `GET /formularios/:codigo/catalogos`), nunca el número: con Inspector General **y** Técnico admitidos —hoy el 5, el 6 y el 10 de prueba—, `personalPorArea` (`utils/personalPorArea.util.ts`) arma la prop `porArea` de `SelectorPersonal`. La usan `FormOperativo` (alta, Editar operativo, adicional, aporte y patrulla) y `PanelPersonalJornada`:
    > - una pestaña por área con «(N)», General primero y activa al abrir; otra área admitida con candidatos (Instrucción en el 6) lleva la suya. Sin «Todas»;
    > - la lista, «Buscar en <área>…», la paginación, «No disponibles» y «Completar con N» solo del área activa;
    > - cada seleccionado lleva su área bajo el nombre y, en la patrulla, «· Nuevo IGECU-… al guardar» (si el cajón ya lo rotula, no se repite);
    > - en la patrulla, con alguien elegido, el área de inspección sin nadie lleva punto ámbar y «Falta» en su pestaña, «· falta Inspector Técnico» en el contador y «Falta: Inspector Técnico · puede registrar igual» en el pie (`conFaltaDeComposicion`). **No bloquea**: el servidor tampoco (PV-29), y no se reclama Instrucción, que aporta el DMIT;
    > - quien solo tiene un área entre sus candidatos (el DMIT que aporta) no ve pestañas. El 8 sigue con `tipoUnico`, que manda sobre esto, y los formularios sin esas dos áreas no cambian.
    >
    > **Registro por zonas (2026-10-28, el 8).** Lo decide `cantidadPorZona` del catálogo. La columna derecha cambia Zonales, Punto, Instituciones y Tipo de control por **«3 · Zonas»** (`BloqueZonas`, reglas en `utils/registroPorZonas.util.ts`):
    > - sin persona: «Elija primero el tipo de personal y la persona.»;
    > - una tarjeta por zona con Zonal, Punto de encuentro, Cantidad (− n +), Instituciones y Tipo de control; en la cabecera, «Zona N», los números de vista previa («IG-030 a IG-042», de `GET /operativos/proximo-identificador`) y quitar la zona;
    > - al elegir la persona, la Zona 1 toma su zonal del Maestro (y su punto si es el único) con «✓ Su zonal (del Maestro) · principal para transporte». Si no está, la principal es la Zona 1 con «Principal para transporte»;
    > - «Agregar zona» copia instituciones y tipo de control de la anterior. Una zonal ya usada se ve deshabilitada;
    > - el resumen dice «Se generarán N identificadores: La Delicia 13 (IG-030 a IG-042) · Calderón 1 (IG-043).». Debajo va «Transporte requerido · común a todo el operativo» con «La DAF lo ve como un solo operativo…», y después las observaciones;
    > - el pie dice «Listo para registrar · 1 persona · <transporte> · N zonas · M identificadores» o lo que falta («Zona 2: tipo de control»). Registrar queda apagado mientras falte algo;
    > - registra con `OperativoService.registrarPorZonas`. La edición (P-01 y P-02) carga las zonas del registro (`zonasDeLosOperativos`, con `grupo` en `DrawerOperativo`) y guarda el registro completo con `editarPorZonas`.
    >
    > En los listados el registro es un bloque por persona, la principal primero (`ordenarPorPersonaYZona`, `rangoIdentificadores.util.ts`). En «Planificar el día» es una sola solicitud con el rango de identificadores y «También atiende».
    >
    > **En dos niveles con `rowSpan` (2026-10-30/31), igual en la Matriz, la Jornada (un solo componente, `cuadro/GrupoPorZonas.tsx`), Mis operativos y Registro (`GrupoPorZonasOperativos`) y el PDF de la Matriz:** una fila por código con su marca Z1/Z2; lo del operativo —horario, persona «Nombre (N)» con cargo y «16 controles · 2 zonas», teléfono, transporte, conductor con «Prioridad: <zona principal>», estado, notas y acciones— abarca todas las filas; zonal (con «IG-001 a IG-010 · 10 controles» y «Zona principal»), punto, tipo e instituciones abarcan solo las de su zona, y cada zona abre con borde. Todo lo combinado va centrado en vertical. Reglas puras en `zonasDelBloque.util.ts` (`bloquesDeZona`, `esOperativoAgrupado`, `tieneVariasZonas`). **Desde el 2026-11-06 todo registro por zonas es UN operativo, con 1 o N zonas y 1 o N códigos** (`esOperativoAgrupado`): con una sola zona la zona es una celda sobre todos sus códigos con «IG-001 a IG-005 · 5 controles», la persona dice «Nombre (5)» y «5 controles · 1 zona», y las acciones van una vez («Todo el operativo», Eliminar con `DELETE /operativos/registro/:grupoRegistro`); Z1/Z2, el filete entre zonas, «Zona principal» y «Prioridad» solo van con varias (`tieneVariasZonas`). Con UN solo código se lee como una fila normal (sin «(1)», resumen, rango ni rótulo) pero con las acciones del registro. `DetalleOperativoLectura` va por zonas en todo registro por zonas. `agruparConsecutivos` queda para las copias viejas del 8 sin `esZonaPrincipal`. La paginación cuenta cada bloque como UN operativo y nunca lo parte (`grupoOperativos.util.ts`, `paginarPorGrupos`), y el «(N)» cuenta el registro entero (`totalesPorRegistro`).
    >
    > **Las acciones son del registro COMPLETO (2026-10-31):** van una vez, en la celda combinada (`accionesRegistro` de `TablaOperativos`/`PanelOperativos`, con el rótulo «Todo el operativo»). «Editar» abre el cajón con todas sus zonas (`editarPorZonas`); «Ver detalle» abre `DetalleOperativoLectura` con el registro entero —«Detalle del operativo», el rango en el subtítulo (nunca el UUID) y una sección por zona, la principal primero—; «Eliminar» pide «¿Eliminar el operativo completo?» («Se quitarán los N códigos (IG-001 a IG-011) de <persona> en <zonas>…») y retira todos con `OperativoService.retirarRegistro` (`hooks/useRetiroDeRegistro.tsx`), con un aviso que dice si alguno quedó retirado por tener órdenes. En consulta, solo «Ver detalle» (y el adicional según la regla 11); de otro departamento, Editar y Eliminar apagados con su motivo. El adicional nace del primer código de la zona principal: hereda la persona y esa zona, editables. **La patrulla 5/6 sigue la misma regla desde el 2026-10-31:** una celda «Todo el operativo» sobre todos sus códigos con Editar (cajón «Editar operativo»), + Adicional, Ver detalle y Eliminar, que pide «¿Eliminar el operativo completo?» con la lista de códigos y personas, «Incluye N personas aportadas por DMIT · Instrucción» si las hay y la nota «Para quitar a una sola persona, use Editar operativo.», y retira todo con el mismo `DELETE /operativos/registro/:grupoRegistro`. Ya no hay «Eliminar» por persona. Quien solo APORTA (el DMIT) ve «Agregar personal» y Ver detalle, sin Eliminar. El aviso es «Operativo eliminado · N códigos retirados». **En la interfaz se dice «operativo», no «patrulla»** (el nombre del formulario se mantiene): «Editar operativo», «Detalle del operativo», «Personal del operativo», «Operativo actualizado: <códigos>», «Personal guardado: N personas en el operativo <códigos>».
    > **Registro horizontal y configurable (2026-11-24, plan `transporte-backend/docs/PLAN-registro-formulario-configurable.md`, prototipo `docs/Prototipo_Registro_Formularios.html`; reemplaza lo anterior de esta regla donde choca).** El alta en la página (`FormOperativo` con `modo="alta"` y variante página) se arma solo con la matriz `catalogos.configuracion`; ninguna rama mira el número del formulario. Los cajones de edición y adicional conservan sus tarjetas, `SelectorPersonal` y `BloqueZonas` (D5).
    >
    > | Pieza | Qué fija |
    > |---|---|
    > | Disposición | `components/cuadro/registro/RegistroHorizontal.tsx`, dentro del `<Formik>`: fila 1 «1 Horario · 2 Datos del operativo» (Horario · Zonal · Punto · Instituciones · Tipo de control), fila 2 `[1fr \| 360px]` con «3 Personal» y «4 Transporte» + «5 Observaciones», y `BarraAccionesRegistro` fija abajo. Bajo 1300 px la fila 1 va a dos columnas y la 2 a una; bajo 900 px la lista de personal a una. Página de 1840 px como máximo |
    > | Pasos | `EncabezadoPaso`: círculo azul que pasa a ✓ verde. `estadoDePasos` (`utils/registroConfigurable.util.ts`) decide Horario, Datos, Personal y Transporte; la barra los muestra como chips «✓ Paso» o «Datos · falta zonal», que llevan al paso y lo resaltan 1,5 s. **Registrar va con `aria-disabled` en todos los formularios** y, pulsado apagado, lleva al primer pendiente (Horario primero). `sticky bottom-0` es una excepción decidida por el usuario para esta barra |
    > | Horario | `CampoHorario`: inicio y fin con atajos de `horariosFrecuentes`. Se copia a quien se agrega y a quien tenía el anterior. Con conductor nocturno y el horario en la franja (`esHorarioNocturno`, espejo del servidor): «🌙 Franja nocturna · conductor obligatorio» |
    > | Datos | Zonal, instituciones y tipo de control con chips DENTRO del campo y en una línea (`SelectorTokens unaLinea`). OC/IC en el encabezado (`SelectorTipoOperativo variante="encabezado"`); el resto, «Id que se asignará» (`hooks/useIdQueSeAsignara.ts`). Varias zonas: Horario · Tipo de personal (tarjetas radio, `values.tipoPersonal`) · nota, y `TablaZonas` con el Id por zona |
    > | Personal | `PasoPersonal`: bloqueado sin horario (y sin tipo en selección única), seleccionados solo con 1 o más (la hora del chip se corrige con un clic), buscador en todos los grupos, «Completar con N de menor carga», «Ver solo» por puesto y la lista agrupada por puesto en dos columnas con scroll, sin paginar. Ocupado = choca con el horario (atenuado, apagado); no convocable = su motivo (D6). «Sin cargo» si falta. Reglas en `utils/listaPersonal.util.ts` |
    > | Reparto de carga | `DrawerRepartoCarga` (640 px), dentro de `PasoPersonal`: cuatro indicadores, leyenda, los mismos grupos y «Ver solo», y Agregar con la misma lógica del paso. Índice, cuota y nivel del servidor |
    > | Transporte | `PasoTransporte`: chips de la matriz, los no permitidos apagados con su motivo (`SelectorTipoTransporte noPermitidos`) y la regla nocturna (Propios medios y Otra institución apagados, pasa a Completo y se explica) |
    > | Página | Chip de cierre bajo la fecha («⏱ Cierra 13H49 · quedan 2 h 28 min»: azul, naranja ≤ 30, rojo ≤ 10); insignias en la barra; «Recientes» con `nombreCorto`; se retiraron `AvisoVentana` en esta pantalla y la línea `lineaDeAyuda`. «Operativos de este formulario» usa la columna `asignacion` (Pendiente / Asignado / No aplica) |
    > | Administración | «Formularios del cuadro» edita «Transportes permitidos» y «Nombre corto» (`motivoTransporteAdmin`, espejo del 400 del servidor) |
    >
    >
    > **Ajustes contra el prototipo (2026-11-24, plan `transporte-backend/docs/PLAN-registro-ajustes-prototipo.md`, D1-D4).**
    >
    > | Pieza | Qué fija |
    > |---|---|
    > | Transporte inicial | `PasoTransporte` vuelve al `transporteSugerido` de la matriz cuando llega la del formulario que se ve, salvo elección manual (la matriz del formulario anterior lo dejaba en Completo) |
    > | Id | `useIdQueSeAsignara` también por tipo (OC/IC); el encabezado y la barra muestran el mismo |
    > | Cuota por puesto | Cada persona trae la cuota de SU puesto (servidor, ±20 %); `claseDePersona(persona)`, `cuotaDeArea`; encabezados de grupo «· cuota justa X»; en el cajón, indicadores del puesto filtrado o «Por puesto» sin filtro |
    > | Trámite | Con `requiereTramiteInspeccion`: un solo aviso si Inspección no responde y, en cada chip, «Sin trámite ▾» o el código, con su popover (`utils/tramiteInspeccion.util.ts` comparte `rotuloTramite` con `ComboTramiteInspeccion`) |
    > | Chips | `SelectorTokens unaLinea`: 180 px como máximo con «…» y `title`; el texto baja de línea (110 px) |
    > | Textos | «Quitar todos» y «Cambiar a IC» sin subrayado; «Transporte requerido *» sin sugerido ni ⓘ (`etiquetaSimple`); Observaciones sin etiqueta repetida (`sinEtiqueta`) |
    > | Hora de cierre | `formatHora12` (`utils/horario.util.ts`, «1:49 PM», un `Date` en America/Guayaquil) en el chip, «Su ventana cierra a las…», la cuenta atrás de la ventana, la barra de aprobación y «· cierre» de Jornada y Matriz. No en Administración › Ventanas ni en los mensajes del servidor (D3) |    > Pruebas: `components/cuadro/registro/registroHorizontal.spec.tsx` y `utils/registroConfigurable.util.spec.ts`. Las pruebas de lógica compartida con los cajones montan el alta con `variante="drawer"`, que conserva la disposición anterior.

15. **En P-01 «Editar» un operativo propio abre el CAJÓN LATERAL (como P-02), y la tabla trae la
    jornada entera.** Añadida el 2026-09-01 por la tarde; **cambiada el 2026-10-01**: hasta entonces
    «Editar» cargaba el operativo en el formulario de arriba (modo corrección inline). Ahora abre el
    MISMO cajón lateral de Mis operativos (`DrawerOperativo` en modo «editar» desde el 2026-10-08), con el personal
    DIFERIDO —se aplica al «Guardar cambios», no al instante—; el formulario de arriba se queda
    siempre en modo ALTA. La tabla era memoria de la sesión y nacía vacía; ahora trae la jornada del
    formulario desde el servidor.

    > **El cajón es un componente desde el 2026-11-16: `components/cuadro/EditarOperativoDrawer.tsx`.**
    > Salió tal cual de `MisOperativosPage` (borrador de personal diferido, los tres caminos de guardado
    > —zonas, lote, operativo—, el 409 con «Recargar datos», el error sobre el pie, el modal de liberación
    > y los avisos de éxito). Lo montan **Mis operativos** (le pasa el operativo y su grupo) y la **Jornada
    > del Día** (solo el id: el cajón pide `GET /operativos/:id` y, para un registro de varios códigos, los
    > de su `grupoRegistro`). Si el operativo no es `PROPIO`, se abre en lectura con el aviso «Solo el
    > departamento dueño del formulario edita el operativo». **Pendiente:** Registro de operativo
    > (`CuadroRegistroPage`) sigue con su propia copia de `abrirEdicion`; hay que unificarla con este
    > componente.
    >
    > **Editar operativo en la Jornada (2026-11-16).** El ✎ abre el cajón en la misma pantalla, sin ir a
    > Mis operativos. Lo ve **todo departamento**, haya Aprobador o no (contexto `EdicionJornada` de
    > `revisionJornada.ts`, aparte de la aprobación; el Aprobador sigue viendo el 💬). Apagado con su
    > motivo, en este orden: el formulario no es del departamento (`acceso !== "ESCRITURA"`, «Solo el
    > departamento dueño del formulario edita el operativo»), el cuadro cerrado, la ventana cerrada («La
    > ventana de carga está cerrada») y la jornada en revisión o aprobada (`motivoBloqueo` de la
    > aprobación). Mientras está abierto, la URL lleva `?editar=<id>` (con `replace`): el enlace abre el
    > cajón al cargar y, si ese operativo no se puede editar, lo abre en lectura con el aviso y «Guardar
    > cambios» apagado. `editar` no cuenta para la consulta de la campana (`fecha`, `departamento`,
    > `historial`). Al guardar: el aviso con el identificador completo, se cierra, se relee solo la jornada
    > de esa fecha (la tabla no se desmonta: filtro, fecha y desplazamiento se conservan) y la fila —o las
    > de su registro— se centra y se pinta 2 s con `app-fila-editada`. Los errores del servidor quedan
    > dentro del cajón. Pruebas: `components/jornada/editarEnJornada.spec.tsx`.

    | Regla | Qué significa |
    |---|---|
    | **«Editar» un operativo propio abre el cajón lateral, no el formulario de arriba** | `DrawerOperativo` (modo «editar», que monta `PanelEdicionOperativo`) con `personalInmediato={false}`: el personal (alta/baja/turno) se acumula en `enEdicion` y se aplica al «Guardar cambios», en orden bajas→altas→turnos y luego los generales (`editar`). Un fallo por persona (descanso/cruce) detiene el guardado, lo avisa y NO toca los generales; lo ya aplicado queda guardado y el cajón sigue abierto. Es el mismo modelo que Mis operativos (P-02). **El APORTE** (operativo ajeno, DMIT) va en `CajonAportePersonal`, con su propio borrador y «Guardar cambios» (simple desde el 2026-10-28, patrulla desde el 2026-10-29), y la **PATRULLA** propia (5/6) va en su cajón, `CajonEditarPatrulla`, con borrador y «Guardar cambios» (2026-10-31; antes se corregía inline con el roster, al instante) |
    | **El formulario de arriba es siempre el del alta** | Ya no cambia de modo al editar: no tiene ninguna rama de edición desde el 2026-10-31 (la patrulla, la última que se corregía inline, pasó a su cajón). El personal del formulario sale siempre de `personalAgregado` (la captura en memoria); la edición propia tiene su propio personal en el cajón |
    | **Entrar a corregir no pierde la captura** | «LO CAPTURADO NUNCA SE PIERDE» de la cabecera del archivo. El borrador del alta se aparta al abrir la corrección —leyendo `refFormik`— y vuelve al cancelar **y** al guardar, por `enableReinitialize`; el formulario de arriba, al quedarse en alta, lo muestra de vuelta |
    | **`resetForm()` a secas está prohibido en esta pantalla** | Repone `initialValues`, que mientras hay borrador **es el borrador**: al registrar, el formulario se habría rellenado solo con lo que se acababa de enviar. Se le dice a qué se vuelve |
    | **La tabla se pide al servidor, por código** | `GET /operativos?formulario=<codigo>`, nunca filtrando en memoria contra el texto visible: ése es el defecto que dejó la patrulla 6 vacía en agosto, porque su código es `REACN` y su nombre «PATRULLA REACCIÓN NOCTURNA» |
    | **Y por eso no todas sus filas son editables** | El formulario 4 tiene dos departamentos que registran: quien mira verá filas ajenas, y `exigirPropiedad` las rechazaría con 403. Lo decide `accesoOperativo.util.ts`, la misma utilidad que P-02, que **no nombra ningún rol** |
    | **Quien no puede, lo ve apagado y con el motivo** | Regla 6, y el mensaje nombra al departamento al que hay que pedírselo. Ocultar la acción en una fila y no en la de al lado se lee como una avería |
    | **Salir a otra pantalla y volver tampoco pierde la captura** | Añadido el 2026-09-04. React Router **desmonta** P-01 al navegar —a la Jornada del día, por ejemplo—, así que el borrador que ya sobrevivía a «Editar» no sobrevivía a esto: al volver, el formulario nacía vacío. Se conserva en `sessionStorage`, **no `localStorage`**, y es decisión de seguridad: lleva datos personales del personal (RN-34), es por pestaña y se borra al cerrarla; `UserProvider` ya declara que aquí no se persiste nada sensible en disco. Vive en `utils/borradorOperativo.util.ts`, se guarda en cada cambio —`FormOperativo` lo avisa por `onValoresCambian`, y no por `refFormik`, que al desmontar queda a `null`—, y **se retira al cerrar sesión** (`limpiarTodosLosBorradores`, desde `UserProvider`) y **al registrar con éxito**. Solo en alta: una corrección no se persiste, su captura ya está a salvo en `borrador` |
    | **Cada formulario guarda SU captura, y el otro no la ve** | Añadido el 2026-09-10, a petición del negocio: «si cambio de formulario, el otro no debe ver lo que estoy editando». El borrador dejó de ser uno por usuario a ser uno por **(usuario, formulario, FECHA)** —clave `…v6.form.<usuario>.<fecha>.<codigo>` desde el 2026-09-21—; aparte va un **puntero de sesión** (`…v6.ptr.<usuario>`) con la fecha y el último formulario, para reabrir donde iba. Al cambiar de pestaña —o de **fecha de la jornada**— se guarda lo capturado bajo el (formulario, fecha) que se abandona y se carga —o se vacía— lo del que entra; `codigoActivoRef` **y `fechaActivaRef`** son el formulario y el día dueños de lo que hay en memoria y solo se mueven tras guardar, para que `persistirBorrador` nunca escriba bajo la clave equivocada durante el cambio. **Cambiar la fecha de la jornada YA NO borra** (2026-09-21): cada día conserva su captura bajo su clave (RN-66: cada captura queda con su día), así que volver a una fecha la restaura; solo se vacía el listado de operativos y se cierra la corrección abierta. Cambiar de formulario **cambia directo y no pierde nada**: volver al formulario devuelve su captura tal cual —personal con sus horarios, lugar, control, transporte, notas de la lista y lo escrito sin «Agregar»—. El rediseño del 2026-10-16 (R10) llegó a preguntar «¿Cambiar de formulario?» y descartar; **se revirtió el mismo día a pedido del usuario**. Solo «Limpiar» (que pregunta) y registrar con éxito vacían la captura, y solo la del formulario actual |
    | **El «Horario del operativo» es parte de la captura** | Desde el 2026-11-04. Vivía en un `useState` de `SelectorPersonal` que nacía una sola vez, y el horario escrito en un formulario aparecía en el otro. Ahora es `ValoresOperativo.horarioOperativo` (Formik), así que se aparta y se carga con el (formulario, fecha), viaja en el borrador y Limpiar o registrar lo vacían solo en el formulario actual. `SelectorPersonal` lo recibe por `horarioOperativo` / `onCambiarHorarioOperativo` y no guarda copia; el «anterior» de «¿Aplicar el nuevo horario?» se toma al entrar al grupo de horas. Con otra `idCaptura` (`<código>·<fecha>`) vuelve a la primera pestaña de área y suelta la búsqueda, sin `key`. **La clave sigue en `v6`**: el campo es opcional y un borrador anterior abre con el horario vacío (subirla borraría las capturas en curso). En los cajones (edición, adicional) no se persiste: nace con cada apertura, al editar con el más común del personal, y vive en `FormOperativo` fuera de Formik para no contar como «Cambios sin guardar». En el aporte y la Jornada sigue fijo. No viaja al servidor |

16. **Responsivo y móvil-first.** El sistema ya es móvil-first y su especificación es
    `docs/FASE5-diseno-interfaz.md §9`. Los puntos de corte son los del proyecto —`sm/md/lg/xl` de
    Tailwind, **sin agregar ninguno**—: estilos base para móvil y modificadores en orden
    ascendente, con las utilidades responsive **ya inventariadas** en §2.2 (`sm:flex-row`,
    `md:grid-cols-2`, `overflow-x-auto`…). Todo cambio va con clases del inventario (regla 1).

    | Regla | Qué significa |
    |---|---|
    | **Tablas: scroll, no tarjetas** | En móvil las tablas del cuadro conservan `overflow-x-auto` con la columna de identificador visible (§9.4). El **card-view fue rechazado por el PO** y no se introduce. La única pantalla concebida con tarjetas es P-06 |
    | **El armazón ya colapsa** | La barra lateral pasa a **cajón deslizante (drawer)** por debajo de `lg` y la topbar queda `sticky` (§9.2, `MainLayout` + `MenuDropdown`). No se reinventa el patrón |
    | **Área táctil por `<Boton>`, no a mano** | Ningún botón mide menos de 32 px: el mínimo lo dan `<Boton tamano="sm">` (regla 17) e `input-sm`/`select-sm` (§10.6); `btn-xs` no se usa. **Nada de `min-h-[44px]`** ni otros valores arbitrarios fuera del inventario |
    | **Nada de `w-screen`** | `100vw` incluye la barra de scroll y desborda en <375px: se usa `w-full` (con `relative` en el contenedor cuando hay que anclar un absoluto) |
    | **El teclado táctil lo fija el `type`** | En `FormikField`: correo → `EmailInput` (`type=email`), teléfono → `PhoneInput` (`type=tel`), fecha de calendario → **`DateTextInput`** (`type=date` que **conserva la cadena `AAAA-MM-DD`**, regla 12; distinto de `DateInput`, que convierte a `Date`). Pasar `tipo=`/`type=` a `TextInput` **no** surte efecto: se usa el componente dedicado |
    | **El error de Yup envuelve** | `.label` de daisyUI es `nowrap`; el pie de error de `FormikField` lleva `whitespace-normal` + `min-w-0` (§2.2) para que un mensaje largo no desborde un modal angosto |
    | **Los envíos muestran carga uniforme** | Un submit en proceso va `disabled` + `loading loading-spinner loading-sm` (con `aria-hidden`) **junto** al rótulo («Guardando…»/«Registrando…»), patrón de `FormOperativo`. El texto se conserva (regla 6) y el `<span>` vacío no cambia el nombre accesible, así que las pruebas por nombre siguen pasando |

    > **Lo que NO se hace sin decisión del PO (ampliar el inventario, regla 1):** card-view de
    > tablas, bottom-sheets, `min-h-[44px]`, nuevos breakpoints y los botones sólidos
    > `btn-error`/`btn-success` (el manual prohíbe rojo/complementarios como fondo completo,
    > regla 2). **Una sola excepción, decidida el 2026-10-15 (D1 del estándar de botones):** el
    > botón que confirma una acción IRREVERSIBLE va relleno en rojo. **Ampliada el 2026-10-16 (M2 de
    > los mensajes estándar):** TODA confirmación destructiva (`MensajeModal` variante `peligro`:
    > Eliminar, Desactivar, Dar de baja, Retirar, Quitar todos, Descartar) confirma en rojo relleno.
    > El borrado en una fila o un menú es `peligroTexto` (texto rojo y papelera).

17. **Un solo botón: `<Boton>` (`components/common/Boton.tsx`).** Añadida el 2026-10-15, del
    estándar único de botones. Las pantallas eligen VARIANTE y TAMAÑO; las clases de daisyUI se
    escriben solo dentro de `Boton`. No se estiliza un `<button>` a mano en las pantallas.
    **Un enlace que navega** («Ver la Jornada del Día», «Ir a Mis operativos») sigue siendo un
    `<Link>`, con el mismo aspecto, por `BotonEnlace` (`components/common/BotonEnlace.tsx`).

    | Variante | Aspecto | Para qué |
    |---|---|---|
    | `primario` | relleno azul de marca | la acción principal; **una por zona** (página, cajón o modal) |
    | `secundario` | blanco, borde neutro | Editar, Cancelar, Exportar, Corregir |
    | `acento` | borde y texto azul | crear o agregar DENTRO de una fila, tarjeta o sección (+ Adicional, + Punto) |
    | `peligro` | borde y texto rojo | sacar de uso, reversible (Desactivar, Dar de baja, Retirar) |
    | `exito` | borde y texto verde | volver a poner en uso (Activar, Reactivar) |
    | `advertencia` | borde y texto naranja | «Devolver con observaciones» de la aprobación de la jornada (2026-11-12, pedido en el prototipo; daisyUI `btn-outline btn-warning` + `--app-msg-advertencia-fg`) |
    | `advertenciaRelleno` | relleno naranja | confirmar «↩ Devolver» y «↺ Reabrir» en `ModalFlujoAprobacion` (2026-11-19) |
    | `peligroTexto` | sin borde, texto rojo, papelera | el borrado definitivo (mejor dentro del ⋮, siempre confirmado) |
    | `enlace` | texto azul | navegación o acciones menores (Limpiar filtros, Cambiar, Descartar) |
    | `peligroRelleno` | relleno rojo | la acción de toda confirmación destructiva en `MensajeModal` (M2, regla 16) |
| `destructiva` | neutro; rojo al pasar o con el foco | Eliminar, Desactivar, Dar de baja y Retirar en una FILA (sistema de diseño, 2026-11-14) |
    | `fantasma` | sin borde ni fondo | el aspa ✕ de la cabecera del cajón (blanca sobre el azul) |

    | Tamaño | Alto · texto | Dónde |
    |---|---|---|
    | `sm` | 32 px · 13 px | acciones de fila, paginador, dentro de tarjetas |
    | `md` | 36 px · 14 px | barras de herramientas, cabeceras, acciones de página |
    | `lg` | 40 px · 14 px | pie de cajones y modales |

    - **En cabeceras azules** (`enBarraOscura`): `secundario` (blanco) o `primario` con borde claro. Dentro de
      la cabecera y el pie del cajón no hace falta pedirlo: `BarraOscuraContexto` lo aplica solo.
    - **Apagado = `aria-disabled`, nunca `disabled`**, con `motivoDeshabilitado` en el `title`: daisyUI
      le quita el puntero a un `:disabled` y el motivo no se veía. Se ve en su variante al 50 %.
    - **Acciones de fila: `AccionesFila`** — [ver / ✎ Editar] → [acción propia] → [estado] → [eliminar] → [⋮] (destructivas en `destructiva` desde el 2026-11-14), como mucho
      tres visibles, columna «Acciones» a la derecha. Verbos: Desactivar/Activar (catálogos,
      formularios, personal, cuentas), Dar de baja/Reactivar (flota), Retirar (solo Roles de Auth).
    - **`modo="icono" | "texto"` (2026-10-19, plan «acciones-icono-notas»).** Las tablas DENSAS —más de
      ocho columnas— usan `icono`: botones cuadrados de 32 px (icono de 16 px, 4 px entre ellos, clase
      `app-acciones-icono`), sin texto visible, con `aria-label` = acción + registro («Eliminar
      OCPMO-001-20-OCT-2026») y el nombre —o el motivo si está apagado— en el **`<Tooltip>`**
      (`components/common/Tooltip.tsx`, el ÚNICO: arriba, 300 ms con el ratón, al instante con el foco,
      Escape lo cierra, cambia de lado si no cabe, `alinear="fin"` en el último botón, portal y
      `aria-describedby`; token `--app-tooltip-bg`). El resto de tablas, icono + texto (por omisión).
      La pieza reutilizable es `BotonIcono` de `AccionesFila.tsx`.
      **Regla desde el 2026-10-24:** `texto` en las tablas de 6 columnas o menos (Catálogos, Formularios,
      Ventanas y parámetros, Roles de Auth, Cuentas); `icono` solo en las densas (Registro, Mis operativos,
      Jornada del Día, Personal y disponibilidad, Flota y garajes). En los dos modos, el motivo de una acción
      apagada va en el `Tooltip`. **«Eliminar» visible** (`eliminar` de `AccionesFila`): al final, `peligro`
      con papelera, apagado con el motivo del servidor; en Catálogos va así y SIN «⋮» (la zonal: [✎ Editar]
      [+ Punto] [⊘ Desactivar | ↺ Reactivar] [🗑 Eliminar]; puntos, tipos e instituciones: [✎] [⊘ | ↺] [🗑]).
    - **Operativos (P-01 y P-02): `AccionesOperativo`, solo icono y sin «⋮» (2026-10-19).** Cuatro
      casilleros fijos, desde el 2026-11-14 en el orden de todas las tablas: [👁 Ver detalle · secundario]
      [✎ Editar · secundario] [+ Agregar adicional · acento] [🗑 Eliminar · destructiva], columna `w-[9.5rem]`. Fila de CONSULTA (`consulta`: cuadro
      cerrado o ventana vencida): solo «Ver detalle» —y «Agregar adicional» si la ventana está vencida
      pero el cuadro abierto: RN-61 a RN-64, regla 11; NO se unifican `bloqueado` y
      `bloqueadoParaAdicional`—. Formulario sin adicionales: «Agregar adicional» apagado con su motivo.
      Fila de otro departamento: «Editar» apagado con el motivo; quien APORTA ve «Agregar personal»
      (personas). La patrulla lleva «Editar» solo en la cabeza. «Eliminar» confirma con `MensajeModal`
      peligro («Se quitará el operativo y su personal quedará libre. Esta acción no se puede deshacer.»)
      y avisa con `toast` (si el servidor lo retira por tener órdenes, lo dice).
    - **Pie de cajones: el de `DrawerLateral`** (cajón estándar, 2026-10-15; `PieDrawer` se retiró) — [Cancelar] secundario lg + acción primario lg, con
      los estados de la regla 18.
    - **Tablas que se paginan en el navegador: `usePaginaLocal`** (`hooks/usePaginaLocal.ts`) + `Paginacion`,
      de a 10: vuelve a la primera si cambian las filas y salta a la de la fila resaltada.
    - **«+ Nuevo X»** va a la derecha de la barra de su tabla (md); si la tabla no tiene barra —Roles de
      Auth, Cuentas—, en la cabecera azul como `primario enBarraOscura` sm.
    - **Administración migrada (2026-10-15)**: Personal (Editar · 📅 Ausencias · Desactivar/Activar, sin
      ⋮; desde el 2026-11-06 suma 🗑 Eliminar visible al final, apagado con el motivo del servidor), Catálogos (Editar · Desactivar/Activar · ⋮ 🗑 Eliminar con motivo; «+ Agregar zonales», «+ Nuevo
      punto de encuentro», «+ Nuevo tipo de control», «+ Nueva institución»), Formularios (sin ⋮),
      Ventanas, Parámetros («Guardar» secundario apagado «Sin cambios» → primario con cambios,
      «Descartar» solo con cambios, fila resaltada y `useAvisoAlSalir` antes de salir), Roles («+ Nuevo
      rol», Retirar con confirmación de peligro reversible: el rol se reactiva), Cuentas («+ Nueva cuenta», ↺ Activar en la fila con
      `PUT {activo:true}`), Permisos («Sin cambios») y Carga inicial. `BotonEliminarCatalogo` se retiró.
    - **Aviso al salir: `useAvisoAlSalir`**: `beforeunload` y, como la app usa `<BrowserRouter>` (sin
      `useBlocker`), el clic en enlaces internos en fase de captura con `mensaje.confirmar` («¿Salir sin
      guardar?», desde el 2026-10-16; `window.confirm` lo prohíbe el lint). «Atrás» del navegador no
      queda cubierto.
    - **Paginador único: `Paginacion`** (numerado, 10/25/50). **Filtro de estado único:**
      `SelectorSegmentado` en el orden Activos | Inactivos (De baja, Vigentes) | Todos, arrancando en
      Activos.
    - **Transporte · DAF migrado (2026-10-15)**: Planificar el día (pie de cada paso «← Volver»
      secundario lg + «Continuar…» primario lg con su motivo; «Asignar automáticamente» primario md,
      único primario de su tarjeta; en el paso 1 «Confirmar» pasa a secundario; «Asignar conductor» y
      «Asignar» de los candidatos son `acento`; el candidato que no puede tomarlo ya no muestra «No
      disponible»: su «Asignar» queda apagado con el motivo; «Quitar activación» peligro; «Emitir todas»
      primario md con motivo), Turnos del mes (‹ › secundario sm, Exportar/Generar propuesta md con
      motivo, «Publicar mes» primario md, «Copiar mes anterior» secundario, barra de selección sm,
      «Quitar selección» y «Cambiar zona» enlace, modales lg), Mantenimiento (🔧 «Programar» acento +
      «Ver paradas» secundario, semana ‹ › `enBarraOscura`, paginado de a 10, la parada se **Elimina**
      —borra la fila de `t_disponibilidad`— con confirmación irreversible), Flota (ficha del filtro
      enlace, «+ Nuevo X» md, ⌫/Limpiar del patrón) y Traslados («Guardar cambios» con «Sin cambios» /
      «Hay celdas inválidas», ↺ y «Restablecer todo» enlace). El `Stepper` apaga con `aria-disabled`
      y su motivo. **`app-modules-panel-action` se retiró** (27,6 px, translúcido).
    - **Un `<summary>` o un `<a href>` externo con aspecto de botón** usan `clasesBoton(variante,
      tamano)` de `Boton.tsx`: el aspecto sigue escribiéndose en un solo sitio.
    - **El lint lo exige (D6).** `eslint.config.js` rechaza la clase `btn` entera en un `className`
      fuera de `components/common/`, y `common/estandarBotones.spec.ts` recorre el código por si el lint
      no corrió. Los controles de SELECCIÓN —segmentados, pestañas, pastillas de filtro y de fecha,
      letras de turno, fichas de patrón, el contador «[−] n [+]», el selector de formulario— no son
      acciones y se marcan uno por uno con
      `// eslint-disable-next-line no-restricted-syntax -- control de selección, no acción`. La lista
      vive en `docs/FASE5-diseno-interfaz.md` §2.2.

18. **Un solo cajón: `<DrawerLateral>` (`components/common/DrawerLateral.tsx`).** Añadida el 2026-10-15,
    del cajón estándar (plan «drawer-estandar»). **Todo formulario se captura en un cajón** y **todo
    mensaje es `MensajeModal`**: desde el 2026-10-16 no hay `MarcoModal` (se retiró). Una confirmación
    es `MensajeModal` (la baja con motivo lleva su campo dentro) y el error de la acción queda en ese
    mismo modal. El diálogo de candidatos de «Planificar el día» es el cajón `DrawerCandidatos` (`lg`,
    lectura: cada fila actúa sola) y la tarea de taller, `DrawerTareaTaller` (`md`); los dos confirman
    «Quitar asignación» con `MensajeModal` peligro. `common/cajonEstandar.spec.ts` falla si `MarcoModal`
    vuelve a aparecer.

    | Pieza | Qué fija |
    |---|---|
    | **Ancho** | `sm` 480 px, `md` 640 px y `lg` 880 px (`--ancho-cajon-*`, desde el 2026-11-14), según la tarea (ver «Sistema de diseño» arriba); 100 % por debajo de `md` (768 px). No hay otros |
    | **Panel** | Pegado a la derecha, alto completo, `rounded-l-2xl` arriba y abajo con `overflow-hidden` (la curva recorta cabecera, cuerpo y pie), sombra lateral y entrada de 220 ms. El cuerpo es el ÚNICO scroll. Ningún hijo con márgenes negativos, ancho sobre el 100 % ni `w-screen` (lo vigila `cajonEstandar.spec.ts`) |
    | **Cabecera** | **Azul corporativo** (`app-cajon-barra`, `--app-cajon-barra` = `--color-secondary`, igual en los dos temas): `titulo` (20 px, blanco) + `subtitulo` (13 px, claro suave; admite un nodo: identificador en mono, cuadro de color) + aspa `fantasma` de 36 px. **Sin versalita**: el contexto va en el subtítulo. Una `Insignia` del subtítulo se pinta translúcida sola (`BarraOscuraContexto`). `ayuda` opcional al principio del cuerpo |
    | **Cuerpo** | Secciones con `SeccionDrawer` (tarjeta, título de 14 px legible, **sin número**) y campos con `CampoDrawer` (etiqueta, `*` roja, ayuda, error con `aria-describedby`) |
    | **Pie** | **Azul, como la cabecera.** Lo arma el cajón, nunca a mano: [`extraPie` · estado] ··· [`accionesPie`] [Cancelar `secundario lg`, blanco] [`textoGuardar` `primario lg`, borde blanco], con `onGuardar` o `formId`. El estado sale de **`estadoPieDrawer`** (`utils/estadoPieDrawer.util.ts`), igual en todos: edición sin cambios «Sin cambios pendientes» (y Guardar apagado «Sin cambios», `motivoSinCambios`) · edición con cambios «Cambios sin guardar» (ámbar, tono `cambios`) · alta con faltantes «N campos por completar» (claro suave, nunca naranja) · tras intentar «Falta: …» (rojo claro, icono; el foco va al primer campo inválido y su borde se pone rojo) · alta completa «Listo para guardar» (verde claro, check) · «Guardando…». Se admite contexto propio delante («1 efectivo · Sin cambios pendientes»). `motivoGuardar` apaga de verdad; `guardarPendiente` se ve apagado pero valida al pulsar. Apagado sobre el azul: colores fijos sin opacidad (`--app-cajon-deshabilitado-*`) y el motivo en el `title` |
    | **Lectura** | `modo="lectura"`: [Cerrar] y, con `onAccionLectura`, [Listo]. Para consultas y para lo que se guarda al instante (ausencias). El personal de la Jornada lleva [Cancelar] [Guardar cambios] desde el 2026-10-28 |
    | **Descarte** | Con `sucio`, el aspa, Escape, el velo y Cancelar preguntan «¿Descartar cambios?» [Seguir editando] / [Descartar] (rojo relleno). Mientras `guardando`, nada cierra y el cuerpo va `inert` |
    | **Al guardar** | El cajón se cierra, aviso breve (`toast.exito`, `utils/mensaje.ts`) y la fila resaltada. Con «Agregar otro después» (`extraPie`), el formulario se limpia, el cajón sigue abierto y sale el aviso igual. `ModalExito` se retiró |
    | **Instantánea** | La estructura de cada cajón (ancho, cabecera, secciones, campos, pie) está fijada con `pruebas/resumenCajon.ts` en `common/cajonesSnapshots.spec.tsx` (los de una pantalla, en la prueba de su pantalla). Un cambio de forma se mira y se acepta con `-u`, no a ciegas |
    | **Un cajón a la vez** | Las capas son una pila (`usePanelAccesible`): Escape, el tabulador y el velo solo actúan sobre la de arriba. Un flujo que necesita otro cajón lo REEMPLAZA y vuelve al cerrar («Ver paradas» ↔ «Registrar parada»), o lo pinta como vista dentro del mismo («Reparto de carga» en la Jornada). Abrir un segundo cajón avisa en desarrollo (`console.warn`); una confirmación encima sí se apila |

    > `antetitulo`, `marca`, `pie` y los anchos `xl`/`formulario`/`2xl`/`3xl`/`amplio` se retiraron al
    > terminar la migración. Las clases viven en `docs/FASE5-diseno-interfaz.md` §2.2 («Cajón estándar»).

19. **Mensajes estándar: `MensajeModal`, avisos breves y `AvisoEnLinea`.** Añadida el 2026-10-16, del
    plan «mensajes-estandar». Todo lo que se le dice al usuario es una de tres piezas, con las
    mismas cuatro familias de color e icono (`--app-msg-*`, `common/IconoMensaje.tsx`: advertencia,
    error, éxito, info). **No hay `window.alert`/`confirm`/`prompt`** (lint `no-alert` y
    `no-restricted-globals`), ni `alert alert-*` fuera de `components/common/`, ni `MarcoModal`,
    `ModalConfirmacion`, `AvisoEfimero`, `ModalProvider` o `Alert.tsx`: lo vigilan
    `common/mensajesEstandar.spec.ts` y `common/cajonEstandar.spec.ts`.

    | Pieza | Cuándo | Cómo |
    |---|---|---|
    | **`MensajeModal` advertencia** | Confirmar algo con consecuencias NO destructivas (cerrar o reabrir el cuadro, publicar el mes, emitir) | Acción `primario`. Título como pregunta: verbo + objeto («¿Cerrar el cuadro del día?») |
    | **`MensajeModal` peligro** | Toda confirmación destructiva: dar de baja, desactivar, eliminar, retirar, quitar todos, descartar | Icono de advertencia, acción `peligroRelleno` (M2). Foco inicial en el botón SEGURO; Escape y el velo son «Cancelar»; Enter no confirma |
    | **`MensajeModal` error** | Una ACCIÓN del usuario falló o no se permite (409, 403, 422, 500) | [Entendido], o [Cerrar] + [Reintentar] si reintentar puede salir bien. «Ver detalle» con lo técnico |
    | **`MensajeModal` éxito** | Solo los hitos: cuadro cerrado ([Ver órdenes]), órdenes emitidas, mes publicado, permisos guardados, carga inicial terminada | [Aceptar], o [Cerrar] + la acción siguiente |
    | **`MensajeModal` info** | Una explicación sin riesgo | [Entendido] |
    | **Aviso breve (`toast.*`)** | Éxitos rutinarios (guardado, creado, reactivado…), «Guardado con avisos», un error leve | Abajo a la derecha, 4 s, se pausa con el ratón, máximo 3. El error leve lleva «Ver», que abre el `MensajeModal` error. La fila resaltada sigue |
    | **`AvisoEnLinea`** | Lo que vive DENTRO de la página, un formulario o un cajón: contexto (ventana de carga, «Sin rol en Auth central…»), el error de CARGA de una pantalla (con [Reintentar]) y el `errorServidor` de un cajón | `variante` + `titulo`/`accion` opcionales; `rol="alert"` si una advertencia debe interrumpir. `AvisoVentana` y `AvisoVentanaCerrada` lo usan por dentro |

    - **El servicio (`utils/mensaje.ts`)**, sin montar nada a mano: `mensaje.confirmar({variante, titulo,
      mensaje, detalle, textoPrincipal, textoSecundario, onPrincipal})` → `Promise<boolean>`;
      `mensaje.error`/`exito`/`advertencia`/`info`; **`mensaje.errorDe(fallo, {titulo, reintentar})`** para
      el error de una acción; `toast.exito`/`advertencia`/`info`/`error(titulo, {texto, accion, fallo})`. Un solo
      modal a la vez (cola). Lo pinta el único `MensajeHost`, en `AppProviders`.
      `configMensajes.exitoComoModal` cambia todos los avisos de éxito a modal desde un solo sitio.
    - **Declarativo también vale**: una confirmación con estado propio pinta `<MensajeModal abierto …>`.
      Con `onPrincipal` async, el botón dice «Procesando…», todo queda bloqueado y, si falla, **el MISMO
      modal pasa a error**: no se cierra para avisar arriba en la página.
    - **`traductorErrores`** (`utils/traductorErrores.ts`) es el único sitio que pone título a un código
      de negocio del servidor; el mensaje sigue siendo el del servidor (regla 7). Un código desconocido
      de 4xx: «No se pudo completar la acción» + el mensaje del servidor. 500, tiempo agotado o un fallo del
      navegador: el texto genérico, y lo técnico al detalle.
    - **`varianteDeAviso(trato)`** y **`avisoDeFallo(fallo)`** (`errorApi.util.ts`) dan la familia de un
      aviso en línea (el 403 es error, no advertencia). `claseDeAviso` se retiró.
    - **Lo que sigue en línea, a propósito**: el rechazo de UN CAMPO al registrar en P-01 (`avisoGeneral`,
      trato `campo`, junto al formulario que se corrige), el de una persona (bajo su horario), los errores
      dentro de un cajón y los de un campo. Son avisos de formulario (spec §7), no mensajes. **Desde el
      2026-10-16 (R11)** el resto de los rechazos al registrar —ventana, cuadro cerrado, permiso, un 500—
      es `mensaje.errorDe` («No se pudo registrar el operativo», con «Ver detalle»).

---

## 7. Autenticación

**La identidad la resuelve Auth central.** El ingreso ocurre en el portal institucional; este
frontend no tiene formulario de acceso y nunca ve un token.

```
portal de Auth  →  <origen>/auth/callback?code=…  →  POST /auth/session/exchange
                                                     ↓  el backend canjea y emite
                                              cookie HttpOnly que este código no puede leer
```

**El portal compone `/auth/callback` por su cuenta.** En Auth se registra **solo el origen**, y hoy
es `localhost:5180` en el módulo 80. El destino no sale de `subsystems.path`, que no se usa, sino
del primer permiso con `path` ordenado por `order`.

Cuatro piezas, y ninguna guarda credenciales:

| Archivo | Qué hace |
|---|---|
| `services/sesion.service.ts` | Las tres llamadas: canje, sesión y cierre. Contra **nuestro** backend, nunca contra Auth |
| `pages/AuthCallbackPage.tsx` | Ruta pública `/auth/callback`. Canjea el código **una sola vez** |
| `providers/UserProvider.tsx` | Resuelve la sesión al arrancar y la establece tras el canje |
| `components/common/RutaConSesion.tsx` | Envuelve el marco entero: sin sesión no se pinta ni la barra lateral |

### Dos reglas que nacieron de defectos reales

**1 · `user` y `estado` son un mismo hecho y solo se mueven juntos.** El contexto **no** expone
`setUser`: expone `establecerSesion(perfil)`, que fija los dos. Cuando no era así, al llegar del
portal el arranque fijaba `estado = "sinSesion"` —todavía no hay cookie—, el canje ponía `user` y
`estado` se quedaba atrás, y `RutaConSesion` devolvía al portal: **había que pulsar el rol dos
veces**. Si añade estado de sesión, añádalo dentro del provider y muévalo con los demás.

**2 · No dé por hecho el contexto seguro.** `crypto.randomUUID`, `crypto.subtle` y compañía **no
existen** sobre HTTP en una dirección IP, y `correlationId.ts` corre en **cada** petición: un
descuido ahí no rompe una pantalla, rompe la aplicación entera. Use el respaldo que ya está escrito
en ese archivo como modelo.

**`httpClient` lleva `withCredentials: true` y NINGUNA cabecera de identidad.** La cookie viaja
sola. Un `401` de una API privada se anuncia con un evento, no navegando desde el interceptor, y
los tres endpoints de sesión quedan exentos para no producir un bucle en el arranque.

### El frontend nunca habla con Auth, ni siquiera para leer el personal

Desde el **2026-08-21**, P-07 tiene una vista que lista a las personas activas de Auth central
(PV-02: el maestro se cargaba a mano). **Esa consulta la hace el backend, no el navegador**, por
`GET /administracion/directorio`, y la CSP `connect-src 'self'` lo respalda: desde aquí no hay
forma de llamar a otro origen.

Tres cosas que conviene saber antes de tocar esa vista:

1. **Auth no conoce la jornada laboral** (antes, el tipo de contrato), ni el área, ni el teléfono. Se siguen capturando en el
   formulario de la ficha, y la jornada decide en qué días y horas se convoca a esa persona (RN-26).
   No los precargue con un valor por omisión «razonable»: invita a no mirarlos.
2. **El nombre viene en un solo campo** y se parte por heurística —`partirNombre`, en
   `interfaces/DirectorioAuth.ts`, misma regla que aplica el servidor—. Llega **editable** y la
   pantalla avisa de que puede salir mal.
3. **`ficha: null` no es un hueco de la tabla: es «no puede ser convocado».** Se escribe con
   palabras (regla 6), porque no produce ningún error hasta el día en que alguien busca a esa
   persona en el selector de P-01 y no está.

Si Auth no responde, la pantalla lo dice y **el maestro sigue administrándose igual**. No acople
una a la otra.

> **Precisado el 2026-08-24, al mover el directorio al camino del alta.** Ya no es una vista al
> lado del maestro: **«Nuevo funcionario» abre el directorio**, se elige a la persona y su ficha
> llega precargada. El directorio de Auth es la base de usuarios de la institución —`GET /users`
> devuelve la AMC entera y este módulo solo descarta a los inactivos—, así que teclear una ficha
> desde cero es copiar a mano algo que ya está escrito.
>
> **La regla de arriba sigue vigente, y ahora vive en un botón.** «Crear Funcionario Operativo»
> —«Registrar a mano» hasta el 2026-08-31; cambió el rótulo, no lo que hace—, dentro de
> esa misma ventana y visible **también con Auth caído**, abre la ficha en blanco;
> `POST /administracion/personal` no toca Auth por ningún lado. Sin ese botón, el alta —y con
> ella el maestro entero— pasaría a depender de que Auth conteste. Lo fijan dos pruebas.
>
> Y el fallo de Auth **dejó de ser un 503**: `GET /administracion/directorio` responde
> `{ disponible, motivo, personas }` y nunca lanza por esa causa. Que Auth no esté es un estado,
> no un error de la petición; con una excepción, la ventana tendría que distinguir por el `catch`
> entre «no se pudo preguntar» y «no hay nadie». Es el mismo contrato que usa el módulo de
> Instrucción. Un fallo **nuestro** sí sigue lanzando, y debe.

> **Retirado el 2026-08-18, etapa 5.** Hasta entonces el perfil se simulaba con
> `SelectorRolPruebas`, `config/usuariosPrueba.ts` e `api/identidadProvisional.ts`, que enviaba la
> cabecera `x-usuario-prueba`. Los tres archivos **ya no existen**: mientras existieron, cualquiera
> que conociera el nombre de esa cabecera podía declararse Dirección enviando un número.
>
> Con ellos desapareció también el rol como número: `rolUser` guarda ahora los valores del
> enumerado del servidor —`"DAF"`, `"DIRECTOR"`…— porque aquellos códigos del 1 al 7 existían solo
> para esa cabecera.

---

## 8. Documentación

| Necesito | Archivo |
|---|---|
| **Paleta, tipografía y estilo de marca** | **`.claude/skills/diseno-sigoc/SKILL.md`** — manual *Nueva Imagen 2025* de la Alcaldía. Es la fuente de la regla 13; el aspecto (regla 2 y §6) lo dicta `ejecucion-frontend` desde el 2026-11-06 |
| **Texto y contraste: los cuatro tokens, la corrección de daisyUI y el lint** | **`docs/estilos.md`** |
| Guía de implementación y orden de pantallas | `docs/implementacion/IMPLEMENTATION_GUIDE.md` §12 |
| Wireframes, mockups, estados, responsive, accesibilidad | `docs/FASE5-diseno-interfaz.md` |
| Prototipo aprobado por el Product Owner | `docs/PROTOTIPO-sigoc-cuadro-colores.html` |
| **Rediseño de P-01: estructura, personal y pie de acción** | **`docs/handoff_registro_operativo/ANALISIS-codigo.md`** — origen de la regla 14. El prototipo que acompaña es **referencia**: sus hexadecimales y estilos en línea **no se llevan al código** |
| Contratos de API | `docs/FASE4-arquitectura-tecnica.md` §8 |
| **Id Operativo con tipo elegible (2026-11-18): `SelectorTipoOperativo` (OC/IC por instituciones, «Elegido manualmente», «Volver a automático», vista previa, bloqueado al editar), columna «Id Operativo» y `SeccionIdOperativo` en Formularios del cuadro, regla espejo en `utils/tipoOperativo.util.ts`** | **`docs/CONTRATO-id-operativo-tipo-elegible.md` del backend** |
| Reglas de negocio | `docs/FASE2-documentacion-funcional.md` §8 |

---

## 9. Reglas para Claude en este repositorio

1. Antes de construir una pantalla, lee su wireframe y su mockup, y contrasta con el prototipo.
2. Reutiliza los componentes existentes: no reescribas `Boton`, `FormikField`, `DrawerLateral`,
   `MensajeModal` ni `AvisoEnLinea`.
   `FormikField` se unificó en M-22 (D-01): añade tipos nuevos sobre `CampoTexto`, no copiando un
   componente. `TablaOperativos` sirve a P-01 y P-02, y desde el 2026-10-13 las dos la montan
   dentro de `PanelOperativos` (con `useTablaOperativos`: filtros, páginas y resaltado) y con
   `AccionesOperativo` en cada fila; solo cambian las columnas (`COLUMNAS_SESION` / `COLUMNAS_LISTADO`).
   El «+ Adicional» de las dos tablas es `useAdicionalOperativo` con `DrawerOperativo` en modo «adicional».
   La tabla genérica `components/tabla/Table` (filtraba y paginaba contra el servidor) se retiró el
   2026-10-15: ninguna pantalla la usaba.
   Para elegir **varios** valores de un catálogo usa `SelectorTokens`, no un `<select multiple>`:
   ahí donde lo había, los nombres largos se partían y hacía falta Ctrl+clic. Sus `etiquetaCorta`
   y `etiquetaLarga` van **fuera del componente**: son dependencias de su filtro memoizado.
3. Cero variables, imports o funciones sin usar. Sin `console.log`. Sin `any`.
4. Español en nombres, comentarios y textos de interfaz.
5. Imports con **extensión explícita** (`.ts` / `.tsx`): Vite lo exige en este proyecto.
6. Cabecera de comentario por archivo.
7. Commits cortos, en español, estilo convencional. **Nunca atribuyas a Claude ni a IA.**
8. Antes de terminar: `npm test`, `npm run lint` y `npm run build` con código de salida 0.
9. **Un prototipo externo no es una fuente de estilo.** Los que llegan de fuera del repositorio
   traen hexadecimales a mano, fuentes remotas y estilos en línea: se leen por su **estructura,
   orden, densidad y comportamiento**, y se implementan con las clases del inventario, las
   variables del tema y la fuente del sistema. Si una composición del prototipo parece exigir una clase
   nueva, **avisa antes de escribirla** (regla 1); no la introduzcas porque el prototipo la tenga.
