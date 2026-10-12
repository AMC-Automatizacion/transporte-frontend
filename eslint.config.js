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
      'no-restricted-syntax': ['error', ...reglasDeTexto],
    },
  },
])
