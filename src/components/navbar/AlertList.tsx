/**
 * Microservicio: resolucion
 * Módulo: N/A
 * Feature: Avisos del sistema
 * Archivo: AlertList.tsx
 * Responsabilidad: Renderiza las alertas que se presentarán en el Navbar
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 */
import { type FC } from "react";
import type { Alert } from "../../interfaces/Alert";
import BadgePriority from "../common/BadgePriority";

type AlertListProps = {
  items: Alert[];
};

//TODO: Evaluar en que condiciones tenga que deshabilitar los items
const AlertList: FC<AlertListProps> = ({ items }) => {
  if (!items.length) {
    return <li> Sin notificaciones por leer </li>;
  }

  return (
    <>
      {items.map((item, index) => (
        <li
          key={index}
          onClick={() => console.log("click")}
          // className="menu-disabled"
        >
          <div className="card w-full bg-base-100 card-xs shadow-sm mb-1 cursor-default">
            <div className="w-full card-body text-wrap gap-0 p-0">
              <h3 className="card-title gap-0">{item.title}</h3>
              <div className="justify-start">
                <BadgePriority
                  text={item.priority}
                  priority={item.priority}
                />
                <BadgePriority text={item.elapsedTime} />
              </div>
              <p className="w-96 truncate">{item.message}</p>
              <div className="card-actions justify-end">
                <button className="btn btn-xs btn-info">Ver</button>
              </div>
            </div>
          </div>
        </li>
      ))}
      <a className="link link-hover ml-3 mt-2 mb-2">Ver más</a>
    </>
  );
};

export default AlertList;
