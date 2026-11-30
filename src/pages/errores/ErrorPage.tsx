/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Páginas de error
 * Archivo: ErrorPage.tsx
 * Responsabilidad: La página 500: una pantalla falló al dibujarse por un error inesperado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * La muestra `LimiteDeError` en lugar de la pantalla que falló (también cuando no se pudo
 * descargar su paquete). El armazón sigue en pie: el menú lleva a cualquier otra pantalla y, al
 * cambiar de ruta, el límite vuelve a intentar.
 */

import type { FC } from "react";

import Button from "../../components/ui/Button.tsx";
import ButtonLink from "../../components/ui/ButtonLink.tsx";
import PaginaDeError from "./PaginaDeError.tsx";

type ErrorPageProps = {
  /** Vuelve a intentar dibujar la pantalla. Sin él se recarga la página. */
  onReintentar?: () => void;
};

const ErrorPage: FC<ErrorPageProps> = ({ onReintentar }) => (
  <PaginaDeError
    codigo="500"
    icono="alerta"
    titulo="Algo salió mal"
    texto="La pantalla no se pudo mostrar por un error inesperado. Vuelva a intentarlo; si se repite, avise al administrador del módulo."
    acciones={
      <>
        <Button
          variante="primary"
          tamano="sm"
          icono="actualizar"
          onClick={onReintentar ?? (() => window.location.reload())}
        >
          Reintentar
        </Button>
        <ButtonLink to="/home" variante="outline" tamano="sm">
          Volver al inicio
        </ButtonLink>
      </>
    }
  />
);

export default ErrorPage;
