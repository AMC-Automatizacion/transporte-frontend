# Análisis de impacto — Diseño de interfaz del Módulo Transportes

**Solicitud.** «Mejora el diseño de todo el frontend, respetando las indicaciones corporativas
del manual Nueva Imagen 2025 (`skills/diseno-sigoc`).»

**Estado.** Aprobado e implementado el 14-AGO-2026, en los commits `0a8a122` —tipografía— y
`580195b` —composición de las nueve pantallas—, sobre `base/cuadro-colores`.

**Las cuatro decisiones del §5 quedaron resueltas.** Montserrat se aloja en el repositorio; el
antetítulo nombra al perfil; se empezó por la Matriz Consolidada antes de propagar; y el radio de
las cajas baja de `rounded-3xl` a `rounded-md` —24 px a 6 px— después de comparar en pantalla los
tres valores. Es la lectura que acerca la interfaz a las «cajas rectas» del manual sin llegar a la
caja literal, que dejaba el contenido con aspecto de hoja de cálculo.

**Fecha.** 14-AGO-2026 · Rama `base/cuadro-colores`

---

## 1. El hallazgo que cambia la naturaleza del encargo

Esperaba encontrar una aplicación sin sistema visual. Encontré lo contrario: **el sistema visual
está construido, aprobado y documentado, y las nueve pantallas no lo usan.**

`src/styles/` contiene **17 hojas y ~2.300 líneas** con un sistema de tokens completo —paleta
institucional, tema claro y oscuro, sombras, superficies, barra lateral—. `FASE5 §2.2` lista el
inventario de clases de composición autorizado. Y el resultado de contrastar ambas cosas con el
código de las pantallas es este:

| Clase autorizada en `FASE5 §2.2` | Definida en CSS | Usada en pantallas |
|---|---|---|
| `app-page-shell` | sí | **0** |
| `page-heading-kicker` | sí | **0** |
| `page-heading-title` | sí | **0** |
| `page-heading-subtitle` | sí | **0** |
| `app-modules-panel` | sí | **0** |
| `app-data-panel` | sí | **0** |
| `app-data-panel-body` | sí | **0** |
| `app-section-header` | sí | **0** |
| `app-section-heading` | sí | **0** |

Las nueve pantallas se pintan con daisyUI genérico. Diez `<h1 className="text-xl font-semibold">`
idénticos, once `<h2 className="card-title text-base">`, y nueve de diez páginas envueltas en el
mismo `flex flex-col gap-4` sin ancho máximo.

**Consecuencia visible:** el marco de la aplicación —barra lateral, barra superior, paneles de
perfil y alertas, pantalla de ingreso— tiene identidad institucional cuidada. Al entrar a
cualquiera de las nueve pantallas de trabajo, esa identidad desaparece. El contraste no es una
impresión: es la diferencia entre 2.300 líneas de sistema visual y `text-xl font-semibold`.

> **Esto no es una divergencia entre documentación y código en el sentido del protocolo.** La
> documentación no describe un comportamiento distinto del implementado: describe un diseño que
> simplemente **no se llegó a conectar**. No requiere su arbitraje sobre cuál de las dos manda.

### 1.1 La segunda ausencia: la tipografía

`FASE2 RNF-012` y `FASE4 §7` exigen **Montserrat con mayúsculas en títulos y etiquetas**. El
manual de marca lo repite.

**No hay ninguna declaración de fuente en todo el proyecto.** Ni `@font-face`, ni `font-family`,
ni enlace en `index.html`, ni token `--font-sans`. La aplicación se está viendo con la fuente por
defecto del navegador. Es el requisito de marca más visible del manual y es el que falta entero.

### 1.2 Un residuo del módulo retirado

`index.html` declara `<title>Instrucción</title>`. Es el nombre del sistema que —según
`CLAUDE.md`— fue retirado de este repositorio. La pestaña del navegador anuncia un módulo que ya
no existe.

---

## 2. Qué significa entonces «mejorar el diseño»

Tres trabajos, en orden de valor y de riesgo creciente:

| | Trabajo | Clases nuevas | Toca el tema | Riesgo |
|---|---|---|---|---|
| **A** | Conectar el sistema visual ya autorizado a las nueve pantallas | **ninguna** | no | bajo |
| **B** | Cargar Montserrat y aplicar la jerarquía tipográfica del manual | ninguna | añade `--font-sans` | bajo |
| **C** | Corregir el `<title>` y retirar CSS que quede sin uso | ninguna | no | nulo |

Lo notable de A es que **no inventa nada**. `CLAUDE.md §6.1` prohíbe introducir clases CSS nuevas
y remite a `FASE5 §2.2` como inventario permitido. Este trabajo consiste exactamente en aplicar
ese inventario. La regla no se roza: se cumple por primera vez.

Ninguno de los tres altera los colores del tema (`CLAUDE.md §6.2`), ni toca `banner.util.ts`
(§6.3), ni añade librerías, ni cambia lógica, ni toca el backend.

---

## 3. Plan de diseño

El manual fija paleta, tipografía y estilo. Donde fija, se obedece. Estas son las decisiones que
el manual deja abiertas y que hay que tomar.

### 3.1 Tipografía — jerarquía

Montserrat en dos pesos de trabajo, no en seis. El manual pide mayúsculas en títulos y etiquetas
y minúsculas en párrafos largos:

| Rol | Tratamiento |
|---|---|
| Antetítulo | Montserrat 600, MAYÚSCULAS, `tracking-[0.18em]`, `text-sm` |
| Título de pantalla | Montserrat 600, caja normal, color `secondary` |
| Subtítulo | Montserrat 400, minúsculas, color atenuado |
| Título de sección | Montserrat 600, MAYÚSCULAS, `tracking-[0.18em]`, `text-primary/95` |
| Encabezado de tabla | Montserrat 600, MAYÚSCULAS, `text-xs` |
| Cuerpo y datos | Montserrat 400/500, caja normal |

Los títulos de pantalla van en caja normal a propósito. «Matriz Consolidada del Día» en
mayúsculas y a `text-xl` compite con el antetítulo que ya va en mayúsculas; el manual pide
mayúsculas en títulos, y quien las lleva aquí es el antetítulo, que es el que abre el bloque.
Si prefiere el título también en mayúsculas, es un cambio de una clase.

### 3.2 El antetítulo lleva información, no adorno

Ésta es la única decisión de diseño con criterio propio que propongo, y la justifico.

`FASE5 §2.2` autoriza un antetítulo pero no dice qué escribir en él. Lo fácil es poner una
palabra decorativa —«Cuadro de colores»— repetida en las nueve pantallas. Propongo que el
antetítulo **diga de quién es la pantalla**:

```
DMIP OPERATIVOS                     ← antetítulo
Registro de operativo               ← título
Los operativos que registre hoy…    ← subtítulo
```

El requisito que originó todo el encargo es el aislamiento de la información: cada departamento
ve lo suyo y nada más. Que cada pantalla declare en su primera línea a qué perfil pertenece
convierte un adorno tipográfico en la afirmación permanente de esa regla, y le da al funcionario
una confirmación constante de dónde está parado. Cuesta cero clases nuevas.

| Pantalla | Antetítulo |
|---|---|
| Registro de operativo · Mis operativos | El departamento del usuario en sesión |
| Asignación de transporte | `DAF` |
| Matriz consolidada · Órdenes de servicio | `DIRECCIÓN` |
| Mis órdenes | `FUNCIONARIO` |
| Personal · Catálogos · Ventanas | `ADMINISTRACIÓN` |

### 3.3 Estructura de página

Las nueve pantallas pasan a la misma rejilla, `app-page-shell`, que centra el contenido a
`80rem`. Hoy el contenido se estira hasta el borde: en un monitor de 1920 px una tabla de seis
columnas queda con las celdas separadas por medio metro de vacío.

Panel de datos, cabecera de sección y cuerpo con las clases de §2.2, que ya llevan resueltos el
borde, la sombra y el comportamiento en tema oscuro.

### 3.4 Cajas rectas

El manual pide **cajas rectas, no formas orgánicas**. El inventario §2.2 especifica
`rounded-3xl` para el panel de datos, que es un radio generoso. La contradicción entre el manual
de marca y el inventario aprobado **se resolvió mirándola**: se prepararon los tres valores —24,
6 y 0 píxeles— y se compararon en la aplicación levantada, sobre las pantallas que más paneles
apilan.

Queda en **`rounded-md`, 6 px**. Con 24 px los paneles se leían como tarjetas sueltas; con 0 px la
pantalla perdía la separación entre bloques y el conjunto se acercaba a una hoja de cálculo. La
banda azul marino de cabecera acompaña con `calc(0.375rem - 1px)`, porque su radio se calcula
para encajar dentro del borde del panel.

**El marco de la aplicación conserva sus 24 px** —barra lateral, panel de alertas y panel de
perfil—. Alinearlo con los paneles de contenido es una decisión de mayor alcance que ésta y no se
tomó aquí.

### 3.5 Lo que no se toca

- Los colores del tema en `src/index.css`.
- Los nueve colores de banner, que los entrega el backend.
- La regla 6: ninguna información depende solo del color. Todo distintivo cromático conserva su
  palabra. Los cambios son tipográficos y de estructura; no retiro ni un texto.
- Lógica, servicios, contratos, pruebas de decisión.

---

## 4. Alcance por archivo

| Archivo | Cambio |
|---|---|
| `index.html` | `<title>`, precarga de Montserrat |
| `public/fuentes/` | ficheros `.woff2` de Montserrat (nuevos) |
| `src/index.css` | `@font-face` y token `--font-sans`. **Sin tocar los colores** |
| `src/pages/` × 10 | cabecera, rejilla, paneles y títulos de sección |
| `src/styles/ui/page-header.css` | ajustes tipográficos del antetítulo |
| `src/components/cuadro/` | títulos de sección de los paneles internos |

Ningún archivo de `services/`, `interfaces/`, `hooks/`, `api/` ni `utils/`. Ninguno del backend.

**Pruebas.** Las pruebas existentes verifican decisiones, no maquetado, así que no deberían
romperse. Dos consultan por texto de encabezado; si el antetítulo cambia el nombre accesible de
alguna región, se ajusta la prueba —no el diseño—. Se ejecutan `npm test`, `npm run lint` y
`npm run build` antes de cerrar.

---

## 5. Decisiones que necesito de usted

1. **Montserrat: ¿cómo se sirve?** Recomiendo **alojarla en el repositorio** (`public/fuentes/`,
   ~120 KB en dos pesos). Es una aplicación institucional que puede correr en intranet sin salida
   a internet; depender del CDN de Google significa que el día que no haya salida, la marca
   desaparece. La alternativa es el CDN, más simple pero frágil. ¿Cuál?

2. **El antetítulo por perfil** (§3.2): ¿le convence, o prefiere un antetítulo neutro?

3. **Alcance**: ¿las diez pantallas de una vez, o empezamos por una —propongo Matriz
   Consolidada, que es la que ve la Dirección— para que apruebe el resultado antes de propagarlo?
   Recomiendo lo segundo.

4. **`rounded-3xl` frente a «cajas rectas»** (§3.4): el manual y el inventario aprobado no
   coinciden. ¿Radio reducido para acercarse al manual, o se conserva el inventario tal cual?

5. **Para constancia**: sigue abierto el punto del manual sobre `#3744d0` como color primario de
   acción, hoy asignado a `accent` mientras `primary` es `#1b77bb`. **No lo toco.** Es decisión de
   la Dirección y es una línea del tema que afecta a todo el sistema.

---

## 6. Pendiente anterior

Sigue esperando su decisión el análisis de **«Elaborado por» en la Matriz Consolidada**
(`CHANGE-IMPACT-ANALYSIS.md`), en el punto de elegir entre el Camino 4 y el Camino 1. Son
trabajos independientes: éste puede avanzar sin aquél.
