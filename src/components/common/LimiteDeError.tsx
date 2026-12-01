/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Páginas de error
 * Archivo: LimiteDeError.tsx
 * Responsabilidad: Atrapar el error inesperado de una pantalla al dibujarse y mostrar la página 500
 *                  en su lugar, sin derribar el armazón.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Envuelve el `<Outlet />` de `MainLayout`. Sin él, un error de render desmontaba la aplicación
 * entera y quedaba la pantalla en blanco, sin menú para salir.
 *
 * VUELVE A INTENTAR AL CAMBIAR DE RUTA: `claveReinicio` es la ruta actual y, si cambia, el límite
 * se limpia y dibuja la pantalla nueva. «Reintentar» hace lo mismo sin moverse.
 *
 * Tiene que ser una clase: React solo ofrece `getDerivedStateFromError` a los componentes de clase.
 * Los errores de los manejadores de eventos y de las promesas no llegan aquí; esos ya los dice el
 * servicio de mensajes (`utils/mensaje.ts`).
 */

import { Component, type ErrorInfo, type ReactNode } from "react";

import ErrorPage from "../../pages/errores/ErrorPage.tsx";

type LimiteDeErrorProps = {
  /** Cuando cambia (la ruta), el límite se limpia y vuelve a dibujar a sus hijos. */
  claveReinicio: string;
  children: ReactNode;
};

type LimiteDeErrorEstado = {
  conError: boolean;
  /** La clave con la que se atrapó el error: otra distinta reinicia el límite. */
  claveDelError: string;
};

class LimiteDeError extends Component<LimiteDeErrorProps, LimiteDeErrorEstado> {
  state: LimiteDeErrorEstado = { conError: false, claveDelError: "" };

  static getDerivedStateFromError(): Partial<LimiteDeErrorEstado> {
    return { conError: true };
  }

  static getDerivedStateFromProps(
    props: LimiteDeErrorProps,
    estado: LimiteDeErrorEstado,
  ): Partial<LimiteDeErrorEstado> | null {
    if (estado.conError && estado.claveDelError !== props.claveReinicio) {
      // Se navegó a otra ruta: se olvida el error y se dibuja la pantalla nueva.
      return { conError: false, claveDelError: props.claveReinicio };
    }
    if (!estado.conError && estado.claveDelError !== props.claveReinicio) {
      return { claveDelError: props.claveReinicio };
    }
    return null;
  }

  componentDidCatch(error: Error, informacion: ErrorInfo): void {
    // Queda en la consola para quien diagnostica; a la persona se le muestra la página 500.
    console.error("Error inesperado al dibujar la pantalla", error, informacion.componentStack);
  }

  private readonly reintentar = (): void => {
    this.setState({ conError: false });
  };

  render(): ReactNode {
    if (this.state.conError) return <ErrorPage onReintentar={this.reintentar} />;
    return this.props.children;
  }
}

export default LimiteDeError;
