/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: LimiteErrorReporte.tsx
 * Responsabilidad: Atrapar la excepción al pintar una parte de Reportes y mostrar el aviso de error
 *                  con [Reintentar], nunca la pantalla en blanco.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UNA PARTE QUE FALLA NO TUMBA LA PÁGINA. Sin este límite, una excepción al pintar (un `.map`
 * sobre un campo que no llegó, por ejemplo) desmonta todo el árbol de React y la pantalla queda en
 * blanco, sin menú. Desde el generador (2026-11-10) envuelve por separado el generador y el centro
 * de descargas: si uno falla, en su lugar va el `AvisoEnLinea` de error con [Reintentar] y el otro
 * sigue disponible.
 *
 * Es una CLASE porque React solo atrapa errores de pintado con `getDerivedStateFromError`; no hay
 * gancho equivalente. Se reinicia cambiando su `key` (otro reporte, otros filtros) o con [Reintentar],
 * que además pide el reporte de nuevo (`onReintentar`).
 *
 * El error técnico no se muestra (regla 7: lo que el servidor no redactó para nadie no va como
 * mensaje); queda en la consola de desarrollo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Component, type ErrorInfo, type ReactNode } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";

type Props = {
  /** Lo que se intentó mostrar, como lo dice el aviso: «el generador de reportes». */
  titulo: string;
  /** Vuelve a pedir los datos, además de volver a pintar. */
  onReintentar: () => void;
  children: ReactNode;
};

type Estado = { fallo: boolean };

class LimiteErrorReporte extends Component<Props, Estado> {
  state: Estado = { fallo: false };

  static getDerivedStateFromError(): Estado {
    return { fallo: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error("Falló al pintar Reportes", error, info.componentStack);
    }
  }

  private reintentar = (): void => {
    this.setState({ fallo: false });
    this.props.onReintentar();
  };

  render(): ReactNode {
    if (!this.state.fallo) return this.props.children;
    return (
      <AvisoEnLinea
        variante="error"
        titulo={`No se pudo mostrar ${this.props.titulo}`}
        accion={
          <Boton variante="secundario" tamano="sm" onClick={this.reintentar}>
            Reintentar
          </Boton>
        }
      >
        Esta parte de la pantalla falló al mostrarse. Lo demás sigue disponible.
      </AvisoEnLinea>
    );
  }
}

export default LimiteErrorReporte;
