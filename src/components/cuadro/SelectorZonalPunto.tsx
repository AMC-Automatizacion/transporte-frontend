/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: SelectorZonalPunto.tsx
 * Responsabilidad: Filtrado en cascada formulario → zonal → punto, con ADICIONALES.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA CASCADA LA RESUELVE EL SERVIDOR. RN-17: el punto pertenece a la zonal y al
 * formulario, y esa correspondencia es la matriz que sigue pendiente de validación
 * (PV-01). Aquí no se filtra en memoria: al elegir zonal se **pide** la lista.
 *
 * Filtrarla en el cliente exigiría tener la matriz completa, que es justo el dato que
 * nadie ha entregado todavía.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * `ADICIONALES` NO ES UNA FILA DEL CATÁLOGO. INV-08 lo dice explícitamente, y por eso no
 * llega en la lista: es una opción del formulario, habilitada por `permiteCapturaLibre`
 * (RN-20). Solo se ofrece donde el insumo aprobado la contempla.
 */

import type { FC } from "react";

import type {
  PuntoEncuentro,
  TipoControl,
  Zonal,
} from "../../interfaces/Formulario.ts";

/** Valor que marca la captura libre en los dos desplegables. */
export const OPCION_ADICIONALES = "ADICIONALES";

type SelectorZonalPuntoProps = {
  zonales: Zonal[];
  zonalSeleccionada: number | null;
  onZonalChange: (zonalId: number | null) => void;

  puntos: PuntoEncuentro[];
  cargandoPuntos: boolean;
  puntoSeleccionado: string;
  onPuntoChange: (valor: string) => void;
  puntoLibre: string;
  onPuntoLibreChange: (texto: string) => void;

  tiposControl: TipoControl[];
  tipoSeleccionado: string;
  onTipoChange: (valor: string) => void;
  tipoLibre: string;
  onTipoLibreChange: (texto: string) => void;

  permiteCapturaLibre: boolean;
  deshabilitado: boolean;
};

const SelectorZonalPunto: FC<SelectorZonalPuntoProps> = ({
  zonales,
  zonalSeleccionada,
  onZonalChange,
  puntos,
  cargandoPuntos,
  puntoSeleccionado,
  onPuntoChange,
  puntoLibre,
  onPuntoLibreChange,
  tiposControl,
  tipoSeleccionado,
  onTipoChange,
  tipoLibre,
  onTipoLibreChange,
  permiteCapturaLibre,
  deshabilitado,
}) => (
  <>
    <div className="form-control w-full">
      <label
        className="label"
        htmlFor="zonal"
      >
        <span className="label-text font-medium">
          Zonal<span className="text-error ml-1">*</span>
        </span>
      </label>
      <select
        id="zonal"
        className="select select-bordered w-full"
        value={zonalSeleccionada ?? ""}
        disabled={deshabilitado}
        onChange={(e) =>
          onZonalChange(e.target.value ? Number(e.target.value) : null)
        }
      >
        <option value="">Seleccionar…</option>
        {zonales.map((zonal) => (
          <option
            key={zonal.id}
            value={zonal.id}
          >
            {zonal.nombre}
          </option>
        ))}
      </select>
    </div>

    <div className="form-control w-full">
      <label
        className="label"
        htmlFor="punto"
      >
        <span className="label-text font-medium">
          Punto de encuentro<span className="text-error ml-1">*</span>
        </span>
      </label>
      <select
        id="punto"
        className="select select-bordered w-full"
        value={puntoSeleccionado}
        disabled={deshabilitado || zonalSeleccionada === null || cargandoPuntos}
        onChange={(e) => onPuntoChange(e.target.value)}
      >
        {/* Caso 4 del plan: sin zonal, el desplegable invita a elegirla primero en lugar
            de mostrarse vacío, que parecería que el formulario no tiene puntos. */}
        <option value="">
          {zonalSeleccionada === null
            ? "Elija primero una zonal"
            : cargandoPuntos
              ? "Cargando puntos…"
              : "Seleccionar…"}
        </option>
        {puntos.map((punto) => (
          <option
            key={punto.id}
            value={String(punto.id)}
          >
            {punto.nombre}
          </option>
        ))}
        {permiteCapturaLibre && (
          <option value={OPCION_ADICIONALES}>ADICIONALES…</option>
        )}
      </select>

      {puntoSeleccionado === OPCION_ADICIONALES && (
        <input
          type="text"
          className="input input-bordered mt-2 w-full"
          placeholder="Escriba el punto de encuentro"
          maxLength={220}
          value={puntoLibre}
          disabled={deshabilitado}
          onChange={(e) => onPuntoLibreChange(e.target.value)}
        />
      )}
    </div>

    <div className="form-control w-full">
      <label
        className="label"
        htmlFor="tipoControl"
      >
        <span className="label-text font-medium">
          Tipo de control<span className="text-error ml-1">*</span>
        </span>
      </label>
      <select
        id="tipoControl"
        className="select select-bordered w-full"
        value={tipoSeleccionado}
        disabled={deshabilitado}
        onChange={(e) => onTipoChange(e.target.value)}
      >
        <option value="">Seleccionar…</option>
        {tiposControl.map((tipo) => (
          <option
            key={tipo.id}
            value={String(tipo.id)}
          >
            {tipo.nombre}
          </option>
        ))}
        {permiteCapturaLibre && (
          <option value={OPCION_ADICIONALES}>ADICIONALES…</option>
        )}
      </select>

      {tipoSeleccionado === OPCION_ADICIONALES && (
        <input
          type="text"
          className="input input-bordered mt-2 w-full"
          placeholder="Escriba el tipo de control"
          maxLength={220}
          value={tipoLibre}
          disabled={deshabilitado}
          onChange={(e) => onTipoLibreChange(e.target.value)}
        />
      )}
    </div>
  </>
);

export default SelectorZonalPunto;
