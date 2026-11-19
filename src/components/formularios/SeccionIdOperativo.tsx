/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Formularios y catálogos
 * Archivo: SeccionIdOperativo.tsx
 * Responsabilidad: Configurar el Id Operativo de un formulario en su cajón de edición.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * «Prefijo fijo» (siempre el mismo, como OCF u OCPMO) o «Tipo elegible por el usuario» (quien registra
 * elige un tipo y cada tipo tiene su correlativo diario). En tipo elegible: la lista de tipos (código,
 * nombre, orden, activo) y la regla opcional del tipo por defecto (instituciones exactas → un tipo; si
 * no → otro). Es configuración: ningún formulario tiene el comportamiento escrito en el código.
 *
 * Solo en la EDICIÓN. El cambio aplica a los operativos nuevos; los existentes conservan su Id.
 */

import { useEffect, useState, type FC } from "react";

import Boton from "../common/Boton.tsx";
import SeccionDrawer from "../common/SeccionDrawer.tsx";
import SelectorTokens from "../forms/SelectorTokens.tsx";
import type {
  ConfiguracionIdOperativo,
  Institucion,
  TipoOperativo,
} from "../../interfaces/Formulario.ts";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { componerIdentificador, tiposActivos } from "../../utils/tipoOperativo.util.ts";
import { enMayusculas } from "../../utils/formularioAdmin.util.ts";

type SeccionIdOperativoProps = {
  codigoFormulario: string;
  valor: ConfiguracionIdOperativo;
  onCambiar: (valor: ConfiguracionIdOperativo) => void;
  /** El prefijo fijo actual, para decirlo y para proponer el primer tipo. */
  prefijoFijo: string | null;
  /** Elige el prefijo por área o registra por zonas: no admite tipo elegible. */
  numeraPorArea: boolean;
  error: string | null;
  deshabilitado?: boolean;
};

/** Ejemplo con la fecha de hoy, para que el administrador vea el Id que saldría. */
const hoyIso = (): string => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
};

const OpcionModo: FC<{
  nombre: string;
  valor: ConfiguracionIdOperativo["modo"];
  elegido: boolean;
  titulo: string;
  ayuda: string;
  motivoDeshabilitado?: string | null;
  onElegir: () => void;
}> = ({ nombre, valor, elegido, titulo, ayuda, motivoDeshabilitado, onElegir }) => (
  <label
    className={`flex cursor-pointer items-start gap-2 rounded-field border p-3 ${
      elegido ? "border-primary bg-primary/5" : "border-base-300"
    } ${motivoDeshabilitado ? "cursor-not-allowed text-app-disabled" : ""}`}
    title={motivoDeshabilitado ?? undefined}
  >
    <input
      type="radio"
      className="radio radio-primary radio-sm mt-0.5"
      name={nombre}
      value={valor}
      checked={elegido}
      disabled={Boolean(motivoDeshabilitado)}
      onChange={onElegir}
    />
    <span className="flex flex-col">
      <span className="font-semibold text-app-strong">{titulo}</span>
      <span className="text-xs text-app-muted">{motivoDeshabilitado ?? ayuda}</span>
    </span>
  </label>
);

const SeccionIdOperativo: FC<SeccionIdOperativoProps> = ({
  codigoFormulario,
  valor,
  onCambiar,
  prefijoFijo,
  numeraPorArea,
  error,
  deshabilitado = false,
}) => {
  /* Las instituciones del formulario, para la regla (incluye las desactivadas, marcadas). */
  const [instituciones, setInstituciones] = useState<Institucion[]>([]);
  const [errorCatalogo, setErrorCatalogo] = useState<string | null>(null);
  const elegible = valor.modo === "TIPO_ELEGIBLE";
  useEffect(() => {
    // Solo hacen falta para la regla, que existe en «Tipo elegible».
    if (!elegible) return;
    let vigente = true;
    CatalogoCuadroService.obtenerCatalogosAdmin(codigoFormulario)
      .then((catalogos) => {
        if (vigente) setInstituciones(catalogos.instituciones);
      })
      .catch(() => {
        if (vigente) setErrorCatalogo("No se pudieron cargar las instituciones del formulario.");
      });
    return () => {
      vigente = false;
    };
  }, [codigoFormulario, elegible]);

  const activos = tiposActivos(valor).map((tipo) => tipo.codigo);
  const fecha = hoyIso();
  const nombreGrupo = `modo-id-${codigoFormulario}`;

  const cambiarTipo = (indice: number, cambios: Partial<TipoOperativo>) =>
    onCambiar({
      ...valor,
      tipos: valor.tipos.map((tipo, i) => (i === indice ? { ...tipo, ...cambios } : tipo)),
    });

  const elegirModo = (modo: ConfiguracionIdOperativo["modo"]) => {
    if (modo === "TIPO_ELEGIBLE" && valor.tipos.length === 0) {
      onCambiar({
        modo,
        tipos: [{ codigo: prefijoFijo ?? "", nombre: "", orden: 1, activo: true }],
        regla: null,
      });
      return;
    }
    onCambiar({ ...valor, modo });
  };

  return (
    <SeccionDrawer
      titulo="Id Operativo"
      rejilla={false}
      conFalta={Boolean(error)}
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <OpcionModo
            nombre={nombreGrupo}
            valor="PREFIJO_FIJO"
            elegido={!elegible}
            titulo="Prefijo fijo"
            ayuda={`Siempre el mismo prefijo${prefijoFijo ? ` (${prefijoFijo})` : ""}, con su correlativo diario.`}
            motivoDeshabilitado={deshabilitado ? "" : null}
            onElegir={() => elegirModo("PREFIJO_FIJO")}
          />
          <OpcionModo
            nombre={nombreGrupo}
            valor="TIPO_ELEGIBLE"
            elegido={elegible}
            titulo="Tipo elegible por el usuario"
            ayuda="Quien registra elige el tipo; cada tipo tiene su correlativo diario."
            motivoDeshabilitado={
              numeraPorArea
                ? "Este formulario elige el prefijo según el tipo de personal o registra por zonas."
                : deshabilitado
                  ? ""
                  : null
            }
            onElegir={() => elegirModo("TIPO_ELEGIBLE")}
          />
        </div>

        {elegible && (
          <>
            <div className="app-data-table-shell overflow-x-auto">
              <table
                className="app-data-table table table-sm w-full text-sm"
                aria-label="Tipos de operativo"
              >
                <thead>
                  <tr className="text-xs uppercase tracking-[0.12em] text-app-label">
                    <th scope="col">Orden</th>
                    <th scope="col">Código</th>
                    <th scope="col">Nombre</th>
                    <th scope="col">Ejemplo</th>
                    <th scope="col">Activo</th>
                    <th scope="col">
                      <span className="sr-only">Quitar</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {valor.tipos.map((tipo, indice) => (
                    <tr key={indice}>
                      <td>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          aria-label={`Orden del tipo ${indice + 1}`}
                          className="input input-bordered input-sm w-16"
                          value={tipo.orden}
                          disabled={deshabilitado}
                          onChange={(evento) =>
                            cambiarTipo(indice, { orden: Number(evento.target.value) || 1 })
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Código del tipo ${indice + 1}`}
                          className="input input-bordered input-sm w-24 font-mono"
                          maxLength={12}
                          value={tipo.codigo}
                          disabled={deshabilitado}
                          onChange={(evento) =>
                            cambiarTipo(indice, { codigo: enMayusculas(evento.target.value).trim() })
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Nombre del tipo ${indice + 1}`}
                          className="input input-bordered input-sm w-full min-w-40"
                          maxLength={80}
                          value={tipo.nombre}
                          disabled={deshabilitado}
                          onChange={(evento) => cambiarTipo(indice, { nombre: evento.target.value })}
                        />
                      </td>
                      <td className="font-mono text-xs text-app-muted">
                        {tipo.codigo ? componerIdentificador(tipo.codigo, 1, fecha) : "—"}
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          className="toggle toggle-primary toggle-sm"
                          aria-label={`Tipo ${tipo.codigo || indice + 1} activo`}
                          checked={tipo.activo}
                          disabled={deshabilitado}
                          onChange={(evento) => cambiarTipo(indice, { activo: evento.target.checked })}
                        />
                      </td>
                      <td>
                        <Boton
                          tamano="sm"
                          variante="destructiva"
                          deshabilitado={deshabilitado || valor.tipos.length <= 1}
                          aria-label={`Quitar el tipo ${tipo.codigo || indice + 1}`}
                          onClick={() =>
                            onCambiar({
                              ...valor,
                              tipos: valor.tipos.filter((_tipo, i) => i !== indice),
                            })
                          }
                        >
                          Quitar
                        </Boton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Boton
                tamano="sm"
                icono="agregar"
                deshabilitado={deshabilitado || valor.tipos.length >= 20}
                onClick={() =>
                  onCambiar({
                    ...valor,
                    tipos: [
                      ...valor.tipos,
                      { codigo: "", nombre: "", orden: valor.tipos.length + 1, activo: true },
                    ],
                  })
                }
              >
                Agregar tipo
              </Boton>
              <span className="text-xs text-app-muted">
                Debe quedar al menos un tipo activo. Un tipo que ya usan operativos no se quita:
                se desactiva.
              </span>
            </div>

            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                className="checkbox checkbox-primary checkbox-sm mt-0.5"
                checked={valor.regla !== null}
                disabled={deshabilitado}
                onChange={(evento) =>
                  onCambiar({
                    ...valor,
                    regla: evento.target.checked
                      ? {
                          criterio: "INSTITUCIONES_EXACTAS",
                          institucionIds: [],
                          tipoSiCumple: activos[1] ?? activos[0] ?? "",
                          tipoEnOtroCaso: activos[0] ?? "",
                        }
                      : null,
                  })
                }
              />
              <span className="flex flex-col">
                <span className="font-semibold text-app-strong">Regla por defecto</span>
                <span className="text-xs text-app-muted">
                  Propone el tipo según las instituciones a intervenir; quien registra puede
                  cambiarlo. Sin regla, se propone el primer tipo activo.
                </span>
              </span>
            </label>

            {valor.regla && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <SelectorTokens
                    id={`regla-instituciones-${codigoFormulario}`}
                    etiqueta="Si las instituciones son exactamente"
                    obligatorio
                    opciones={instituciones}
                    seleccionadas={valor.regla.institucionIds}
                    onCambio={(ids) =>
                      valor.regla && onCambiar({ ...valor, regla: { ...valor.regla, institucionIds: ids } })
                    }
                    etiquetaCorta={(institucion) => institucion.sigla}
                    etiquetaLarga={(institucion) =>
                      institucion.activo === false
                        ? `${institucion.sigla} · ${institucion.nombre} (inactiva)`
                        : `${institucion.sigla} · ${institucion.nombre}`
                    }
                    marcador="Agregar institución…"
                    deshabilitado={deshabilitado}
                    error={errorCatalogo}
                  />
                </div>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold text-app-label">Entonces</span>
                  <select
                    className="select select-bordered select-sm"
                    value={valor.regla.tipoSiCumple}
                    disabled={deshabilitado}
                    onChange={(evento) =>
                      valor.regla &&
                      onCambiar({ ...valor, regla: { ...valor.regla, tipoSiCumple: evento.target.value } })
                    }
                  >
                    {activos.map((codigo) => (
                      <option
                        key={codigo}
                        value={codigo}
                      >
                        {codigo}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold text-app-label">En cualquier otro caso</span>
                  <select
                    className="select select-bordered select-sm"
                    value={valor.regla.tipoEnOtroCaso}
                    disabled={deshabilitado}
                    onChange={(evento) =>
                      valor.regla &&
                      onCambiar({ ...valor, regla: { ...valor.regla, tipoEnOtroCaso: evento.target.value } })
                    }
                  >
                    {activos.map((codigo) => (
                      <option
                        key={codigo}
                        value={codigo}
                      >
                        {codigo}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </>
        )}

        {error && (
          <span
            role="alert"
            className="text-xs text-error"
          >
            {error}
          </span>
        )}
        <span className="text-xs text-app-muted">
          El cambio aplica a los operativos nuevos. Los existentes conservan su Id.
        </span>
      </div>
    </SeccionDrawer>
  );
};

export default SeccionIdOperativo;
