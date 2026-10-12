/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Edición y adicional de operativos
 * Archivo: DrawerOperativo.tsx
 * Responsabilidad: El cajón lateral único de un operativo —editar, adicional o solo personal—:
 *                  cabecera, cuerpo por secciones, pie fijo con su estado y confirmación de descarte.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN SOLO CAJÓN PARA TODO LO QUE TOCA UN OPERATIVO (2026-10-08). Nació como el cajón del adicional
 * (`DrawerAdicionalOperativo`) y el mismo día absorbió la edición: Mis operativos usaba otro cajón
 * más angosto (`DrawerEdicionOperativo`) y Registro de operativo dos `DrawerLateral` sueltos, cada
 * uno con su pie. Ahora los cinco caminos montan este componente y solo cambia el CONTENIDO:
 *
 * | `modo` | Quién | Cuerpo | Pie |
 * |---|---|---|---|
 * | `adicional` | Órdenes, Mis operativos | `PanelAdicionalOperativo` | Cancelar · Registrar adicional |
 * | `editar` | Mis operativos, Registro | `PanelEdicionOperativo` | Cancelar · Guardar cambios (o solo Cerrar en lectura) |
 * | `personal` | aporte y patrulla (Mis operativos, Registro) | `PanelEdicionOperativo` en solo-personal | Cancelar |
 *
 * El ancho, la forma, el velo, la animación, el foco, el error del servidor sobre el pie y la
 * confirmación de descarte son los mismos en los tres. Si un día cambian, cambian aquí.
 *
 * ES UN ENVOLTORIO: no conoce el servicio ni arma la petición. La página sigue siendo dueña del
 * borrador y de `onGuardar`; aquí solo se ordena la presentación y se decide cuándo cerrar.
 *
 * SE MONTA SOLO MIENTRAS HAY OPERATIVO (`{operativo && <DrawerOperativo key=… />}`): cada apertura
 * nace con su estado limpio, y al desmontarse `usePanelAccesible` devuelve el foco al botón de la
 * fila que lo abrió.
 *
 * EL BOTÓN PRINCIPAL SE VE APAGADO, PERO SE PUEDE PULSAR. Con algo pendiente lleva `aria-disabled`
 * y el aspecto del deshabilitado; al pulsarlo Formik valida y `FocoAlPrimerError` lleva el
 * desplazamiento y el foco al primer campo que falta. Solo se deshabilita de verdad mientras se
 * guarda o si el cuadro lo bloquea. En «editar» con la ventana cerrada (`soloLectura`) ni se pinta:
 * se abre para consultar.
 *
 * CERRAR CON CAMBIOS PIDE CONFIRMACIÓN, por los cuatro caminos (✕, Cancelar, Escape y clic en el
 * velo), porque los cuatro llegan a `intentarCerrar`. La función es ESTABLE —lee el estado por
 * referencias—: si cambiara, `usePanelAccesible` volvería a montarse y movería el foco. En «personal»
 * nunca pregunta: cada persona ya se guardó en su clic.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";

import DrawerLateral from "../common/DrawerLateral.tsx";
import ModalConfirmacion from "../common/ModalConfirmacion.tsx";
import PanelAdicionalOperativo, {
  type PanelAdicionalOperativoProps,
} from "./PanelAdicionalOperativo.tsx";
import PanelEdicionOperativo, {
  type PanelEdicionOperativoProps,
} from "./PanelEdicionOperativo.tsx";
import type { EstadoEnvio } from "./FormularioOperativo.tsx";
import type { Operativo } from "../../interfaces/Operativo.ts";
import { colorDeTextoSobre } from "../../utils/banner.util.ts";
import { cambiaronZonales } from "../../utils/edicionOperativo.util.ts";

/** `id` del `<form>` del cajón: el botón del pie lo envía con `form=`. Uno abierto a la vez. */
const ID_FORM = "form-drawer-operativo";

/** Lo que falta, con el rótulo corto del pie («Horario», no «horario del personal»). */
const ROTULO_CORTO: Record<string, string> = {
  "personal asignado": "Personal",
  "horario del personal": "Horario",
};

const rotuloDelPie = (nombre: string): string => {
  const corto = ROTULO_CORTO[nombre] ?? nombre;
  return corto.charAt(0).toUpperCase() + corto.slice(1);
};

type AvisoServidor = { texto: string; clase: string };

type PropsComunes = {
  /** Cierra y DESCARTA lo capturado. Se llama ya confirmado: el cajón pregunta antes si hace falta. */
  onCerrar: () => void;
  /** Error del servidor al guardar: se muestra dentro del cajón, sobre el pie, sin cerrarlo. */
  errorServidor?: AvisoServidor | null;
  /** Aviso propio de la pantalla al principio del cuerpo (cuadro cerrado, ventana cerrada, 409…). */
  avisoContexto?: ReactNode;
  /** Título si el del modo no basta (p. ej. «Editar patrulla …»). */
  titulo?: string;
  /** Qué se pierde al descartar, si no es lo de siempre (p. ej. la patrulla: su personal ya se guardó). */
  mensajeDescarte?: string;
};

type PropsAdicional = PropsComunes & {
  modo: "adicional";
} & Omit<PanelAdicionalOperativoProps, "onCancelar" | "idForm" | "onEstadoEnvio">;

type PropsPanelEdicion = Omit<
  PanelEdicionOperativoProps,
  "onCancelar" | "idForm" | "onEstadoEnvio"
>;

type PropsEditar = PropsComunes & {
  modo: "editar";
  /** Ventana cerrada o cuadro cerrado: se abre para consultar, sin «Guardar cambios». */
  soloLectura: boolean;
  /** Personal del borrador sin aplicar (alta, baja, turno o trámite): cuenta como cambio. */
  personalPendiente: boolean;
  /** Si el borrador cambió el turno de alguien que ya iba: puede descuadrar el transporte. */
  horarioCambiado: boolean;
} & PropsPanelEdicion;

type PropsPersonal = PropsComunes & {
  modo: "personal";
  titulo: string;
} & PropsPanelEdicion;

export type DrawerOperativoProps = PropsAdicional | PropsEditar | PropsPersonal;

/** Chip del formulario con el color del banner que entrega el servidor (regla 3). */
const ChipFormulario: FC<{ operativo: Operativo }> = ({ operativo }) => (
  <span
    className="badge badge-sm min-w-0 max-w-full"
    title={`${operativo.formulario.numero}. ${operativo.formulario.nombre}`}
    style={{
      backgroundColor: operativo.formulario.colorFondo,
      color: colorDeTextoSobre(operativo.formulario.colorFondo),
    }}
  >
    {/* El número va en el texto: el color acompaña, no informa solo (regla 6). */}
    <span className="min-w-0 truncate">
      {operativo.formulario.numero}. {operativo.formulario.nombre}
    </span>
  </span>
);

const DrawerOperativo: FC<DrawerOperativoProps> = (props) => {
  const { onCerrar, errorServidor = null, avisoContexto } = props;
  const operativo = props.modo === "adicional" ? props.origen : props.operativo;
  const guardando = props.guardando;

  // `null` hasta que el formulario informa: así el primer pintado no cree que todo cambió.
  const [estado, setEstado] = useState<EstadoEnvio | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  /*
    ADICIONAL · ¿CAMBIÓ EL PERSONAL RESPECTO DE LO HEREDADO? Al abrir, el cajón hereda solo a quien
    sigue elegible; eso no es un cambio de quien captura. Sí lo es quitar o sumar a alguien, o
    fijarle un horario o un trámite (los heredados nacen sin horario).
  */
  const personalAdicionalModificado = useMemo(() => {
    if (props.modo !== "adicional") return false;
    const heredables = new Set(
      props.origen.personal
        .filter(
          (persona) =>
            props.candidatos.find((fila) => fila.id === persona.funcionarioId)
              ?.elegible,
        )
        .map((persona) => persona.funcionarioId),
    );
    const agregados = new Set(
      props.personalAgregado.map((persona) => persona.funcionarioId),
    );
    const mismaGente =
      heredables.size === agregados.size &&
      [...agregados].every((id) => heredables.has(id));
    const algoFijado = props.personalAgregado.some(
      (persona) =>
        Boolean(persona.horaInicio) ||
        Boolean(persona.horaFin) ||
        Boolean(persona.tramiteCodigo),
    );
    return !mismaGente || algoFijado;
  }, [props]);

  // Las zonales con que se abrió la edición: contra ellas se juzga si el transporte se descuadra.
  // Las mismas que siembra `comoValoresDeFormulario`: todas las del operativo.
  const zonalesOriginales = useMemo(
    () => operativo.zonales.map((zonal) => zonal.id),
    [operativo],
  );

  const hayCambios =
    props.modo === "personal"
      ? false
      : (estado?.hayCambios ?? false) ||
        (props.modo === "adicional"
          ? personalAdicionalModificado
          : props.personalPendiente);

  /*
    EDITAR · AVISO DE LA DAF. Conductor y placa se eligieron para un horario y una zona; si el
    borrador mueve cualquiera de los dos, la DAF puede tener que reasignar. Es informativo: el
    servidor decide (y, si cambia el tipo de transporte, pregunta aparte con su propio modal).
  */
  const avisoTransporte =
    props.modo === "editar" &&
    !props.soloLectura &&
    operativo.estadoTransporte === "ASIGNADO" &&
    (props.horarioCambiado ||
      (estado !== null &&
        cambiaronZonales(estado.zonalesIds, zonalesOriginales)));

  // Referencias para que `intentarCerrar` sea estable (ver la cabecera).
  const refHayCambios = useRef(hayCambios);
  const refGuardando = useRef(guardando);
  const refConfirmando = useRef(confirmando);
  const refOnCerrar = useRef(onCerrar);
  useEffect(() => {
    refHayCambios.current = hayCambios;
    refGuardando.current = guardando;
    refConfirmando.current = confirmando;
    refOnCerrar.current = onCerrar;
  }, [hayCambios, guardando, confirmando, onCerrar]);

  const intentarCerrar = useCallback(() => {
    // Mientras se guarda no se cierra; con la confirmación abierta, la decide ella.
    if (refGuardando.current || refConfirmando.current) return;
    if (refHayCambios.current) setConfirmando(true);
    else refOnCerrar.current();
  }, []);

  /*
    EL FOCO, AL PRIMER CAMPO EDITABLE AL ABRIR. `usePanelAccesible` lo deja en el panel (y guarda
    el botón de la fila para devolvérselo); aquí se baja al primer control de captura, una vez,
    tras el primer pintado. Se saltan los combobox de los selectores flotantes: enfocarlos abre su
    lista, y el cajón no debe nacer con un desplegable abierto.
  */
  const cuerpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const espera = window.setTimeout(() => {
      cuerpo.current
        ?.querySelector<HTMLElement>(
          'input:not([disabled]):not([type="hidden"]):not([role="combobox"]), select:not([disabled]), textarea:not([disabled])',
        )
        ?.focus();
    }, 0);
    return () => window.clearTimeout(espera);
  }, []);

  const faltantes = estado?.faltantes ?? [];
  const incompleto = faltantes.length > 0;

  // «N de M efectivos» compara con el original del adicional; al editar, el personal es el propio.
  const total =
    props.modo === "adicional"
      ? props.personalAgregado.length
      : operativo.personal.length;
  const delOrigen = props.modo === "adicional" ? operativo.personal.length : 0;
  const textoEfectivos =
    delOrigen > 0
      ? `${total} de ${delOrigen} efectivos`
      : `${total} ${total === 1 ? "efectivo" : "efectivos"}`;

  const titulo =
    props.titulo ??
    (props.modo === "adicional" ? "Operativo adicional" : "Editar operativo");

  // El botón principal: no en «personal» (nada que enviar) ni al consultar en lectura.
  const conAccion =
    props.modo === "adicional" ||
    (props.modo === "editar" && !props.soloLectura);
  const textoAccion =
    props.modo === "adicional" ? "Registrar adicional" : "Guardar cambios";
  const textoGuardando =
    props.modo === "adicional" ? "Registrando…" : "Guardando…";
  const textoListo =
    props.modo === "adicional" ? "listo para registrar" : "Sin cambios pendientes";

  return (
    <>
      <DrawerLateral
        abierto
        ancho="amplio"
        titulo={titulo}
        subtitulo={
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <span>
              {props.modo === "adicional"
                ? `de ${operativo.identificador}`
                : operativo.identificador}
            </span>
            <ChipFormulario operativo={operativo} />
          </span>
        }
        onCerrar={intentarCerrar}
        pie={
          <div className="flex flex-col gap-3">
            {/* Error del servidor: dentro del cajón, sobre el pie, y el cajón sigue abierto. */}
            {errorServidor && (
              <div
                className={`alert ${errorServidor.clase}`}
                role="alert"
              >
                <span className="text-sm">{errorServidor.texto}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {props.modo === "personal" ? (
                <p className="text-sm text-app-muted">
                  Cada persona se guarda en el momento.
                </p>
              ) : (
                <p
                  role="status"
                  className={`text-sm ${conAccion && (incompleto || hayCambios) ? "text-app-label" : "text-app-muted"}`}
                >
                  {textoEfectivos}
                  {" · "}
                  {/* En lectura no hay nada que completar: se dice eso, no lo que faltaría. */}
                  {props.modo === "editar" && props.soloLectura ? (
                    <span>Solo lectura</span>
                  ) : incompleto ? (
                    `faltan: ${faltantes.map(rotuloDelPie).join(", ")}`
                  ) : props.modo === "editar" ? (
                    <span>
                      {hayCambios ? "Cambios sin guardar" : textoListo}
                    </span>
                  ) : (
                    textoListo
                  )}
                </p>
              )}
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={intentarCerrar}
                  disabled={guardando}
                >
                  {conAccion ? "Cancelar" : "Cerrar"}
                </button>
                {conAccion && (
                  <button
                    type="submit"
                    form={ID_FORM}
                    className="btn btn-primary"
                    disabled={props.bloqueado || guardando}
                    aria-disabled={incompleto || undefined}
                    title={
                      incompleto
                        ? `Falta completar: ${faltantes.join(", ")}.`
                        : undefined
                    }
                  >
                    {guardando ? (
                      <>
                        <span
                          className="loading loading-spinner loading-sm"
                          aria-hidden="true"
                        />
                        {textoGuardando}
                      </>
                    ) : (
                      textoAccion
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        }
      >
        <div
          ref={cuerpo}
          className="flex flex-col gap-4"
          // Un solo componente para los tres modos: las pruebas de cada pantalla lo comprueban.
          data-drawer-operativo={props.modo}
        >
          {avisoContexto}
          {avisoTransporte && (
            <div
              className="alert alert-info alert-soft"
              role="note"
            >
              <span className="text-sm">
                Este cambio puede dejar el transporte pendiente de reasignación por
                la DAF.
              </span>
            </div>
          )}
          {props.modo === "adicional" ? (
            <PanelAdicionalOperativo
              {...panelDe(props)}
              idForm={ID_FORM}
              onCancelar={intentarCerrar}
              onEstadoEnvio={setEstado}
            />
          ) : (
            <PanelEdicionOperativo
              {...panelDe(props)}
              idForm={ID_FORM}
              onCancelar={intentarCerrar}
              onEstadoEnvio={setEstado}
            />
          )}
        </div>
      </DrawerLateral>

      <ModalConfirmacion
        abierto={confirmando}
        titulo={
          props.modo === "adicional"
            ? "¿Descartar el operativo adicional?"
            : "¿Descartar los cambios?"
        }
        mensaje={
          props.mensajeDescarte ??
          (props.modo === "adicional"
            ? "Se perderá lo capturado: el personal, su horario y los demás datos."
            : "Se perderán los cambios en el personal asignado y en los datos del operativo (punto de encuentro, zonales, instituciones, tipo de control y observaciones nuevas). Nada se ha guardado todavía.")
        }
        textoNo="Seguir editando"
        textoSi="Descartar"
        onCancelar={() => setConfirmando(false)}
        onConfirmar={() => {
          setConfirmando(false);
          onCerrar();
        }}
      />
    </>
  );
};

/** Las propiedades del panel, sin las del cajón: cada panel recibe solo lo suyo. */
function panelDe(
  props: PropsAdicional,
): Omit<PanelAdicionalOperativoProps, "onCancelar" | "idForm" | "onEstadoEnvio">;
function panelDe(props: PropsEditar | PropsPersonal): PropsPanelEdicion;
function panelDe(props: DrawerOperativoProps) {
  if (props.modo === "adicional") {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { modo, onCerrar, errorServidor, avisoContexto, titulo, mensajeDescarte, ...panel } =
      props;
    return panel;
  }
  if (props.modo === "editar") {
    const {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      modo, onCerrar, errorServidor, avisoContexto, titulo, mensajeDescarte,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      soloLectura, personalPendiente, horarioCambiado,
      ...panel
    } = props;
    return panel;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { modo, onCerrar, errorServidor, avisoContexto, titulo, mensajeDescarte, ...panel } =
    props;
  return panel;
}

export default DrawerOperativo;
