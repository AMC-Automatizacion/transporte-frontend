/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobar y firmar el cuadro
 * Archivo: ModalAprobarCuadro.tsx
 * Responsabilidad: Confirmar «Aprobar cuadro»: resumen, los departamentos que faltan y la clave de la firma.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A LA CONFIRMACIÓN DE «CERRAR CUADRO».
 *
 * Al abrirse pide el resumen al servidor (`GET /cuadros/:fecha/aprobacion`): cada departamento
 * con su estado (aprobado, en revisión, devuelto, sin información), los formularios sin
 * información y los operativos con alerta logística. La clave del certificado se pide UNA vez y no
 * se guarda: vive en el estado del modal mientras está abierto y se borra al cerrarlo.
 *
 * DESDE EL 2026-11-17 NO SE FIRMA CON PENDIENTES (decisión del negocio): todo departamento con
 * operativos debe estar aprobado, también el que no tiene Aprobador. Antes se podía firmar igual con
 * un motivo; ahora el modal dice cuáles faltan y «Aprobar y firmar» queda apagado (el servidor
 * respondería 409 `CIERRE_CON_PENDIENTES`).
 *
 * Si la firma falla (clave incorrecta, Auth sin responder), el cuadro no cambia: el motivo del
 * servidor se dice dentro del mismo modal, tal cual (regla 7), y el botón pasa a «Reintentar».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Insignia, { type VarianteInsignia } from "../common/Insignia.tsx";
import MensajeModal from "../common/MensajeModal.tsx";
import type {
  CuadroAprobadoFirmado,
  EstadoDepartamentoResumen,
  ResumenAprobacionCuadro,
} from "../../interfaces/CuadroDiario.ts";
import { CuadroDiarioService } from "../../services/cuadroDiario.service.ts";
import { presentarError } from "../../utils/errorApi.util.ts";
import { textoOperativoParcial } from "../../utils/aprobacion.util.ts";

/** Por qué «Aprobar y firmar» está apagado con departamentos sin aprobar (2026-11-17). */
export const MOTIVO_PENDIENTES =
  "Todos los departamentos con operativos deben tener la jornada aprobada.";

/** Cada estado de departamento, con símbolo y palabra (regla 6). */
const DISTINTIVO: Record<EstadoDepartamentoResumen, { variante: VarianteInsignia; texto: string }> = {
  APROBADO: { variante: "exito", texto: "✓ Aprobado" },
  EN_REVISION: { variante: "info", texto: "⟳ En revisión" },
  DEVUELTO: { variante: "aviso", texto: "↩ Devuelto" },
  BORRADOR: { variante: "aviso", texto: "✎ Sin enviar" },
  SIN_INFORMACION: { variante: "neutro", texto: "Sin información" },
  SIN_APROBADOR: { variante: "aviso", texto: "Sin Aprobador" },
};

type ModalAprobarCuadroProps = {
  abierto: boolean;
  fecha: string;
  ordenTrabajo: string;
  onCancelar: () => void;
  onAprobado: (resultado: CuadroAprobadoFirmado) => void;
};

const ModalAprobarCuadro: FC<ModalAprobarCuadroProps> = ({
  abierto,
  fecha,
  ordenTrabajo,
  onCancelar,
  onAprobado,
}) => {
  const [resumen, setResumen] = useState<ResumenAprobacionCuadro | null>(null);
  const [errorResumen, setErrorResumen] = useState<string | null>(null);
  const [contrasena, setContrasena] = useState("");
  const [intentado, setIntentado] = useState(false);
  const [errorFirma, setErrorFirma] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return undefined;
    let vigente = true;
    void CuadroDiarioService.resumenAprobacion(fecha)
      .then((datos) => {
        if (vigente) {
          setResumen(datos);
          setErrorResumen(null);
        }
      })
      .catch((fallo: unknown) => {
        if (vigente) setErrorResumen(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [abierto, fecha]);

  const limpiarYCancelar = () => {
    // La clave no sobrevive al modal.
    setContrasena("");
    setIntentado(false);
    setErrorFirma(null);
    setResumen(null);
    onCancelar();
  };

  const conPendientes = (resumen?.pendientes ?? 0) > 0;
  const faltaClave = contrasena === "";

  const aprobar = async () => {
    try {
      const resultado = await CuadroDiarioService.aprobarFirmar(fecha, contrasena, null);
      setContrasena("");
      setIntentado(false);
      setErrorFirma(null);
      setResumen(null);
      onAprobado(resultado);
    } catch (fallo: unknown) {
      // El cuadro no cambió: el motivo se dice aquí y se puede reintentar sin volver a abrir.
      setErrorFirma(presentarError(fallo).mensaje);
    }
  };

  const motivoPrincipal = !resumen
    ? errorResumen
      ? "No se pudo leer el resumen del cuadro."
      : "Cargando el resumen…"
    : resumen.firma
      ? "El cuadro ya está aprobado y firmado."
      : !resumen.listo
        ? "Las ventanas de carga siguen abiertas: el cuadro todavía no se puede aprobar."
        : conPendientes
          ? MOTIVO_PENDIENTES
          : null;

  return (
    <MensajeModal
      abierto={abierto}
      variante="advertencia"
      titulo="¿Aprobar y firmar el cuadro del día?"
      mensaje={`Se aprobará ${ordenTrabajo} con su firma electrónica. Quedará bloqueado para edición y se habilitará la emisión de órdenes de servicio.`}
      textoPrincipal={errorFirma ? "Reintentar" : "Aprobar y firmar"}
      motivoPrincipal={motivoPrincipal}
      validar={() => {
        setIntentado(true);
        return !faltaClave;
      }}
      onPrincipal={aprobar}
      onSecundario={limpiarYCancelar}
    >
      <div className="flex w-full flex-col gap-3 text-left">
        {errorResumen && (
          <AvisoEnLinea variante="error" titulo="No se pudo leer el resumen">
            {errorResumen}
          </AvisoEnLinea>
        )}

        {resumen && (
          <>
            <ul className="flex flex-col gap-1 text-sm" aria-label="Departamentos">
              {resumen.departamentos.map((fila) => (
                <li key={fila.departamento} className="flex items-center justify-between gap-2">
                  <span className="text-app-strong">
                    {fila.nombre}
                    <span className="block text-xs text-app-muted">{fila.texto}</span>
                  </span>
                  <Insignia variante={DISTINTIVO[fila.estado].variante}>
                    {DISTINTIVO[fila.estado].texto}
                  </Insignia>
                </li>
              ))}
            </ul>
            <p className="text-sm text-app-strong">
              {resumen.formulariosSinInformacion}{" "}
              {resumen.formulariosSinInformacion === 1
                ? "formulario sin información"
                : "formularios sin información"}{" "}
              · {resumen.operativosConAlerta}{" "}
              {resumen.operativosConAlerta === 1
                ? "operativo con alerta logística"
                : "operativos con alerta logística"}
            </p>

            {/*
              APROBACIÓN POR PERSONA (2026-11-19): los operativos compartidos que solo aprobó una
              parte. No bloquean por sí mismos (el bloqueo es el de los pendientes, que ya los incluye).
            */}
            {(resumen.operativosParciales?.length ?? 0) > 0 && (
              <AvisoEnLinea variante="advertencia" titulo="Operativos con aprobación parcial">
                <ul className="flex flex-col gap-1" aria-label="Operativos con aprobación parcial">
                  {resumen.operativosParciales?.map((operativo) => (
                    <li key={operativo.identificador}>
                      {textoOperativoParcial(operativo)}
                    </li>
                  ))}
                </ul>
              </AvisoEnLinea>
            )}

            {conPendientes && (
              <AvisoEnLinea variante="error" titulo="No se puede aprobar y firmar todavía" rol="alert">
                {resumen.pendientes === 1
                  ? "Un departamento con operativos no tiene la jornada aprobada."
                  : `${resumen.pendientes} departamentos con operativos no tienen la jornada aprobada.`}{" "}
                La matriz se firma cuando todos están aprobados.
              </AvisoEnLinea>
            )}

            {!resumen.firma && resumen.listo && !conPendientes && (
              <label className="flex flex-col gap-1">
                <span className="label-text">
                  Clave de su firma electrónica<span className="ml-1 text-error">*</span>
                </span>
                <input
                  type="password"
                  autoComplete="off"
                  className={`input input-bordered w-full ${intentado && faltaClave ? "input-error" : ""}`}
                  aria-label="Clave de su firma electrónica"
                  aria-invalid={(intentado && faltaClave) || undefined}
                  value={contrasena}
                  maxLength={200}
                  onChange={(evento) => setContrasena(evento.target.value)}
                />
                <span className="text-xs text-app-muted">
                  Se usa una sola vez para firmar y no se guarda.
                </span>
                {intentado && faltaClave && (
                  <span className="text-xs text-error" role="alert">
                    Escriba la clave de su firma electrónica.
                  </span>
                )}
              </label>
            )}
          </>
        )}

        {errorFirma && (
          <AvisoEnLinea variante="error" titulo="No se pudo firmar el cuadro" rol="alert">
            {errorFirma} El cuadro no cambió de estado.
          </AvisoEnLinea>
        )}
      </div>
    </MensajeModal>
  );
};

export default ModalAprobarCuadro;
