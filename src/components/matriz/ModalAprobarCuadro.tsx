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
 *   · FLUJO SECUENCIAL (2026-12-11): con `transportePendiente` (la regla del 409
 *     `TRANSPORTE_PENDIENTE`), el mismo bloqueo con «La DAF aún no carga conductor y vehículo…» y
 *     «Esperando a la DAF» en el pie; lo que la DAF marcó «Sin cubrir» no bloquea y se lista con
 *     su motivo («Sin transporte de la DAF», `data-sin-cubrir`). Con la lista de lo que falta no se
 *     muestra además el estado del cuadro («La DAF todavía no finaliza…»), que ya lo implica;
 *   · aviso con «Ver vista previa del PDF» (el PDF sin firma, en otra pestaña) y la tarjeta del
 *     firmante, sin vigencia del certificado (no se expone, D4);
 *   · clave con 🔒, «Mostrar / Ocultar», foco al abrir y Enter envía. El rechazo de Auth se muestra
 *     tal cual (regla 7), con el borde rojo; Auth no informa los intentos que quedan (D3);
 *   · «Firmando…»: botón con spinner, campo y Cancelar apagados y sin cierre por ningún camino;
 *   · firmado: el MISMO modal pasa a «AMC-… firmado» con «Descargar PDF firmado» e «Ir a Órdenes de
 *     servicio →» (solo con acceso). La página relee la matriz detrás.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Modal` estándar (36rem) con el antetítulo como kicker;
 * el resumen, la aprobación por departamento y la firma en `Card`; los avisos en `Alert` (la vista
 * previa del PDF es la acción del aviso); los distintivos en `Badge`; la clave en `Field`; el pie con
 * `ModalButton`: Cancelar en rojo y «Aprobar y firmar» en verde (`firmar`). Firmado: «Ir a Órdenes
 * de servicio →» en azul (`guardar`, la acción principal que sigue) y la descarga en secundario.
 * Las horas, en 12 horas («24/11/2026 2:05 PM»).
 */

import { useEffect, useRef, useState, type FC, type FormEvent } from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Card from "../ui/Card.tsx";
import Field from "../ui/Field.tsx";
import Modal from "../ui/Modal.tsx";
import ModalButton from "../ui/ModalButton.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import type { VarianteBadge } from "../ui/estados.ts";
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
  textoEsperaDaf,
} from "../../utils/aprobacionCuadro.util.ts";

/** La familia del distintivo de cada departamento. */
type FamiliaDistintivo = (typeof DISTINTIVO_DEPARTAMENTO)[keyof typeof DISTINTIVO_DEPARTAMENTO]["familia"];

/** La variante del `Badge` del DS para cada familia del distintivo. */
const VARIANTE_FAMILIA: Record<FamiliaDistintivo, VarianteBadge> = {
  exito: "success",
  info: "info",
  aviso: "warning",
  neutro: "ghost",
};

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
  const transportePendiente = resumen?.transportePendiente ?? [];
  const esperaDaf = transportePendiente.length > 0;
  const esperando = conPendientes
    ? `Esperando a ${listaConY(pendientes)}`
    : esperaDaf
      ? "Esperando a la DAF"
      : null;
  const motivoNoListo =
    resumen && !resumen.firma && !resumen.listo && !esperaDaf
      ? (motivoCuadroNoListo(resumen.estadoCuadro) ?? "El cuadro todavía no se puede aprobar.")
      : null;
  const pideClave = !!resumen && !resumen.firma && resumen.listo && !esperando;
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
        : esperando
          ? esperando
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
    <Alert variante="error" titulo="No se pudo abrir el PDF">
      {errorPdf}
    </Alert>
  );

  if (fase === "firmado" && firmado) {
    return (
      <Modal
        abierto={abierto}
        icono="✓"
        kicker={`CUADRO APROBADO · ${fechaCorta}`}
        titulo={`${firmado.cuadro.ordenTrabajo} firmado`}
        ancho="estandar"
        onCerrar={cerrar}
        pie={
          <>
            <ModalButton accion="secundario" onClick={() => void pdf(true)}>
              ⬇ Descargar PDF firmado
            </ModalButton>
            {puedeIrAOrdenes ? (
              <ModalButton
                accion="guardar"
                onClick={() => {
                  limpiar();
                  onIrAOrdenes();
                }}
              >
                Ir a Órdenes de servicio →
              </ModalButton>
            ) : (
              <ModalButton accion="secundario" onClick={cerrar}>
                Cerrar
              </ModalButton>
            )}
          </>
        }
      >
        <Card>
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
        </Card>
        <Alert variante="success">Edición bloqueada. Ya puede emitir las órdenes de servicio del día.</Alert>
        {avisoPdf}
      </Modal>
    );
  }

  const completos = resumen ? resumen.aprobados === resumen.requeridos : false;

  return (
    <Modal
      abierto={abierto}
      icono="✍"
      kicker={`APROBAR Y FIRMAR · ${fechaCorta}`}
      titulo={`Aprobar el cuadro ${ordenTrabajo}`}
      ancho="estandar"
      onCerrar={cerrar}
      bloqueado={firmando}
      notaPie={esperando ?? "Esta acción no se puede deshacer"}
      pie={
        <>
          <ModalButton
            accion="cancelar"
            onClick={cerrar}
            motivoDeshabilitado={firmando ? "Espere a que termine la firma" : null}
          >
            Cancelar
          </ModalButton>
          <ModalButton
            accion="firmar"
            cargando={firmando}
            motivoDeshabilitado={firmando ? null : motivoPrincipal}
            onClick={() => void firmar()}
          >
            {firmando ? "Firmando…" : "✍ Aprobar y firmar"}
          </ModalButton>
        </>
      }
    >
      {errorResumen && (
        <Alert variante="error" titulo="No se pudo leer el resumen">
          {errorResumen}
        </Alert>
      )}
      {!resumen && !errorResumen && <Skeleton filas={3} etiqueta="Cargando el resumen…" />}

      {resumen && (
        <>
          <Card titulo="Resumen">
            <div className="grid grid-cols-3 gap-2" data-tarjetas-resumen="">
              <div className="rounded-card border border-base-200 bg-base-100 px-2.5 py-2">
                <b className="block text-xl leading-tight text-app-strong">{resumen.operativos}</b>
                <span className="text-xs text-app-muted">operativos</span>
              </div>
              <div
                className={`rounded-card border px-2.5 py-2 ${
                  resumen.formulariosSinInformacion > 0
                    ? "border-aviso-borde bg-aviso-fondo text-aviso-texto"
                    : "border-base-200 bg-base-100 text-app-strong"
                }`}
                data-sin-informacion={resumen.formulariosSinInformacion > 0 || undefined}
              >
                <b className="block text-xl leading-tight">{resumen.formulariosSinInformacion}</b>
                <span className="text-xs">formularios sin información</span>
              </div>
              <div className="rounded-card border border-base-200 bg-base-100 px-2.5 py-2">
                <b className="block text-xl leading-tight text-app-strong">{resumen.operativosConAlerta}</b>
                <span className="text-xs text-app-muted">alertas logísticas</span>
              </div>
            </div>
          </Card>

          <Card
            titulo="Aprobación por departamento"
            accion={
              <span
                className={`shrink-0 text-xs font-semibold ${completos ? "text-exito-texto" : "text-aviso-texto"}`}
                data-conteo-aprobados=""
              >
                {resumen.aprobados} de {resumen.requeridos} aprobados
              </span>
            }
          >
            <ul className="flex flex-col">
              {resumen.departamentos.map((fila) => {
                const distintivo = DISTINTIVO_DEPARTAMENTO[fila.estado];
                return (
                  <li
                    key={fila.departamento}
                    className="flex items-center gap-2.5 border-b border-base-200 py-2 last:border-b-0"
                    data-departamento={fila.departamento}
                  >
                    <span className="min-w-0 flex-1">
                      <b className="block text-13 font-semibold text-app-strong">{fila.nombre}</b>
                      <span className="block text-xs text-app-muted">{lineaDeDepartamento(fila)}</span>
                    </span>
                    <span className="shrink-0" data-distintivo="">
                      <Badge variante={VARIANTE_FAMILIA[distintivo.familia]}>{distintivo.texto}</Badge>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {(resumen.operativosParciales?.length ?? 0) > 0 && (
            <Alert variante="warning" titulo="Operativos con aprobación parcial">
              <ul className="flex flex-col gap-1" aria-label="Operativos con aprobación parcial">
                {resumen.operativosParciales?.map((operativo) => (
                  <li key={operativo.identificador}>{textoOperativoParcial(operativo)}</li>
                ))}
              </ul>
            </Alert>
          )}

          {resumen.firma && <Alert variante="success">El cuadro ya está aprobado y firmado.</Alert>}

          {motivoNoListo && (
            <Alert variante="warning" titulo="Todavía no se puede aprobar" rol="alert">
              {motivoNoListo}
            </Alert>
          )}

          {!motivoNoListo && !resumen.firma && conPendientes && (
            <Alert variante="warning" rol="alert">
              <span data-bloqueo-pendientes="">
                <b>No se puede aprobar todavía.</b> {listaConY(pendientes)}{" "}
                {pendientes.length === 1 ? "aún no aprueba su parte" : "aún no aprueban su parte"}.{" "}
                {pendientes.length === 1 ? "Cuando lo haga" : "Cuando lo hagan"}, podrá firmar el cuadro.
              </span>
            </Alert>
          )}

          {!resumen.firma && esperaDaf && (
            <Alert variante="warning" rol="alert">
              <span data-bloqueo-transporte="">
                <b>No se puede aprobar todavía.</b> {textoEsperaDaf(transportePendiente)} Cuando termine, podrá
                firmar el cuadro.
              </span>
            </Alert>
          )}

          {(resumen.sinCubrir?.length ?? 0) > 0 && (
            <Alert variante="info" titulo="Sin transporte de la DAF">
              <ul className="flex flex-col gap-1" data-sin-cubrir="">
                {resumen.sinCubrir?.map((fila) => (
                  <li key={fila.identificador}>
                    <b className="app-id">{fila.identificador}</b> · {fila.motivo}
                  </li>
                ))}
              </ul>
            </Alert>
          )}

          {pideClave && (
            <>
              <Alert
                variante="info"
                accion={{ texto: "Ver vista previa del PDF", onClick: () => void pdf(false) }}
              >
                Al firmar, el cuadro queda <b>bloqueado para edición</b> y se habilita la emisión de órdenes de
                servicio.
                {resumen.formulariosSinInformacion > 0 &&
                  ` Los ${resumen.formulariosSinInformacion} formularios sin información quedan con constancia en el PDF.`}
              </Alert>

              <Card titulo="Firma electrónica">
                <div className="flex items-center gap-2.5 text-xs" data-firmante="">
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

                <form onSubmit={alEnviar} data-form-clave="">
                  <Field
                    etiqueta="Clave de su firma electrónica"
                    obligatorio
                    htmlFor="clave-firma-cuadro"
                    error={errorClave}
                    anunciarError
                    ayuda="Se usa una sola vez para firmar y no se guarda."
                    vincular={false}
                  >
                    <div
                      className={`flex h-ctl-md items-center rounded-field border bg-base-100 pr-1 pl-3 focus-within:border-primary ${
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
                        aria-describedby={errorClave ? "clave-firma-cuadro-error" : "clave-firma-cuadro-ayuda"}
                        aria-required
                        value={contrasena}
                        maxLength={200}
                        disabled={firmando}
                        onChange={(evento) => {
                          setContrasena(evento.target.value);
                          setErrorClave(null);
                        }}
                      />
                      <Button
                        variante="ghost"
                        tamano="sm"
                        aria-pressed={verClave}
                        deshabilitado={firmando}
                        onClick={() => setVerClave((ver) => !ver)}
                      >
                        {verClave ? "Ocultar" : "Mostrar"}
                      </Button>
                    </div>
                  </Field>
                </form>
              </Card>
            </>
          )}
        </>
      )}

      {errorFirma && (
        <Alert variante="error" titulo="No se pudo firmar el cuadro" rol="alert">
          {errorFirma} El cuadro no cambió de estado.
        </Alert>
      )}
      {avisoPdf}
    </Modal>
  );
};

export default ModalAprobarCuadro;
