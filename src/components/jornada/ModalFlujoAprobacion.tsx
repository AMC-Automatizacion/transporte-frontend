/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · entrega unificada
 * Archivo: ModalFlujoAprobacion.tsx
 * Responsabilidad: El modal ÚNICO del flujo de aprobación —Enviar, Reenviar, Aprobar, Devolver y
 *   Reabrir—, en todos los departamentos: encabezado, cajas con rótulo, comentario o motivo y la
 *   acción con el color de cada una.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A TRES (plan `PLAN-aprobacion-jornada-unificada.md` §5, prototipo «Aprobación de
 * jornada — flujo completo»): `ModalEnviarJornada`, `ModalParte` y `ModalClasico`. Va sobre
 * `ui/ConfirmDialog` con `antetitulo` (modal estándar de 36rem con kicker), así que conserva el foco,
 * Escape, «Procesando…» y el error del servidor en el MISMO modal, tal cual (regla 7).
 *
 * DESIGN SYSTEM (2026-11-26): cada caja es una `ui/Card`, el aviso un `ui/Alert`, el motivo un
 * `ui/Field` con `ui/Textarea` y el pie los botones de capa: Enviar en azul (`guardar`), Aprobar en
 * verde (`firmar`) y Devolver o Reabrir en naranja (`advertencia`), con «Cancelar» en rojo.
 *
 * El MOTIVO es obligatorio al devolver y al reabrir: la acción va con `aria-disabled` hasta que haya
 * texto y, si se pulsa vacía, el campo se pone en rojo con «Escriba el motivo.». El servidor
 * responde 400 igual.
 *
 * Todo lo que el servidor nuevo trae es opcional: sin `parte`, sin los estados simulados o sin el
 * motivo, la caja correspondiente simplemente no se pinta.
 *
 * DEVOLVER CON OBSERVACIONES (2026-12-09, prototipo `Prototipo_Devolver_Observaciones.html`). Con
 * `observaciones` (las alertas del panel, de `observacionesParaDevolver`), «Devolver» ya no abre con
 * un texto: lista las observaciones con casillas (lo que bloquea y lo de otro departamento,
 * marcado; lo de la DAF, desmarcado), una «Observación adicional» opcional y la vista previa del
 * motivo numerado, que es lo que se guarda. «Devolver» se apaga sin nada marcado ni escrito, y
 * también si el motivo supera el tope del servidor. Se envían el motivo y las alertas incluidas.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC, type ReactNode } from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Card from "../ui/Card.tsx";
import ConfirmDialog from "../ui/ConfirmDialog.tsx";
import Field from "../ui/Field.tsx";
import type { AccionBotonCapa } from "../ui/Modal.tsx";
import Checkbox from "../ui/Checkbox.tsx";
import TextoConIdentificadores from "./TextoConIdentificadores.tsx";
import { MOTIVO_SIN_PERSONAL_ENVIO } from "./EstadoEnvio.tsx";
import Textarea from "../ui/Textarea.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type {
  AlertaDevolucion,
  AprobacionOperativo,
  EstadoAprobacion,
  EstadoAprobacionVista,
  Situacion,
} from "../../interfaces/Aprobacion.ts";
import {
  DISTINTIVO_OPERATIVO,
  distintivoDe,
  esReabierta,
  identificadorCorto,
  listaDeNombres,
  notaDeResultado,
  resumenDeParte,
  rotuloPersonalDeParte,
  textoCompartidoEnModal,
  textoEditados,
} from "../../utils/aprobacion.util.ts";
import {
  ETIQUETA_CLASE,
  MAXIMO_MOTIVO,
  alertasIncluidas,
  itemsDelMotivo,
  motivoNumerado,
  type ClaseObservacion,
  type ObservacionDetectada,
} from "../../utils/devolucion.util.ts";

export type AccionFlujo = "enviar" | "reenviar" | "aprobar" | "devolver" | "reabrir";

/** Otra jornada del día, para «NO SE ENVÍA». */
export interface OtraJornada {
  departamento: RolDepartamental;
  nombre: string;
  conAprobador: boolean;
  estado: EstadoAprobacion | null;
  situacion?: Situacion | null;
}

type ModalFlujoAprobacionProps = {
  accion: AccionFlujo;
  /** «20/11/2026». */
  fecha: string;
  aprobacion: EstadoAprobacionVista;
  /** Los formularios PROPIOS sin operativos: se advierten al enviar, no impiden. */
  propiosVacios?: { numero: number; nombre: string }[];
  /** Las otras jornadas del día: no se envían con esta. */
  otras?: OtraJornada[];
  /** Al devolver: las alertas del panel que se ofrecen con casilla (2026-12-09). */
  observaciones?: ObservacionDetectada[];
  /** El motivo (o el comentario) y, al devolver, las alertas incluidas. */
  onConfirmar: (texto: string, alertas?: AlertaDevolucion[]) => Promise<void>;
  onCancelar: () => void;
};

/** Lo que cambia por acción: rótulos, color y si el texto es obligatorio. */
const CONFIG: Record<
  AccionFlujo,
  {
    antetitulo: string;
    verbo: string;
    sujeto: "jornada" | "parte";
    accion: AccionBotonCapa;
    obligatorio: boolean;
    etiqueta: string;
    ejemplo: string;
  }
> = {
  enviar: {
    antetitulo: "Enviar a aprobación",
    verbo: "Enviar",
    sujeto: "jornada",
    accion: "guardar",
    obligatorio: false,
    etiqueta: "Comentario (opcional)",
    ejemplo: "Ej.: Se agregó el IC del Calderón por pedido del área",
  },
  reenviar: {
    antetitulo: "Reenviar a aprobación",
    verbo: "Reenviar",
    sujeto: "jornada",
    accion: "guardar",
    obligatorio: false,
    etiqueta: "Comentario (opcional)",
    ejemplo: "Ej.: Se corrigió el punto del OCF-001",
  },
  aprobar: {
    antetitulo: "Aprobar",
    verbo: "Aprobar",
    sujeto: "parte",
    accion: "firmar",
    obligatorio: false,
    etiqueta: "Comentario (opcional)",
    ejemplo: "Ej.: Conforme",
  },
  devolver: {
    antetitulo: "Devolver",
    verbo: "Devolver",
    sujeto: "parte",
    accion: "advertencia",
    obligatorio: true,
    etiqueta: "Motivo de la devolución",
    ejemplo: "Explique qué debe corregirse",
  },
  reabrir: {
    antetitulo: "Reabrir",
    verbo: "Reabrir",
    sujeto: "parte",
    accion: "advertencia",
    obligatorio: true,
    etiqueta: "Motivo de reapertura",
    ejemplo: "Ej.: Agregar operativos de urgencia por el evento en el Centro Histórico",
  },
};

/** Una caja del cuerpo: la tarjeta del DS con su rótulo en versalitas (es una región con nombre). */
const Caja: FC<{ rotulo: string; children: ReactNode }> = ({ rotulo, children }) => (
  <Card titulo={rotulo}>
    <div className="text-sm">{children}</div>
  </Card>
);

/** El distintivo de cada clase de observación (siempre con su nombre, regla 6). */
const VARIANTE_CLASE: Record<ClaseObservacion, "error" | "warning"> = {
  bloquea: "error",
  "otro-departamento": "warning",
};

const SIN_NADA = "Marque al menos una observación o escriba una observación adicional.";

/** Un renglón de «Observaciones detectadas»: casilla, texto, clase, detalle y operativos. */
const ItemObservacion: FC<{
  observacion: ObservacionDetectada;
  marcada: boolean;
  onCambiar: (marcada: boolean) => void;
}> = ({ observacion, marcada, onCambiar }) => {
  const { alerta, clase, operativosCortos, subtitulo } = observacion;
  return (
    <li data-observacion={alerta.tipo} data-clase={clase} data-marcada={marcada ? "" : undefined}>
      <Checkbox
        className="!items-start"
        checked={marcada}
        onChange={(evento) => onCambiar(evento.target.checked)}
        etiqueta={
          <span className="flex flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <strong className="text-secondary">
                {alerta.mensaje} ({alerta.contador})
              </strong>
              <Badge variante={VARIANTE_CLASE[clase]}>{ETIQUETA_CLASE[clase]}</Badge>
            </span>
            {subtitulo && <span className="text-xs text-app-muted">{subtitulo}</span>}
            {operativosCortos.length > 0 && (
              <span className="flex flex-wrap gap-1" data-operativos-observacion="">
                {operativosCortos.map((id) => (
                  <span key={id} className="ds-celda-id rounded-field bg-base-200 px-1.5">
                    {id}
                  </span>
                ))}
              </span>
            )}
          </span>
        }
      />
    </li>
  );
};

/** El estado simulado de un operativo compartido: distintivo y la nota de lo que falta. */
const Resultado: FC<{ operativo: AprobacionOperativo }> = ({ operativo }) => {
  const distintivo = DISTINTIVO_OPERATIVO[operativo.estado];
  const nota = notaDeResultado(operativo);
  return (
    <span className="flex flex-col items-start gap-0.5">
      <Badge variante={distintivo.variante}>
        {distintivo.simbolo} {operativo.texto}
      </Badge>
      {nota && <span className="text-xs text-app-muted">{nota}</span>}
    </span>
  );
};

const ModalFlujoAprobacion: FC<ModalFlujoAprobacionProps> = ({
  accion,
  fecha,
  aprobacion,
  propiosVacios = [],
  otras = [],
  observaciones,
  onConfirmar,
  onCancelar,
}) => {
  const [texto, setTexto] = useState( "");
  const [intento, setIntento] = useState(false);
  const config = CONFIG[accion];
  const departamento = aprobacion.departamentoNombre;
  // DEVOLVER CON OBSERVACIONES: las casillas y la observación adicional arman el motivo.
  const conLista = accion === "devolver" && observaciones !== undefined;
  const ofrecidas = observaciones ?? [];
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(
    () => new Set(ofrecidas.filter((o) => o.marcadaPorDefecto).map((o) => o.alerta.id)),
  );
  const [adicional, setAdicional] = useState("");
  const elegidas = ofrecidas.filter((o) => marcadas.has(o.alerta.id));
  const motivo = conLista ? motivoNumerado(elegidas, adicional) : texto.trim();
  const items = conLista ? (itemsDelMotivo(motivo) ?? []) : [];
  const falta = config.obligatorio && motivo === "";
  const largo = conLista && motivo.length > MAXIMO_MOTIVO;
  const error = intento && falta && !conLista ? "Escriba el motivo." : "";
  const marcar = (id: string, marcada: boolean) =>
    setMarcadas((antes) => {
      const despues = new Set(antes);
      if (marcada) despues.add(id);
      else despues.delete(id);
      return despues;
    });
  const envio = accion === "enviar" || accion === "reenviar";
  const devolucion = accion === "devolver" || accion === "reabrir";
  const parte = aprobacion.parte;
  const resumen = parte ? resumenDeParte(parte) : null;
  const reabierta = esReabierta(aprobacion);

  const textoPrincipal = {
    enviar: `➤ Enviar a ${listaDeNombres(aprobacion.aprobadores)}`,
    reenviar: `➤ Reenviar a ${listaDeNombres(aprobacion.aprobadores)}`,
    aprobar: "✓ Aprobar mi parte",
    devolver: "↩ Devolver",
    reabrir: "↺ Reabrir",
  }[accion];

  // DESDE LA REAPERTURA / DEVOLUCIÓN: solo al reenviar, con lo que trae el servidor.
  const desde =
    accion === "reenviar" && (aprobacion.motivo || aprobacion.editados) ? (
      <Caja rotulo={reabierta ? "Desde la reapertura" : "Desde la devolución"}>
        {aprobacion.motivo && (
          <p>
            {reabierta ? "Motivo de reapertura" : "Observación"}: «{aprobacion.motivo.texto}»
          </p>
        )}
        {aprobacion.editados && (
          <p className="mt-1" data-editados="">
            {textoEditados(aprobacion.editados, reabierta)}
          </p>
        )}
      </Caja>
    ) : null;

  const cajaPersonal =
    parte && resumen ? (
      <Caja rotulo={rotuloPersonalDeParte(departamento, resumen.personas, resumen.operativos)}>
        {resumen.lineas.length === 0 ? (
          <p className="text-app-muted">Sin personal de su departamento en esta jornada.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {resumen.lineas.map((linea) => (
              <li key={linea.clave}>{linea.texto}</li>
            ))}
          </ul>
        )}
      </Caja>
    ) : null;

  // RESULTADO AL APROBAR / EFECTO EN OPERATIVOS COMPARTIDOS, con el estado simulado del servidor.
  const compartidos = parte?.compartidos ?? [];
  const cajaCompartidos =
    (accion === "aprobar" || devolucion) && compartidos.length > 0 ? (
      <Caja rotulo={accion === "aprobar" ? "Resultado al aprobar" : "Efecto en operativos compartidos"}>
        <ul className="flex flex-col gap-2">
          {compartidos.map((compartido) => {
            const simulado = accion === "aprobar" ? compartido.alAprobar : compartido.alDevolver;
            const id = compartido.identificadorCorto ?? identificadorCorto(compartido.identificador);
            return (
              <li key={compartido.operativoId} className="flex items-start gap-3">
                {simulado ? (
                  <>
                    <span className="app-id w-28 shrink-0 text-xs">{id}</span>
                    <Resultado operativo={simulado} />
                  </>
                ) : (
                  <span>
                    {textoCompartidoEnModal(id, compartido.otros, accion !== "aprobar")}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {devolucion && (
          <p className="mt-2 text-xs text-app-muted">La parte de los demás departamentos no cambia.</p>
        )}
      </Caja>
    ) : null;

  return (
    <ConfirmDialog
      variante={devolucion ? "advertencia" : "info"}
      antetitulo={`${config.antetitulo} · ${fecha}`}
      titulo={`${config.verbo} la ${config.sujeto} de ${departamento}`}
      textoPrincipal={textoPrincipal}
      textoSecundario="Cancelar"
      accionPrincipal={config.accion}
      notaPie={envio ? "Mientras se revisa, la edición queda bloqueada." : undefined}
      motivoPrincipal={
        envio && aprobacion.sinPersonal
          ? MOTIVO_SIN_PERSONAL_ENVIO
          : falta
          ? conLista
            ? SIN_NADA
            : "Escriba el motivo"
          : largo
            ? `El motivo supera los ${MAXIMO_MOTIVO} caracteres: desmarque alguna observación o acorte la adicional.`
            : null
      }
      onPrincipalApagado={() => setIntento(true)}
      tituloError="No se pudo completar la acción"
      onPrincipal={() => (conLista ? onConfirmar(motivo, alertasIncluidas(elegidas)) : onConfirmar(motivo))}
      onSecundario={onCancelar}
    >
      <div className="flex w-full flex-col gap-2.5 text-left text-sm" data-accion-flujo={accion}>
        {accion === "reabrir" && (
          <p className="text-app-muted">
            La parte de {departamento} vuelve a quedar editable para quien llena, aunque la ventana
            de carga haya cerrado, y deberá reenviarse.
          </p>
        )}

        {envio && aprobacion.sinPersonal && (
          <div data-envio-sin-personal>
            <Alert variante="error">
              {aprobacion.sinPersonal.texto} No se puede enviar: asigne al menos una persona a cada operativo.
            </Alert>
          </div>
        )}

        {envio && propiosVacios.length > 0 && (
          <Alert variante="warning">
            No tiene operativos: {propiosVacios.map((f) => `${f.numero}. ${f.nombre}`).join(" · ")}.
            Puede enviar igual.
          </Alert>
        )}

        {envio && (
          <Caja rotulo="Se envía a">
            <ul className="flex flex-col gap-1.5">
              {aprobacion.aprobadores.map((aprobador) => (
                <li key={aprobador}>
                  <strong className="text-app-strong">{aprobador}</strong>
                  <span className="block text-xs text-app-muted">Aprobador · {departamento}</span>
                </li>
              ))}
            </ul>
            {aprobacion.aprobadores.length > 1 && (
              <p className="mt-1.5 text-xs text-app-muted">
                Basta con que apruebe uno. Todos reciben la notificación y verán quién aprobó.
              </p>
            )}
          </Caja>
        )}

        {desde}
        {cajaPersonal}
        {cajaCompartidos}

        {envio && otras.length > 0 && (
          <Caja rotulo="No se envía">
            <ul className="flex flex-col gap-1">
              {otras.map((otra) => {
                const distintivo =
                  otra.conAprobador && otra.estado ? distintivoDe(otra.estado, otra.situacion) : null;
                return (
                  <li key={otra.departamento} className="flex flex-wrap items-center gap-2">
                    <span>
                      Jornada de <strong className="text-app-strong">{otra.nombre}</strong>
                    </span>
                    {distintivo ? (
                      <Badge variante={distintivo.variante}>
                        {distintivo.simbolo} {distintivo.texto}
                      </Badge>
                    ) : (
                      <span className="text-xs text-app-muted">
                        · sin Aprobador, no pasa por aprobación
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Caja>
        )}

        {conLista ? (
          <>
            <Card titulo="Observaciones detectadas">
              <div className="flex flex-col gap-2 text-sm" data-observaciones-detectadas="">
                {ofrecidas.length === 0 ? (
                  <p className="text-app-muted">
                    El panel no tiene observaciones que devolver. Escriba la observación adicional.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-app-muted" data-contador-observaciones="">
                      {elegidas.length} de {ofrecidas.length} seleccionadas
                    </p>
                    <ul className="flex flex-col gap-2">
                      {ofrecidas.map((observacion) => (
                        <ItemObservacion
                          key={observacion.alerta.id}
                          observacion={observacion}
                          marcada={marcadas.has(observacion.alerta.id)}
                          onCambiar={(marcada) => marcar(observacion.alerta.id, marcada)}
                        />
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </Card>
            <Field etiqueta="Observación adicional (opcional)">
              <Textarea
                aria-label="Observación adicional"
                placeholder="Ej.: Revisar el lugar del operativo OCL-001 antes de reenviar."
                value={adicional}
                maxLength={1000}
                onChange={(evento) => setAdicional(evento.target.value)}
              />
            </Field>
            <Card titulo="Motivo de la devolución · vista previa">
              <div className="flex flex-col gap-1 text-sm" data-vista-previa-motivo="" aria-live="polite">
                {items.length > 0 ? (
                  <ol className="list-decimal pl-5">
                    {items.map((item, indice) => (
                      <li key={indice}>
                        <TextoConIdentificadores texto={item} />
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="font-semibold text-error">{SIN_NADA}</p>
                )}
                <p className="text-xs text-app-muted">
                  Es lo que verá el departamento en «Devuelta · corrija y reenvíe».
                </p>
              </div>
            </Card>
          </>
        ) : (
        <Field etiqueta={config.etiqueta} obligatorio={config.obligatorio} error={error || null} anunciarError>
          <Textarea
            aria-label={config.etiqueta}
            error={Boolean(error)}
            placeholder={config.ejemplo}
            value={texto}
            maxLength={1000}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setIntento(false);
            }}
          />
        </Field>
        )}
      </div>
    </ConfirmDialog>
  );
};

export default ModalFlujoAprobacion;
