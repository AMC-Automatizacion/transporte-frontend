/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobar y firmar el cuadro
 * Archivo: ModalAprobarCuadro.tsx
 * Responsabilidad: «Aprobar cuadro»: resumen, aprobación por departamento, bloqueo, firmante, clave
 *   de la firma electrónica, «Firmando…» y el cuadro firmado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * Al abrirse pide el resumen al servidor (`GET /cuadros/:fecha/aprobacion`, que pone el cuadro al día
 * con las ventanas). La clave se pide UNA vez y no se guarda: vive en el estado del modal mientras
 * está abierto y se borra al cerrarlo o al firmar.
 *
 * SEGÚN EL PROTOTIPO «APROBAR CUADRO» (2026-11-23, plan
 * `transporte-backend/docs/PLAN-aprobar-cuadro-modal.md` F2-F9). Va sobre `MarcoModalAprobacion`:
 *   · cabecera «APROBAR Y FIRMAR · 24/11/2026» / «Aprobar el cuadro AMC-2026-11-24» con ✍;
 *   · tres tarjetas: operativos, formularios sin información (naranja tenue si hay) y alertas;
 *   · «APROBACIÓN POR DEPARTAMENTO» con «N de M aprobados» (M = con Aprobador y con operativos, D2) y
 *     una fila por departamento con su línea y su distintivo en una línea (`aprobacionCuadro.util.ts`);
 *   · BLOQUEO: con un departamento pendiente (la regla del 409 `CIERRE_CON_PENDIENTES`), aviso «No se
 *     puede aprobar todavía…», sin clave, botón apagado y «Esperando a …» en el pie. Si el 409 llega
 *     igual, su texto queda en el modal y se relee el resumen;
 *   · aviso con «Ver vista previa del PDF» (el PDF sin firma, en otra pestaña) y la tarjeta del
 *     firmante, sin vigencia del certificado (no se expone, D4);
 *   · clave con 🔒, «Mostrar / Ocultar», foco al abrir y Enter envía. El rechazo de Auth se muestra
 *     tal cual (regla 7), con el borde rojo; Auth no informa los intentos que quedan (D3);
 *   · «Firmando…»: botón con spinner, campo y Cancelar apagados y sin cierre por ningún camino;
 *   · firmado: el MISMO modal pasa a «AMC-… firmado» con «Descargar PDF firmado» e «Ir a Órdenes de
 *     servicio →» (solo con acceso). La página relee la matriz detrás.
 */

import { useEffect, useRef, useState, type FC, type FormEvent } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import MarcoModalAprobacion from "../common/MarcoModalAprobacion.tsx";
import type {
  CuadroAprobadoFirmado,
  ResumenAprobacionCuadro,
} from "../../interfaces/CuadroDiario.ts";
import { CuadroDiarioService } from "../../services/cuadroDiario.service.ts";
import { DocumentoService } from "../../services/documento.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";
import { presentarError } from "../../utils/errorApi.util.ts";
import { textoOperativoParcial } from "../../utils/aprobacion.util.ts";
import {
  departamentosPendientes,
  DISTINTIVO_DEPARTAMENTO,
  fechaDeCalendario,
  fechaHoraCorta,
  iniciales,
  lineaDeDepartamento,
  listaConY,
  motivoCuadroNoListo,
} from "../../utils/aprobacionCuadro.util.ts";

/** Las clases tenues de cada familia del distintivo. */
const CLASES_FAMILIA = {
  exito: "border-exito-borde bg-exito-fondo text-exito-texto",
  info: "border-info-borde bg-info-fondo text-info-texto",
  aviso: "border-aviso-borde bg-aviso-fondo text-aviso-texto",
  neutro: "border-neutro-borde bg-neutro-fondo text-app-strong",
} as const;

type ModalAprobarCuadroProps = {
  abierto: boolean;
  fecha: string;
  ordenTrabajo: string;
  /** Quien firma: el nombre de la sesión y su rol en la pantalla. */
  firmante: { nombre: string; rol: string };
  /** Si ofrece «Ir a Órdenes de servicio →» al terminar. */
  puedeIrAOrdenes: boolean;
  onCerrar: () => void;
  /** Firmado: la página relee la matriz (el cuadro queda cerrado). */
  onFirmado: (resultado: CuadroAprobadoFirmado) => void;
  onIrAOrdenes: () => void;
  /** El resumen recién leído: la página pone su encabezado al día si el estado cambió. */
  onResumen?: (resumen: ResumenAprobacionCuadro) => void;
};

type Fase = "formulario" | "firmando" | "firmado";

const ModalAprobarCuadro: FC<ModalAprobarCuadroProps> = ({
  abierto,
  fecha,
  ordenTrabajo,
  firmante,
  puedeIrAOrdenes,
  onCerrar,
  onFirmado,
  onIrAOrdenes,
  onResumen,
}) => {
  const [resumen, setResumen] = useState<ResumenAprobacionCuadro | null>(null);
  const [errorResumen, setErrorResumen] = useState<string | null>(null);
  const [lecturas, setLecturas] = useState(0);
  const [contrasena, setContrasena] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [errorClave, setErrorClave] = useState<string | null>(null);
  const [errorFirma, setErrorFirma] = useState<string | null>(null);
  const [fase, setFase] = useState<Fase>("formulario");
  const [firmado, setFirmado] = useState<CuadroAprobadoFirmado | null>(null);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);
  const campoClave = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!abierto) return undefined;
    let vigente = true;
    void CuadroDiarioService.resumenAprobacion(fecha)
      .then((datos) => {
        if (vigente) {
          setResumen(datos);
          setErrorResumen(null);
          onResumen?.(datos);
        }
      })
      .catch((fallo: unknown) => {
        if (vigente) setErrorResumen(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
    // `onResumen` no reinicia la lectura: cuentan la apertura, la fecha y cada relectura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, fecha, lecturas]);

  const pendientes = resumen ? departamentosPendientes(resumen) : [];
  const conPendientes = (resumen?.pendientes ?? 0) > 0;
  const motivoNoListo =
    resumen && !resumen.firma && !resumen.listo
      ? (motivoCuadroNoListo(resumen.estadoCuadro) ?? "El cuadro todavía no se puede aprobar.")
      : null;
  const pideClave = !!resumen && !resumen.firma && resumen.listo && !conPendientes;
  const firmando = fase === "firmando";

  // Foco en la clave en cuanto aparece (y de nuevo tras un rechazo).
  useEffect(() => {
    if (pideClave && fase === "formulario") campoClave.current?.focus();
  }, [pideClave, fase, errorClave]);

  const limpiar = () => {
    // La clave no sobrevive al modal.
    setContrasena("");
    setVerClave(false);
    setErrorClave(null);
    setErrorFirma(null);
    setErrorPdf(null);
    setResumen(null);
    setFirmado(null);
    setFase("formulario");
  };
  const cerrar = () => {
    if (firmando) return;
    limpiar();
    onCerrar();
  };

  const motivoPrincipal = !resumen
    ? errorResumen
      ? "No se pudo leer el resumen del cuadro."
      : "Cargando el resumen…"
    : resumen.firma
      ? "El cuadro ya está aprobado y firmado."
      : motivoNoListo
        ? motivoNoListo
        : conPendientes
          ? `Esperando a ${listaConY(pendientes)}`
          : contrasena === ""
            ? "Escriba la clave de su firma electrónica."
            : null;

  const firmar = async () => {
    if (motivoPrincipal || fase !== "formulario") return;
    setFase("firmando");
    setErrorClave(null);
    setErrorFirma(null);
    try {
      const resultado = await CuadroDiarioService.aprobarFirmar(fecha, contrasena, null);
      setContrasena("");
      setFirmado(resultado);
      setFase("firmado");
      onFirmado(resultado);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setFase("formulario");
      if (error.estado === 409) {
        // Algo cambió mientras el modal estaba abierto: el motivo queda aquí y se relee el resumen.
        setErrorFirma(error.mensaje);
        setLecturas((n) => n + 1);
      } else if (error.estado === 400) {
        // El rechazo de Auth, tal cual: «Contraseña incorrecta», «La firma electrónica ha caducado».
        setErrorClave(error.mensaje);
      } else {
        setErrorFirma(error.mensaje);
      }
    }
  };

  const alEnviar = (evento: FormEvent) => {
    evento.preventDefault();
    void firmar();
  };

  /** El PDF de la matriz: sin firma, en otra pestaña; firmado, como descarga. */
  const pdf = async (firmadoPdf: boolean) => {
    setErrorPdf(null);
    try {
      const documento = await DocumentoService.exportarMatriz(fecha, "pdf");
      if (firmadoPdf) descargarArchivo(documento, `matriz-${fecha}-firmada.pdf`);
      else window.open(URL.createObjectURL(documento), "_blank", "noopener");
    } catch (fallo: unknown) {
      setErrorPdf(presentarError(fallo).mensaje);
    }
  };

  const fechaCorta = fechaDeCalendario(fecha);
  const avisoPdf = errorPdf && (
    <AvisoEnLinea variante="error" titulo="No se pudo abrir el PDF">
      {errorPdf}
    </AvisoEnLinea>
  );

  if (fase === "firmado" && firmado) {
    return (
      <MarcoModalAprobacion
        abierto={abierto}
        icono="✓"
        antetitulo={`CUADRO APROBADO · ${fechaCorta}`}
        titulo={`${firmado.cuadro.ordenTrabajo} firmado`}
        onCerrar={cerrar}
        acciones={
          <>
            <Boton tamano="lg" onClick={() => void pdf(true)}>
              ⬇ Descargar PDF firmado
            </Boton>
            {puedeIrAOrdenes ? (
              <Boton
                tamano="lg"
                variante="exitoRelleno"
                onClick={() => {
                  limpiar();
                  onIrAOrdenes();
                }}
              >
                Ir a Órdenes de servicio →
              </Boton>
            ) : (
              <Boton tamano="lg" variante="primario" onClick={cerrar}>
                Cerrar
              </Boton>
            )}
          </>
        }
      >
        <div className="flex flex-col items-center gap-1 py-2 text-center" data-cuadro-firmado="">
          <span
            aria-hidden="true"
            className="mb-2 flex size-14 items-center justify-center rounded-badge border border-exito-borde bg-exito-fondo text-3xl text-exito-texto"
          >
            ✓
          </span>
          <strong className="text-base text-app-strong">El cuadro quedó aprobado y firmado</strong>
          <span className="text-xs text-app-muted">
            Firmado por {firmado.firma.titular || firmante.nombre} · {fechaHoraCorta(firmado.firma.firmadoEn)}
          </span>
        </div>
        <AvisoEnLinea variante="exito">Edición bloqueada. Ya puede emitir las órdenes de servicio del día.</AvisoEnLinea>
        {avisoPdf}
      </MarcoModalAprobacion>
    );
  }

  const completos = resumen ? resumen.aprobados === resumen.requeridos : false;

  return (
    <MarcoModalAprobacion
      abierto={abierto}
      icono="✍"
      antetitulo={`APROBAR Y FIRMAR · ${fechaCorta}`}
      titulo={`Aprobar el cuadro ${ordenTrabajo}`}
      onCerrar={cerrar}
      bloqueado={firmando}
      nota={conPendientes ? `Esperando a ${listaConY(pendientes)}` : "Esta acción no se puede deshacer"}
      acciones={
        <>
          <Boton
            tamano="lg"
            onClick={cerrar}
            motivoDeshabilitado={firmando ? "Espere a que termine la firma" : null}
          >
            Cancelar
          </Boton>
          <Boton
            tamano="lg"
            variante="exitoRelleno"
            cargando={firmando}
            motivoDeshabilitado={firmando ? null : motivoPrincipal}
            onClick={() => void firmar()}
          >
            {firmando ? "Firmando…" : "✍ Aprobar y firmar"}
          </Boton>
        </>
      }
    >
      {errorResumen && (
        <AvisoEnLinea variante="error" titulo="No se pudo leer el resumen">
          {errorResumen}
        </AvisoEnLinea>
      )}
      {!resumen && !errorResumen && <p className="text-sm text-app-muted">Cargando el resumen…</p>}

      {resumen && (
        <>
          <div className="grid grid-cols-3 gap-2" data-tarjetas-resumen="">
            <div className="rounded-card border border-base-200 px-2.5 py-2">
              <b className="block text-xl leading-tight text-app-strong">{resumen.operativos}</b>
              <span className="text-xs text-app-muted">operativos</span>
            </div>
            <div
              className={`rounded-card border px-2.5 py-2 ${
                resumen.formulariosSinInformacion > 0
                  ? "border-aviso-borde bg-aviso-fondo text-aviso-texto"
                  : "border-base-200 text-app-strong"
              }`}
              data-sin-informacion={resumen.formulariosSinInformacion > 0 || undefined}
            >
              <b className="block text-xl leading-tight">{resumen.formulariosSinInformacion}</b>
              <span className="text-xs">formularios sin información</span>
            </div>
            <div className="rounded-card border border-base-200 px-2.5 py-2">
              <b className="block text-xl leading-tight text-app-strong">{resumen.operativosConAlerta}</b>
              <span className="text-xs text-app-muted">alertas logísticas</span>
            </div>
          </div>

          <section
            className="overflow-hidden rounded-card border border-base-200"
            aria-label="Aprobación por departamento"
          >
            <div className="flex items-center border-b border-base-200 bg-base-200/40 px-3 py-2 text-11 font-bold uppercase tracking-[0.12em] text-app-muted">
              Aprobación por departamento
              <span
                className={`ml-auto font-semibold normal-case tracking-normal ${
                  completos ? "text-exito-texto" : "text-aviso-texto"
                }`}
                data-conteo-aprobados=""
              >
                {resumen.aprobados} de {resumen.requeridos} aprobados
              </span>
            </div>
            <ul className="flex flex-col">
              {resumen.departamentos.map((fila) => {
                const distintivo = DISTINTIVO_DEPARTAMENTO[fila.estado];
                return (
                  <li
                    key={fila.departamento}
                    className="flex items-center gap-2.5 border-b border-base-200 px-3 py-2 last:border-b-0"
                    data-departamento={fila.departamento}
                  >
                    <span className="min-w-0 flex-1">
                      <b className="block text-13 font-semibold text-app-strong">{fila.nombre}</b>
                      <span className="block text-xs text-app-muted">{lineaDeDepartamento(fila)}</span>
                    </span>
                    <span
                      className={`inline-flex h-5.5 shrink-0 items-center whitespace-nowrap rounded-badge border px-2 text-xs font-semibold ${CLASES_FAMILIA[distintivo.familia]}`}
                      data-distintivo=""
                    >
                      {distintivo.texto}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {(resumen.operativosParciales?.length ?? 0) > 0 && (
            <AvisoEnLinea variante="advertencia" titulo="Operativos con aprobación parcial">
              <ul className="flex flex-col gap-1" aria-label="Operativos con aprobación parcial">
                {resumen.operativosParciales?.map((operativo) => (
                  <li key={operativo.identificador}>{textoOperativoParcial(operativo)}</li>
                ))}
              </ul>
            </AvisoEnLinea>
          )}

          {resumen.firma && <AvisoEnLinea variante="exito">El cuadro ya está aprobado y firmado.</AvisoEnLinea>}

          {motivoNoListo && (
            <AvisoEnLinea variante="advertencia" titulo="Todavía no se puede aprobar" rol="alert">
              {motivoNoListo}
            </AvisoEnLinea>
          )}

          {!motivoNoListo && !resumen.firma && conPendientes && (
            <AvisoEnLinea variante="advertencia" rol="alert">
              <span data-bloqueo-pendientes="">
                <b>No se puede aprobar todavía.</b> {listaConY(pendientes)}{" "}
                {pendientes.length === 1 ? "aún no aprueba su parte" : "aún no aprueban su parte"}.{" "}
                {pendientes.length === 1 ? "Cuando lo haga" : "Cuando lo hagan"}, podrá firmar el cuadro.
              </span>
            </AvisoEnLinea>
          )}

          {pideClave && (
            <>
              <AvisoEnLinea variante="info">
                Al firmar, el cuadro queda <b>bloqueado para edición</b> y se habilita la emisión de órdenes de
                servicio.
                {resumen.formulariosSinInformacion > 0 &&
                  ` Los ${resumen.formulariosSinInformacion} formularios sin información quedan con constancia en el PDF.`}{" "}
                <button
                  type="button"
                  className="cursor-pointer font-semibold text-primary"
                  onClick={() => void pdf(false)}
                >
                  Ver vista previa del PDF
                </button>
              </AvisoEnLinea>

              <div
                className="flex items-center gap-2.5 rounded-card border border-base-200 bg-base-200/40 px-3 py-2 text-xs"
                data-firmante=""
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-badge bg-primary text-xs font-bold text-primary-content"
                >
                  {iniciales(firmante.nombre)}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-13 text-app-strong">{firmante.nombre}</b>
                  <span className="text-app-muted">{firmante.rol}</span>
                </span>
              </div>

              <form onSubmit={alEnviar} className="flex flex-col gap-1" data-form-clave="">
                <label htmlFor="clave-firma-cuadro" className="text-13 font-semibold text-app-strong">
                  Clave de su firma electrónica<span className="ml-1 text-error">*</span>
                </label>
                <div
                  className={`flex h-10 items-center rounded-control border bg-base-100 pr-1 pl-3 focus-within:border-primary ${
                    errorClave ? "border-error" : "border-base-300"
                  }`}
                  data-campo-clave=""
                  data-error={errorClave ? "" : undefined}
                >
                  <span aria-hidden="true" className="mr-2 text-app-muted">
                    🔒
                  </span>
                  <input
                    ref={campoClave}
                    id="clave-firma-cuadro"
                    type={verClave ? "text" : "password"}
                    autoComplete="off"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm tracking-widest outline-none"
                    aria-invalid={errorClave ? true : undefined}
                    aria-describedby="ayuda-clave-firma-cuadro"
                    value={contrasena}
                    maxLength={200}
                    disabled={firmando}
                    onChange={(evento) => {
                      setContrasena(evento.target.value);
                      setErrorClave(null);
                    }}
                  />
                  <button
                    type="button"
                    className="cursor-pointer px-2 py-1.5 text-xs font-semibold text-app-muted"
                    aria-pressed={verClave}
                    disabled={firmando}
                    onClick={() => setVerClave((ver) => !ver)}
                  >
                    {verClave ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
                {errorClave ? (
                  <span id="ayuda-clave-firma-cuadro" className="text-xs text-error" role="alert">
                    ⚠ {errorClave}
                  </span>
                ) : (
                  <span id="ayuda-clave-firma-cuadro" className="text-xs text-app-muted">
                    Se usa una sola vez para firmar y no se guarda.
                  </span>
                )}
              </form>
            </>
          )}
        </>
      )}

      {errorFirma && (
        <AvisoEnLinea variante="error" titulo="No se pudo firmar el cuadro" rol="alert">
          {errorFirma} El cuadro no cambió de estado.
        </AvisoEnLinea>
      )}
      {avisoPdf}
    </MarcoModalAprobacion>
  );
};

export default ModalAprobarCuadro;
