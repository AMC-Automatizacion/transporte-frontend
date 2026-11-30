/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Páginas de error
 * Archivo: SinPermisoPage.tsx
 * Responsabilidad: La página 403: hay sesión, pero el rol no abre esta pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * La pinta `RutaProtegida` en lugar de la pantalla. El título y el texto son los de la tarjeta
 * «Sin permiso» que mostraba desde el 2026-11-13: se dice, no se redirige. El servidor responde
 * 403 igual en todos los endpoints de esa pantalla.
 */

import type { FC } from "react";

import ButtonLink from "../../components/ui/ButtonLink.tsx";
import PaginaDeError from "./PaginaDeError.tsx";

const SinPermisoPage: FC = () => (
  <PaginaDeError
    codigo="403"
    icono="candado"
    titulo="Sin permiso"
    texto="Su rol no tiene acceso a esta pantalla. Si lo necesita, pídalo al administrador del módulo."
    acciones={
      <ButtonLink to="/home" variante="primary" tamano="sm">
        Volver al inicio
      </ButtonLink>
    }
  />
);

export default SinPermisoPage;
