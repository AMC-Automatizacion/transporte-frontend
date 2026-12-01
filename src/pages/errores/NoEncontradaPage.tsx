/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Páginas de error
 * Archivo: NoEncontradaPage.tsx
 * Responsabilidad: La página 404: una dirección desconocida bajo `/home`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Antes la ruta comodín de `/home` volvía al inicio sin decir nada, y un enlace mal escrito
 * parecía abrir la pantalla equivocada. Ahora se dice que la página no existe y se ofrece el
 * inicio. Fuera de `/home` el comodín sigue llevando a `/home` (no hay armazón donde decirlo).
 */

import type { FC } from "react";

import ButtonLink from "../../components/ui/ButtonLink.tsx";
import PaginaDeError from "./PaginaDeError.tsx";

const NoEncontradaPage: FC = () => (
  <PaginaDeError
    codigo="404"
    icono="buscar"
    titulo="Página no encontrada"
    texto="La dirección que abrió no corresponde a ninguna pantalla del módulo. Revise el enlace o vuelva al inicio."
    acciones={
      <ButtonLink to="/home" variante="primary" tamano="sm">
        Volver al inicio
      </ButtonLink>
    }
  />
);

export default NoEncontradaPage;
