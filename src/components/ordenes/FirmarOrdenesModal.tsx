/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica
 * Archivo: FirmarOrdenesModal.tsx
 * Responsabilidad: Firmar una o varias órdenes con la firma electrónica del Director: confirmar qué
 *   se firma, pedir UNA vez la clave, mostrar el avance orden por orden y el resultado, con reintento
 *   solo de las fallidas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-23
 *
 * PLAN `transporte-backend/docs/PLAN-firmar-ordenes-modal.md` (prototipo «Firmar órdenes»). Reemplaza
 * a `ModalFirmarLote`, `CajonAvanceFirma` y `ModalFirmarOrdenes`: un solo componente para la página
 * («Firmar pendientes») y el cajón del operativo («Firmar órdenes»). Los dos caminos firman por el
 * lote del servidor (`POST /ordenes-servicio/firmar-lote`, 202) y leen su avance cada 1,5 s.
 *
 *   · CLAVE: tarjetas (órdenes, departamentos, sin transporte), lista por departamento plegable y el
 *     aviso del lote; con una sola orden, su tarjeta (número, Funcionario, Horario, Conductor, Placa)
 *     y el aviso si le falta transporte. Firmante y clave con 🔒, «Mostrar / Ocultar», foco al abrir
 *     y Enter. El servidor verifica la clave ANTES de firmar la primera: un 400 se dice bajo el campo
 *     («Clave incorrecta. No se firmó ninguna orden.»). Auth no informa los intentos (D1);
 *   · FIRMANDO: barra «Firmando X de N…», «No cierre esta ventana» y el estado de cada fila; sin ✕,
 *     Escape ni velo;
 *   · RESULTADO: con fallidas, «X de N órdenes firmadas», tarjetas, aviso de error y las fallidas
 *     primero con su motivo; «↻ Reintentar N» vuelve a la clave SOLO con esas
 *     (`…/firmar-lote/:loteId/reintentar`). Todo firmado: aviso de éxito y «✉ Enviar por correo (N)».
 * La clave no se guarda: vive en el estado del modal y se borra al enviarla. Al cerrar, la página
 * relee la tabla y los contadores (`onCerrar(huboFirmas)`).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Modal` (una orden en `estandar`; el lote, que lleva la
 * lista, en `amplio`), la orden y el firmante en `Card`, los distintivos con `Badge`, los avisos con
 * `Alert` y el pie con los botones de capa: Cancelar en rojo, «✍ Firmar» en verde (`firmar`) y
 * «↻ Reintentar» en naranja (`advertencia`). Los horarios se leen «08H00 a 16H30» (`horarioOperativoDeTexto`, DS v4).
 */

import { useEffect, useRef, useState, type FC, type FormEvent, type ReactNode } from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Card from "../ui/Card.tsx";
import Field from "../ui/Field.tsx";
import Modal, { BotonCapa } from "../ui/Modal.tsx";
import type { VarianteBadge } from "../ui/estados.ts";
import type { AvanceLoteFirma, OrdenPendienteDeFirma } from "../../interfaces/Documento.ts";
import { DocumentoService } from "../../services/documento.service.ts";
import { fechaDeCalendario, iniciales } from "../../utils/aprobacionCuadro.util.ts";
import { presentarError } from "../../utils/errorApi.util.ts";
import {
  DISTINTIVO_ITEM,
  idsFallidos,
  idsFirmados,
  ordenesTexto,
  porDepartamento,
  sinTransporte,
  textoAvance,
  totalesDelLote,
} from "../../utils/firmaOrdenes.util.ts";
import { horarioOperativoDeTexto } from "../../utils/horarioOperativo.util.ts";

/** Cada cuánto se pide el avance del lote. */
const INTERVALO_MS = 1500;

/** La familia de cada distintivo, en la variante de `Badge`. */
const VARIANTE_FAMILIA: Record<"exito" | "info" | "aviso" | "error" | "neutro", VarianteBadge> = {
  exito: "success",
  info: "info",
  aviso: "warning",
  error: "error",
  neutro: "ghost",
};

/** Las clases tenues de las tarjetas del resumen (fondos de tarjeta, no estados). */
const CLASES_TARJETA = {
  exito: "border-exito-borde bg-exito-fondo text-exito-texto",
  aviso: "border-aviso-borde bg-aviso-fondo text-aviso-texto",
  error: "border-error-borde bg-error-fondo text-error-texto",
} as const;

/** El distintivo de una fila; la marca `data-distintivo` la leen las pruebas. */
const Distintivo: FC<{ familia: keyof typeof VARIANTE_FAMILIA; children: ReactNode; titulo?: string }> = ({
  familia,
  children,
  titulo,
}) => (
  <span className="shrink-0" data-distintivo={familia}>
    <Badge variante={VARIANTE_FAMILIA[familia]} title={titulo}>
      {children}
    </Badge>
  </span>
);

/** Una tarjeta del resumen: «5 órdenes». */
const Tarjeta: FC<{ valor: number; texto: string; familia?: keyof typeof CLASES_TARJETA }> = ({
  valor,
  texto,
  familia,
}) => (
  <div
    className={`rounded-card border px-2.5 py-2 ${familia ? CLASES_TARJETA[familia] : "border-base-200 text-app-strong"}`}
    data-tarjeta={texto}
  >
    <b className="block text-xl leading-tight">{valor}</b>
    <span className="text-xs">{texto}</span>
  </div>
);

type Fase = "clave" | "firmando" | "resultado";

type FirmarOrdenesModalProps = {
  /** La jornada, para el antetítulo. */
  fecha: string;
  ordenes: OrdenPendienteDeFirma[];
  /** El nombre de la sesión: la tarjeta del firmante. */
  firmante: string;
  /** `huboFirmas`: si alguna quedó firmada, la página relee la tabla y los contadores. */
  onCerrar: (huboFirmas: boolean) => void;
  /** Una orden: «Ver documento» en el pie. */
  onVerDocumento?: (orden: OrdenPendienteDeFirma) => void;
  /** «Asignar transporte primero»: solo con el permiso de asignar (D3). */
  onAsignarTransporte?: () => void;
  /** Todo firmado: «✉ Enviar por correo (N)» con esas órdenes. */
  onEnviarCorreo?: (ordenIds: number[]) => void;
  /** Las pruebas lo acortan. */
  intervaloMs?: number;
};

const FirmarOrdenesModal: FC<FirmarOrdenesModalProps> = ({
  fecha,
  ordenes,
  firmante,
  onCerrar,
  onVerDocumento,
  onAsignarTransporte,
  onEnviarCorreo,
  intervaloMs = INTERVALO_MS,
}) => {
  const [actuales, setActuales] = useState<OrdenPendienteDeFirma[]>(ordenes);
  const [loteAnterior, setLoteAnterior] = useState<string | null>(null);
  const [loteId, setLoteId] = useState<string | null>(null);
  const [avance, setAvance] = useState<AvanceLoteFirma | null>(null);
  const [fase, setFase] = useState<Fase>("clave");
  const [enviando, setEnviando] = useState(false);
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [errorClave, setErrorClave] = useState<string | null>(null);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [plegados, setPlegados] = useState<ReadonlySet<string>>(() => new Set());
  const huboFirmas = useRef(false);
  const campoClave = useRef<HTMLInputElement>(null);

  const esUna = actuales.length === 1;
  const unica = actuales[0];
  const fechaCorta = fechaDeCalendario(fecha);
  const bloqueado = enviando || fase === "firmando";
  const sinTransporteN = actuales.filter(sinTransporte).length;

  // Foco en la clave al abrir y tras un rechazo.
  useEffect(() => {
    if (fase === "clave" && !enviando) campoClave.current?.focus();
  }, [fase, enviando, errorClave]);

  // El avance del lote, hasta que termina.
  useEffect(() => {
    if (!loteId || fase !== "firmando") return undefined;
    let vivo = true;
    let temporizador: number | undefined;
    const leer = async () => {
      try {
        const leido = await DocumentoService.avanceLoteFirma(loteId);
        if (!vivo) return;
        setAvance(leido);
        if (leido.firmadas > 0) huboFirmas.current = true;
        if (leido.terminado) {
          setFase("resultado");
          return;
        }
      } catch {
        // Un fallo de red al leer el avance no detiene el lote: se vuelve a preguntar.
      }
      if (vivo) temporizador = window.setTimeout(() => void leer(), intervaloMs);
    };
    void leer();
    return () => {
      vivo = false;
      window.clearTimeout(temporizador);
    };
  }, [loteId, fase, intervaloMs]);

  const cerrar = () => {
    if (bloqueado) return;
    setClave("");
    onCerrar(huboFirmas.current);
  };

  const firmar = async () => {
    if (clave === "" || bloqueado) return;
    setEnviando(true);
    setErrorClave(null);
    setErrorGeneral(null);
    try {
      const lote = loteAnterior
        ? await DocumentoService.reintentarLote(loteAnterior, clave)
        : await DocumentoService.firmarLote(
            actuales.map((orden) => orden.ordenId),
            clave,
          );
      setClave("");
      setAvance(null);
      setLoteId(lote.loteId);
      setFase("firmando");
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      // 400: la clave no abre el .p12 (o Auth la rechazó). No se firmó ninguna.
      if (error.estado === 400) setErrorClave(error.mensaje);
      else setErrorGeneral(error.mensaje);
    } finally {
      setEnviando(false);
    }
  };

  const alEnviar = (evento: FormEvent) => {
    evento.preventDefault();
    void firmar();
  };

  const reintentar = () => {
    if (!avance || !loteId) return;
    const fallidas = new Set(idsFallidos(avance));
    setActuales(actuales.filter((orden) => fallidas.has(orden.ordenId)));
    setLoteAnterior(loteId);
    setLoteId(null);
    setAvance(null);
    setFase("clave");
  };

  const estadoDe = (ordenId: number) => avance?.items.find((item) => item.ordenId === ordenId);
  const totales = avance ? totalesDelLote(avance) : null;
  const conErrores = fase === "resultado" && (totales?.conError ?? 0) > 0;

  // ─────────── Cabecera ───────────
  const cabecera =
    fase === "resultado" && totales
      ? conErrores
        ? {
            icono: "!",
            antetitulo: `${esUna ? "ORDEN NO FIRMADA" : "LOTE FIRMADO CON ERRORES"} · ${fechaCorta}`,
            titulo: esUna
              ? `No se pudo firmar la orden de ${unica.operativoCorto}`
              : `${totales.firmadas} de ${actuales.length} órdenes firmadas`,
          }
        : {
            icono: "✓",
            antetitulo: `${esUna ? "ORDEN FIRMADA" : "LOTE FIRMADO"} · ${fechaCorta}`,
            titulo: esUna
              ? `La orden de ${unica.operativoCorto} quedó firmada`
              : `${ordenesTexto(totales.firmadas)} firmadas`,
          }
      : {
          icono: "✍",
          antetitulo: `${esUna ? "FIRMAR ORDEN" : "FIRMAR EN LOTE"} · ${fechaCorta}`,
          titulo: esUna
            ? `Firmar la orden de ${unica.operativoCorto}`
            : `Firmar ${actuales.length} órdenes de servicio`,
        };

  // ─────────── Lista por departamento ───────────
  const lista = (
    <div className="max-h-60 overflow-y-auto rounded-card border border-base-200" data-lista-ordenes="">
      {porDepartamento(actuales).map((grupo) => {
        const plegado = plegados.has(grupo.departamento);
        const filas =
          fase === "resultado"
            ? [...grupo.ordenes].sort(
                (a, b) =>
                  Number(estadoDe(b.ordenId)?.estado === "FALLIDA") -
                  Number(estadoDe(a.ordenId)?.estado === "FALLIDA"),
              )
            : grupo.ordenes;
        return (
          <section key={grupo.departamento} aria-label={grupo.departamento}>
            <button
              type="button"
              aria-expanded={!plegado}
              onClick={() =>
                setPlegados((actual) => {
                  const siguiente = new Set(actual);
                  if (siguiente.has(grupo.departamento)) siguiente.delete(grupo.departamento);
                  else siguiente.add(grupo.departamento);
                  return siguiente;
                })
              }
              className="sticky top-0 z-10 flex w-full cursor-pointer items-center gap-1.5 border-b border-base-200 bg-base-200 px-3 py-1.5 text-left text-xs font-bold text-app-strong"
              data-grupo-departamento={grupo.departamento}
            >
              {grupo.departamento}{" "}
              <span className="font-semibold text-app-muted">· {ordenesTexto(grupo.ordenes.length)}</span>
              <span className="ml-auto text-xs text-app-muted" aria-hidden="true">
                {plegado ? "▼" : "▲"}
              </span>
            </button>
            {!plegado && (
              <ul className="flex flex-col">
                {filas.map((orden) => {
                  const item = estadoDe(orden.ordenId);
                  const distintivo =
                    fase === "clave" ? null : DISTINTIVO_ITEM[item?.estado ?? "EN_COLA"];
                  return (
                    <li
                      key={orden.ordenId}
                      className="flex items-center gap-2.5 border-b border-base-200 px-3 py-2 last:border-b-0"
                      data-orden={orden.ordenId}
                    >
                      <span className="min-w-0 flex-1">
                        <b className="block break-words text-13 font-semibold text-app-strong" title={orden.funcionario}>
                          {orden.funcionario}
                        </b>
                        <span className="block text-xs text-app-muted">
                          <span className="app-id">{orden.numeroOrden ?? orden.codigo}</span> ·{" "}
                          {orden.operativoCorto} · {horarioOperativoDeTexto(orden.horario)}
                        </span>
                        {item?.estado === "FALLIDA" && item.motivo && (
                          <span className="block text-xs text-error-texto" data-motivo-fallo="">
                            {item.motivo}
                          </span>
                        )}
                      </span>
                      {distintivo ? (
                        <Distintivo familia={distintivo.familia}>
                          {item?.estado === "FIRMANDO" && (
                            <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                          )}
                          {distintivo.texto}
                        </Distintivo>
                      ) : (
                        sinTransporte(orden) && (
                          <Distintivo familia="aviso" titulo="Sin conductor o sin placa">
                            ⚠ Sin transporte
                          </Distintivo>
                        )
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );

  // ─────────── Firmante y clave ───────────
  const firmanteYClave = (
    <Card titulo="Firmante">
      <div className="flex items-center gap-2.5 text-xs" data-firmante="">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-badge bg-primary text-xs font-bold text-primary-content"
        >
          {iniciales(firmante)}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-13 text-app-strong">{firmante}</b>
          <span className="text-app-muted">Dirección · firma electrónica de Auth central (.p12)</span>
        </span>
      </div>
      <form onSubmit={alEnviar}>
        <Field
          etiqueta="Clave de su firma electrónica"
          obligatorio
          htmlFor="clave-firma-ordenes"
          anunciarError
          error={errorClave}
          ayuda={
            esUna
              ? "La clave de su archivo .p12. Se pide una sola vez y no se guarda."
              : "La clave de su archivo .p12. Se pide una sola vez para todo el lote y no se guarda."
          }
        >
          {(propsCampo) => (
            <div
              className={`flex h-ctl-md items-center rounded-field border bg-base-100 pr-1 pl-3 focus-within:border-primary ${
                errorClave ? "border-error" : "border-base-300"
              }`}
              data-campo-clave=""
            >
              <span aria-hidden="true" className="mr-2 text-app-muted">
                🔒
              </span>
              <input
                {...propsCampo}
                ref={campoClave}
                type={verClave ? "text" : "password"}
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent text-sm tracking-widest outline-none"
                value={clave}
                maxLength={200}
                disabled={bloqueado}
                onChange={(evento) => {
                  setClave(evento.target.value);
                  setErrorClave(null);
                }}
              />
              <Button
                variante="ghost"
                tamano="sm"
                aria-pressed={verClave}
                deshabilitado={bloqueado}
                onClick={() => setVerClave((ver) => !ver)}
              >
                {verClave ? "Ocultar" : "Mostrar"}
              </Button>
            </div>
          )}
        </Field>
      </form>
    </Card>
  );

  // ─────────── Cuerpo según la fase ───────────
  let cuerpo: ReactNode;
  if (fase === "clave" && esUna) {
    const sinConductor = !unica.conductor;
    const sinPlaca = !unica.placa;
    cuerpo = (
      <>
        <Card>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2" data-tarjeta-orden="">
            <div className="col-span-2 flex items-center gap-2">
              <span className="app-id">{unica.numeroOrden ?? unica.codigo}</span>
              <span className="ml-auto">
                <Distintivo familia="aviso">Pendiente de firma</Distintivo>
              </span>
            </div>
            {(
              [
                ["Funcionario", unica.funcionario, false],
                ["Horario", horarioOperativoDeTexto(unica.horario), false],
                ["Conductor", unica.conductor ?? "Sin conductor asignado", sinTransporte(unica) && sinConductor],
                ["Placa", unica.placa ?? "Sin vehículo asignado", sinTransporte(unica) && sinPlaca],
              ] as const
            ).map(([rotulo, valor, falta]) => (
              <div key={rotulo}>
                <div className="text-xs font-bold uppercase text-app-muted">{rotulo}</div>
                <div
                  className={`text-13 font-semibold ${falta ? "text-aviso-texto" : "text-app-strong"}`}
                  data-falta={falta || undefined}
                >
                  {valor}
                </div>
              </div>
            ))}
          </div>
        </Card>
        {sinTransporte(unica) && (
          <Alert
            variante="warning"
            accion={
              onAsignarTransporte
                ? { texto: "Asignar transporte primero", onClick: onAsignarTransporte }
                : undefined
            }
          >
            Esta orden no tiene transporte. Si lo asigna después de firmar, <b>deberá firmarla de nuevo</b>.
          </Alert>
        )}
        {firmanteYClave}
      </>
    );
  } else if (fase === "clave") {
    cuerpo = (
      <>
        <div className="grid grid-cols-3 gap-2" data-tarjetas-lote="">
          <Tarjeta valor={actuales.length} texto="órdenes" />
          <Tarjeta valor={porDepartamento(actuales).length} texto="departamentos" />
          <Tarjeta valor={sinTransporteN} texto="sin transporte" familia={sinTransporteN > 0 ? "aviso" : undefined} />
        </div>
        {lista}
        <Alert variante="info">
          Cada orden se firma por separado: si una falla, las demás siguen. Si después edita una orden
          firmada, tendrá que firmarla de nuevo.
          {sinTransporteN > 0 && (
            <>
              {" "}
              <b>{ordenesTexto(sinTransporteN)} sin transporte</b>: asígnelo antes si ya lo tiene.
            </>
          )}
        </Alert>
        {firmanteYClave}
      </>
    );
  } else if (fase === "firmando") {
    cuerpo = (
      <>
        <div data-avance="">
          <div className="mb-1.5 flex text-13">
            <b className="text-app-strong">
              {avance ? textoAvance(avance) : `Firmando 1 de ${actuales.length}…`}
            </b>
            <span className="ml-auto text-xs text-app-muted">No cierre esta ventana</span>
          </div>
          <progress
            className="progress progress-primary w-full"
            value={avance?.procesadas ?? 0}
            max={actuales.length}
            aria-label="Avance de la firma"
          />
        </div>
        {lista}
      </>
    );
  } else {
    cuerpo = (
      <>
        {conErrores && totales ? (
          <>
            <div className="grid grid-cols-3 gap-2" data-tarjetas-resultado="">
              <Tarjeta valor={totales.firmadas} texto="firmadas" familia="exito" />
              <Tarjeta valor={totales.conError} texto="con error" familia="error" />
              <Tarjeta valor={totales.pendientes} texto="pendientes" />
            </div>
            <Alert variante="error" rol="alert">
              {totales.conError === 1 ? "1 orden no se pudo firmar." : `${totales.conError} órdenes no se pudieron firmar.`}{" "}
              {totales.firmadas > 0 && "Las demás quedaron firmadas. "}
              {totales.conError === 1 ? "Puede reintentar solo la que falló." : "Puede reintentar solo las que fallaron."}
            </Alert>
          </>
        ) : (
          <Alert variante="success">
            {esUna
              ? "La orden quedó firmada y lista para enviar por correo."
              : `Las ${totales?.firmadas ?? actuales.length} órdenes quedaron firmadas y listas para enviar por correo.`}
          </Alert>
        )}
        {lista}
      </>
    );
  }

  // ─────────── Pie ───────────
  let nota: ReactNode;
  let acciones: ReactNode;
  if (fase === "clave") {
    nota = esUna ? (
      onVerDocumento && (
        <Button variante="ghost" tamano="sm" icono="ver" onClick={() => onVerDocumento(unica)}>
          Ver documento
        </Button>
      )
    ) : (
      `${ordenesTexto(actuales.length)} ${actuales.length === 1 ? "seleccionada" : "seleccionadas"}`
    );
    acciones = (
      <>
        <BotonCapa
          accion="cancelar"
          onClick={cerrar}
          motivoDeshabilitado={enviando ? "Espere a que termine la firma" : null}
        >
          Cancelar
        </BotonCapa>
        <BotonCapa
          accion="firmar"
          cargando={enviando}
          motivoDeshabilitado={enviando ? null : clave === "" ? "Escriba la clave de su firma electrónica." : null}
          onClick={() => void firmar()}
        >
          {enviando ? "Firmando…" : esUna ? "✍ Firmar orden" : `✍ Firmar ${ordenesTexto(actuales.length)}`}
        </BotonCapa>
      </>
    );
  } else if (fase === "firmando") {
    nota = `Firmadas ${totales?.firmadas ?? 0} de ${actuales.length}`;
    acciones = (
      <BotonCapa accion="firmar" cargando motivoDeshabilitado="Firmando…">
        Firmando…
      </BotonCapa>
    );
  } else if (conErrores && totales) {
    acciones = (
      <>
        <BotonCapa accion="secundario" onClick={cerrar}>
          Cerrar
        </BotonCapa>
        <BotonCapa accion="advertencia" onClick={reintentar}>
          ↻ Reintentar {ordenesTexto(totales.conError)}
        </BotonCapa>
      </>
    );
  } else {
    const firmadas = avance ? idsFirmados(avance) : [];
    acciones = (
      <>
        <BotonCapa accion="secundario" onClick={cerrar}>
          Cerrar
        </BotonCapa>
        {onEnviarCorreo && firmadas.length > 0 && (
          <BotonCapa
            accion="guardar"
            onClick={() => {
              onCerrar(huboFirmas.current);
              onEnviarCorreo(firmadas);
            }}
          >
            ✉ Enviar por correo ({firmadas.length})
          </BotonCapa>
        )}
      </>
    );
  }

  return (
    <Modal
      abierto
      ancho={esUna ? "estandar" : "amplio"}
      icono={cabecera.icono}
      kicker={cabecera.antetitulo}
      titulo={cabecera.titulo}
      onCerrar={cerrar}
      bloqueado={bloqueado}
      notaPie={nota}
      pie={acciones}
    >
      <div className="flex flex-col gap-3">
        {cuerpo}
        {errorGeneral && (
          <Alert variante="error" titulo="No se pudo firmar" rol="alert">
            {errorGeneral}
          </Alert>
        )}
      </div>
    </Modal>
  );
};

export default FirmarOrdenesModal;
