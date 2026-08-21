# Sistema de interfaz — Cuadro de Colores AMC

Decisiones **medidas contra el código** el 2026-08-21, no propuestas. Sirven para no volver a
auditar desde cero y, sobre todo, para **no aplanar lo que está decidido**.

> **Este archivo no manda sobre la marca.** El color, la tipografía y el estilo los fija el
> manual *Nueva Imagen 2025* de la Alcaldía de Quito, recogido en la skill `diseno-sigoc`. El
> inventario de clases permitidas es `docs/FASE5-diseno-interfaz.md` §2.2, que es la fuente de
> verdad de la regla 1 de `CLAUDE.md` —«no se introducen clases nuevas»—. Aquí solo se anota
> **cómo se aplican**, y por qué.

---

## Dirección

Herramienta operativa institucional, densa, para funcionarios que arman un cuadro contra reloj
antes de las 15H00. **No es un panel de analítica ni un producto de consumo.** Se parece más a
un parte de servicio que a un dashboard: la pantalla existe para que alguien registre un
operativo en dos o tres minutos y para que la Dirección vea de un vistazo qué falta.

La consecuencia práctica: **la información gana siempre al adorno**. Cero degradados, cero
color decorativo, cajas rectas.

---

## Profundidad — una sola estrategia, con una costura conocida

**Borde de 1 px + sombra baja y difusa.** No hay tintes de superficie ni capas apiladas.

| Nivel | Clase exacta | Dónde |
|---|---|---|
| Barra superior | `shadow-[0_8px_24px_rgba(15,23,42,0.10)]` | `Navbar` |
| Panel de datos | `shadow-[0_12px_32px_rgba(15,23,42,0.12)]` | las 19 páginas y paneles |
| Desplegable | `shadow-[0_20px_45px_rgba(15,23,42,0.20)]` | `SubMenuDropdown` |
| Modal | `shadow-2xl` | los nueve modales |

La escala propia sube 8 → 12 → 20 px de desplazamiento con opacidad creciente, y es coherente.
**La costura: los modales usan el preajuste de Tailwind y se salen de esa escala.** Está
identificado y no corregido; si algún día se unifica, el valor que les corresponde es una
sombra propia por encima de la del desplegable.

Superficies: **un solo tono**, `bg-base-100` sobre `bg-base-200`. La barra lateral comparte
fondo con el lienzo y se separa con borde, no con color.

---

## Radio — uno solo, 6 px

`rounded-md` en los **36** sitios con esquina redondeada. Nada de escala por tamaño: la regla
de marca pide **cajas rectas**, y el 20-AGO los paneles bajaron de 24 px a 6 px para cumplirla.
El 21-AGO se completó en modales, barra superior, barra lateral y tarjetas de orden, que se
habían quedado atrás.

Excepciones legítimas: `rounded-full` (3) en los círculos de icono de los modales de
confirmación y éxito, y `rounded-box` (2) del propio daisyUI.

---

## Texto — dos niveles de color, el resto por peso

| Nivel | Clase | Uso |
|---|---|---|
| Principal | heredado, o `text-base-content` | cuerpo, títulos de modal, color base de contenedores |
| Secundario | `text-base-content/70` (86 usos) | encabezados de tabla, estados vacíos, metadatos, texto de apoyo |

**No hay un tercer nivel de color, y no debe añadirse a la ligera.** Se calculó: al 60 % el
contraste cae a **3.62:1 sobre fondo claro** y no cumple AA. Al 70 % pasa en las cuatro
combinaciones (4.78 · 4.53 claro · 8.34 · 7.79 oscuro). Si hace falta más jerarquía, se saca
**del peso y del tamaño**, no de bajar la opacidad.

> **Ni un gris de Tailwind.** `text-gray-*` salió de la interfaz el 21-AGO: no está en la paleta
> institucional y sobre el tema oscuro daba 3.70:1. Si reaparece, es una regresión.

Pesos en uso: `font-normal` · `font-medium` · `font-semibold` · `font-bold`, y son el
instrumento principal de jerarquía junto al tamaño.

---

## Densidad — dos, y la diferencia está decidida

**No unificar.** Se comprobó el 21-AGO que no es deriva:

| Contexto | Celdas | Cuerpo del panel |
|---|---|---|
| Tablas operativas de 8–11 columnas —operativos, matriz, bandeja de transporte— | `px-2 py-1` | `flex flex-col gap-3 px-2 pb-4 pt-2 md:px-4` |
| Maestros y catálogos —personal, flota, usuarios, roles, directorio— | `px-3 py-1` | igual que el anterior |
| Paneles cuyo cuerpo es un **formulario** | — | `flex flex-col gap-4 px-4 pb-4 pt-3 md:px-6` |

La regla que los separa: **tabla estrecha para que quepan las columnas, formulario ancho para
que respiren los campos.** El estado vacío de cada tabla lleva el `px-` de sus propias celdas.

Base de espaciado: múltiplos de 4 px, vía la escala de Tailwind.

---

## Controles

| Elemento | Clases | Nota |
|---|---|---|
| Acción principal de panel | `btn btn-primary btn-sm` | 11 usos |
| Acción secundaria | `btn btn-ghost btn-sm` · `btn btn-outline btn-sm` | |
| Acción de fila | `btn btn-ghost btn-xs` | 27 usos, el más frecuente |
| Acción principal de **formulario de página** | `btn btn-primary` (tamaño por omisión) | **Deliberado**: `FormularioOperativo` usa el par entero sin tamaño. Un formulario de página pesa más que un modal |
| Dato calculado | `badge badge-ghost badge-sm` | 38 usos. Regla 5 de `CLAUDE.md`: semana, identificador y fecha **no son campos** |
| Campo editable de la DAF | `badge badge-accent badge-xs` | Regla 9, con el texto «Editable» |

---

## Ventanas modales — `components/common/MarcoModal.tsx`

**Una sola pieza posee el velo, la tarjeta y el comportamiento.** Las nueve ventanas la
componen; ninguna vuelve a escribir el velo a mano.

| Propiedad | Qué hace |
|---|---|
| `etiqueta` | Nombre accesible. **Obligatorio**: antes dos ventanas no lo llevaban |
| `ancho` | `sm` avisos · `lg` formulario corriente · `2xl` formulario ancho. No hay más |
| `deAviso` | Tarjeta centrada y sin desplazamiento, para confirmación y éxito |
| `onCerrar` | Qué hace Escape. **Se omite mientras se guarda**, para no interrumpir una escritura en curso |

Tarjeta: `rounded-md border border-base-300 bg-base-100 p-6 shadow-2xl`. El borde lo tenían
solo las dos de aviso; ahora lo llevan las nueve, que es lo que define el canto sobre el velo
en tema oscuro.

**Lo que la pieza garantiza, y ninguna de las nueve tenía:** cierre con Escape, foco que entra
al abrir, **trampa de foco** —el tabulador da la vuelta dentro—, foco devuelto al cerrar y
bloqueo del desplazamiento de la página de detrás. Sin la trampa, tabular desde el último
campo llevaba a los controles que quedan **bajo el velo**: invisibles, pero enfocables.

> **El clic en el velo no cierra, y es una decisión.** Siete de las nueve son formularios con
> datos capturados, y el proyecto protege lo capturado hasta en el tratamiento del 409. Un clic
> fuera es casi siempre accidental; Escape es deliberado y equivale a «Cancelar». Lo fija una
> prueba, para que no se «complete» por costumbre.

Doce pruebas en `marcoModal.spec.tsx`, con teclado y foco real. Quitar la trampa derriba dos.

---

## Datos que se leen como código

El proyecto los monoespacia, y desde el 21-AGO **de forma consistente**:

| Clase | Qué |
|---|---|
| `font-mono text-xs font-semibold` | Identificador de operativo y código de orden |
| `font-mono text-xs` | Cédula, usuario |
| `font-mono font-medium` | Placa, en las tablas de flota |

**Pendiente conocido:** la placa de `TablaMatriz` sigue proporcional. Vive dentro de
`CeldaAlerta`, que detecta la celda vacía comparando `children === ""`; envolverla en un
`<span>` rompería ese aviso textual, que es regla 6. El arreglo correcto es dar `className` a
`CeldaAlerta`.

---

## Accesibilidad — lo que ya está fijado con pruebas

- **La etiqueta nombra al campo.** `CampoEnvoltura` lleva `htmlFor`, el control lleva `id`,
  `aria-required`, `aria-invalid` y `aria-describedby`. Hasta el 21-AGO la etiqueta estaba
  suelta y **ningún campo del sistema tenía nombre accesible**. Lo protegen 12 pruebas en
  `FormikField.spec.tsx` que consultan **solo por etiqueta**: una consulta por marcador de
  posición volvería a pasar con el defecto puesto.
- **El asterisco de obligatorio va `aria-hidden`.** Lo obligatorio viaja en `aria-required`.
- **`role="alert"` es para errores; `role="status"` para lo descriptivo.** Un aviso que aparece
  al cargar o al abrir un modal no interrumpe al lector de pantalla. 37 y 9 usos.
- **Ninguna información depende solo del color.** Es la regla 6, y en un sistema llamado
  *cuadro de colores* exige atención deliberada: toda señal cromática lleva texto equivalente.

---

## Lo que NO hay que «arreglar»

Cada uno de estos se auditó y se dejó como está, con motivo:

1. **Las dos densidades de tabla.** Ver arriba.
2. **El botón sin tamaño de `FormularioOperativo`.** El par completo es coherente.
3. **Los siete `text-base-content` a plena intensidad.** Son títulos de modal y color base de
   contenedores, no un nivel de texto suelto.
4. **`components/tabla/Table.tsx`, `FilterByColumn.tsx` y `RowActions.tsx` son código muerto** —
   cero importadores— mientras `CLAUDE.md` regla 2, la skill `pantallas-cuadro` y FASE5 §2.3
   ordenan reutilizarlos. **Las trece tablas están hechas a mano.** De ahí sale la única
   divergencia de encabezado del sistema: `Table` usa `tracking-[0.16em]` a plena intensidad y
   las trece reales `tracking-wider` al 70 %. **Decisión pendiente del equipo**: adoptarlos o
   retirarlos. Migrar trece tablas cambia el layout.

---

## Antes de dar por hecho

```bash
npm run lint && npm run build && npm test
```

Y el aviso de `react-hooks/exhaustive-deps` en `FilterByColumn.tsx` es **preexistente y de
código muerto**: no es una regresión nueva.
