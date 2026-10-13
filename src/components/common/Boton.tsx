/**
 * App: Cuadro de Colores
 * M�dulo: N/A
 * Feature: Boton
 * Archivo: Boton.tsx
 * Responsabilidad: Renderizar el bot�n corespondiente a las configuraciones enviadas
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 */
import { type FC } from "react";
import Iconos, { type NombreIcono } from "./Iconos.tsx";

type BotonProps = {
  indicativo?: { activo: boolean; cantidad: number };
  deshabilitado: boolean;
  estilos: string;
  /** Tipado: el nombre lo valida el compilador (regla 13). */
  icono?: NombreIcono;
  label?: string;
  onClick?: () => void;
  texto: string;
  /**
   * Disparador de un menú (2026-10-13): anuncia que abre una lista y si está abierta. Sin él, el
   * botón queda como antes.
   */
  expandido?: boolean;
};

const Boton: FC<BotonProps> = ({
  indicativo,
  deshabilitado,
  estilos,
  icono,
  label,
  onClick,
  texto,
  expandido,
}) => {


  return (
    <>
      <button
        onClick={onClick}
        className={estilos}
        disabled={deshabilitado}
        title={label}
        // Sin texto visible, el rótulo es su nombre accesible (el icono va `aria-hidden`).
        aria-label={texto ? undefined : label}
        aria-haspopup={expandido === undefined ? undefined : "menu"}
        aria-expanded={expandido}
      >
        <Iconos nombre={icono} />
        {texto && <span>{texto}</span>}
        {indicativo?.activo && indicativo.cantidad > 0 && (
          <div className="badge badge-warning badge-xs absolute top-0 right-0">
            {indicativo.cantidad > 5 ? "+5" : indicativo.cantidad}
          </div>
        )}
      </button>
    </>
  );
};

export default Boton;
