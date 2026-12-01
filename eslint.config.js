import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

/*
  TEXTO CON TOKENS, NO CON OPACIDADES (2026-10-08). Los grises sueltos —text-base-content/70,
  opacity-60, text-gray-*— hacían que cada pantalla resolviera el contraste a su manera, y
  varias quedaban por debajo de 4,5:1. Se usan las utilidades semánticas de docs/estilos.md.
  Sin dependencias: la regla `no-restricted-syntax` de ESLint sobre los literales y las
  plantillas del código. `opacity-0` y `opacity-100` quedan permitidas: son transiciones,
  no texto. Las hojas de `src/styles` son CSS y este lint no las recorre.
*/
const MENSAJE_TEXTO =
  'Use las utilidades de texto (text-app-strong, text-app-label, text-app-muted, text-app-disabled) en lugar de grises sueltos. Ver docs/estilos.md.'
// El parser de selectores corta la expresión en el primer «/», aunque vaya escapado: por eso
// la barra se escribe como \x2F.
const PATRONES_PROHIBIDOS = [
  'text-base-content\\x2F[0-9]+',
  '\\bopacity-(?!0\\b|100\\b)[0-9]+',
  'text-(gray|slate)-[0-9]+',
]
const reglasDeTexto = PATRONES_PROHIBIDOS.flatMap((patron) => [
  { selector: `Literal[value=/${patron}/]`, message: MENSAJE_TEXTO },
  { selector: `TemplateElement[value.raw=/${patron}/]`, message: MENSAJE_TEXTO },
])

/*
  ESTÁNDAR ÚNICO DE BOTONES (2026-10-15, decisión D6). El aspecto de un botón se escribe en un
  solo sitio: `components/common/Boton.tsx` (`<Boton>`, `<BotonEnlace>` y `clasesBoton`). Fuera
  de `components/common/`, la clase `btn` suelta en un `className` es un botón estilizado a mano
  y el lint lo rechaza. Los CONTROLES DE SELECCIÓN —segmentados, pestañas, pastillas de filtro,
  letras de turno, fichas, el selector de cantidad— no son acciones y se marcan, uno por uno, con
  `// eslint-disable-next-line no-restricted-syntax -- control de selección, no acción`.
  Se busca la clase `btn` entera: `btn-primary` sola (en una expresión condicional) no cuenta.
*/
const MENSAJE_BOTON =
  'Use <Boton> o <BotonEnlace> de components/common: el aspecto de los botones se escribe en un solo sitio (CLAUDE.md, regla 17). Si es un control de selección, márquelo con eslint-disable-next-line y el motivo.'
const PATRON_BOTON = '(^|\\s)btn(\\s|$)'
const reglasDeBoton = [
  { selector: `JSXAttribute[name.name='className'] Literal[value=/${PATRON_BOTON}/]`, message: MENSAJE_BOTON },
  {
    selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=/${PATRON_BOTON}/]`,
    message: MENSAJE_BOTON,
  },
]

/*
  DESIGN SYSTEM DE EJECUCIÓN (2026-11-26, fase 4 del plan PLAN-design-system-ejecucion.md). El
  diseño se define una sola vez: tema y escala en src/index.css, tokens en src/styles y componentes
  en src/components/ui. Fuera de ahí no se escriben colores (hex, rgb, var en corchetes), tamaños
  de letra, radios, sombras, interletrado ni alturas/anchos en px sueltos, ni estilos inline de
  presentación. Las EXCEPCIONES (D8) son el color que manda el servidor (un `style` con un valor
  calculado, no un literal) y la geometría calculada (left/top/width/height en % o px de datos),
  que esta regla no mira. El «[» se escribe \x5B por el mismo motivo que la barra en \x2F.
*/
const MENSAJE_ESTILO =
  'Estilo suelto: use los componentes de components/ui y las utilidades de la escala (rounded-field/control/card/kpi/modal/panel, shadow-card/pop/panel, h-ctl-*, familias tenues). Si falta algo, extienda el componente de ui (docs/design-system-ejecucion.md).'
const PATRONES_ESTILO = [
  '\\b(text|rounded|shadow|tracking|leading)(-[a-z]+)?-\\x5B',
  '\\b(min-|max-)?(h|w)-\\x5B[0-9.]+(px|rem)',
  '\\b(bg|text|border|from|via|to|ring|outline|fill|stroke|decoration)(-[trblxy])?-\\x5B(#|rgb|var|color)',
  '(^|\\s)[a-z:-]*\\x5B?#[0-9a-fA-F]{3,8}\\b',
]
const reglasDeEstilo = [
  ...PATRONES_ESTILO.flatMap((patron) => [
    { selector: `JSXAttribute[name.name='className'] Literal[value=/${patron}/]`, message: MENSAJE_ESTILO },
    { selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=/${patron}/]`, message: MENSAJE_ESTILO },
  ]),
  {
    selector:
      "JSXAttribute[name.name='style'] Property[key.name=/^(fontSize|fontWeight|fontFamily|borderRadius|boxShadow|letterSpacing|lineHeight|opacity)$/]",
    message: MENSAJE_ESTILO,
  },
  {
    selector:
      "JSXAttribute[name.name='style'] Property[key.name=/^(color|background|backgroundColor|borderColor)$/][value.type='Literal']",
    message: MENSAJE_ESTILO,
  },
]

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...reglasDeTexto, ...reglasDeBoton, ...reglasDeEstilo],
      // Mensajes estándar (2026-10-16): nada de diálogos nativos; se usa `mensaje` (utils/mensaje.ts).
      // Desde el bloque 2 ya no queda ningún `window.confirm`: es error.
      'no-alert': 'error',
      'no-restricted-globals': [
        'error',
        { name: 'confirm', message: 'Use mensaje.confirmar() de utils/mensaje.ts.' },
        { name: 'alert', message: 'Use mensaje.info() o toast de utils/mensaje.ts.' },
        { name: 'prompt', message: 'Use un cajón o un MensajeModal con su campo.' },
      ],
    },
  },
  {
    // Donde vive el aspecto de los botones, y las pruebas que lo comprueban: solo el texto.
    files: ['src/components/common/**/*.{ts,tsx}', 'src/components/ui/**/*.{ts,tsx}', 'src/pages/design-system/**/*.{ts,tsx}', 'src/**/*.spec.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...reglasDeTexto],
    },
  },
])
