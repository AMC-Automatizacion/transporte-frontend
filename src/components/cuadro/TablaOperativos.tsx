/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: TablaOperativos.tsx
 * Responsabilidad: Mostrar el resultado inmediato debajo del formulario.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ES EL «RESULTADO INMEDIATO» DE FASE5 §4.1. Quien registra ve la fila aparecer sin
 * cambiar de pantalla: la meta declarada por el Product Owner es registrar un operativo
 * en dos o tres minutos, y navegar a otra vista para comprobar que se guardó cuesta más
 * que el registro entero.
 *
 * NO USA EL COMPONENTE `Table` GENÉRICO, y es deliberado. Aquel resuelve paginación,
 * filtros por columna y acciones por fila contra un `findRecordsFn` que consulta al
 * servidor; aquí las filas son **las que se acaban de registrar en esta sesión**, en
 * memoria, sin paginar ni filtrar. Montarlo pediría la lista al servidor en cada cambio y
 * traería una fila de filtros sobre cuatro registros.
 *
 * `Table` sí es lo correcto para P-02 «Mis operativos» (M-23), que consulta y pagina; y
 * ahí habrá que memoizar `findRecordsFn` con `useCallback`, como advierte el plan.
 */

import type { FC } from "react";

import type { Operativo } from "../../interfaces/Operativo.ts";
import CeldaAlerta from "./CeldaAlerta.tsx";

type TablaOperativosProps = {
  operativos: Operativo[];
};

const TablaOperativos: FC<TablaOperativosProps> = ({ operativos }) => {
  if (operativos.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        Los operativos que registre en esta sesión aparecerán aquí.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="table table-sm">
        <thead>
          <tr>
            <th scope="col">Identificador</th>
            <th scope="col">Horario</th>
            <th scope="col">Personal</th>
            <th scope="col">Zonal</th>
            <th scope="col">Punto</th>
            <th scope="col">Tipo</th>
            <th scope="col">Conductor</th>
            <th scope="col">Observaciones</th>
          </tr>
        </thead>
        <tbody>
          {operativos.map((operativo) => (
            <tr key={operativo.id}>
              <td className="px-2 py-1 align-top font-medium">
                {operativo.identificador}
              </td>
              <td className="px-2 py-1 align-top">{operativo.horario}</td>

              <CeldaAlerta
                alertas={operativo.alertas}
                campo="personal"
              >
                {operativo.personal.length > 0
                  ? operativo.personal
                      .map((persona) => persona.nombre)
                      .join(", ")
                  : null}
              </CeldaAlerta>

              <td className="px-2 py-1 align-top">
                {operativo.zonales.map((zonal) => zonal.nombre).join(", ")}
              </td>

              <CeldaAlerta
                alertas={operativo.alertas}
                campo="puntoEncuentro"
              >
                {operativo.puntoEncuentro?.nombre ?? operativo.puntoLibre}
              </CeldaAlerta>

              <CeldaAlerta
                alertas={operativo.alertas}
                campo="tipoControl"
              >
                {operativo.tipoControl?.nombre ?? operativo.tipoLibre}
              </CeldaAlerta>

              {/* Conductor y placa nacen nulos: solo la DAF los completa (RN-40). */}
              <CeldaAlerta
                alertas={operativo.alertas}
                campo="conductor"
              >
                {null}
              </CeldaAlerta>

              <CeldaAlerta
                alertas={operativo.alertas}
                campo="observaciones"
              >
                {operativo.observaciones}
              </CeldaAlerta>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TablaOperativos;
