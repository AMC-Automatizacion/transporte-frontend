/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: Modal.tsx
 * Responsabilidad: El modal del sistema de diseño —velo, tarjeta blanca, cabecera con kicker, título,
 *   pasos y aspa, cuerpo con su propio desplazamiento y pie a la derecha— con la conducta accesible
 *   de toda capa y la confirmación «¿Descartar los cambios?». Ofrece también las piezas que
 *   comparten las demás capas: `CapaModal` (el marco sin descarte), `BotonCapa`, `BotonCerrarCapa` y
 *   `PasosCapa`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SECCIÓN 18 DEL DS. Ancho `estandar` min(100 %, 36rem), `confirmacion` 30rem y `amplio` 56rem; radio
 * 1.05rem, sombra de modal y entrada de .18 s. Cabecera blanca con filete: kicker en versalitas
 * (12 px, la regla de texto mínimo sube el .68rem del DS), título de 1.4rem en secondary y aspa de
 * 2.45rem. Los pasos opcionales van en la cabecera. El cuerpo se desplaza solo; el pie va a la
 * derecha con .9rem entre botones y la nota a la izquierda.
 *
 * CONDUCTA. La de `usePanelAccesible`: foco atrapado y devuelto, y Escape y el velo solo en la capa de
 * arriba. Con `bloqueado` (un envío en curso) nada cierra y el aspa no se muestra. Con `hayCambios`,
 * el aspa, Escape y el velo preguntan «¿Descartar los cambios?» [Seguir editando] / [Descartar], como
 * `DialogoModal` de Ejecución.
 *
 * BOTONES DE CAPA. `BotonCapa` pinta los botones de los pies de modales, cajones y popovers con el
 * aspecto de la sección 08: es `ModalButton` (cancelar rojo, guardar azul, firmar verde, eliminar
 * rojo, secundario) más `advertencia` en naranja, que la aprobación necesita. Misma conducta: apagado
 * con `aria-disabled` y el motivo en el `title`, `onClickApagado`, «cargando» con su indicador.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useRef, useState, type FC, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";

import type { AccionModal } from "./clasesBoton.ts";
import ModalButton, { type ModalButtonProps } from "./ModalButton.tsx";
import Iconos from "../common/Iconos.tsx";
import { usePanelAccesible } from "../../hooks/usePanelAccesible.ts";

/* ───────────────────────────── Botón de capa ───────────────────────────── */

/**
 * El papel del botón en el pie: decide su color (sección 08 del DS). Las cinco de `ModalButton` y
 * `advertencia` (naranja: «↩ Devolver», «↺ Reabrir» de la aprobación), que `ModalButton` no tiene.
 */
export type AccionBotonCapa = AccionModal | "advertencia";

export type BotonCapaProps = Omit<ModalButtonProps, "accion" | "children"> & {
  accion?: AccionBotonCapa;
  children?: ReactNode;
};

/**
 * Los botones de los pies de modales, cajones, popovers y la barra de pasos: `ModalButton` del grupo
 * de controles y, para `advertencia`, el mismo botón con el naranja del tema (`ds-boton-capa`).
 */
export const BotonCapa: FC<BotonCapaProps> = ({
  accion = "secundario",
  cargando = false,
  deshabilitado = false,
  motivoDeshabilitado,
  type = "button",
  form,
  onClick,
  onClickApagado,
  className,
  children,
  icono,
  ref,
}) => {
  if (accion !== "advertencia") {
    return (
      <ModalButton
        ref={ref}
        accion={accion}
        icono={icono}
        cargando={cargando}
        deshabilitado={deshabilitado}
        motivoDeshabilitado={motivoDeshabilitado}
        type={type}
        form={form}
        onClick={onClick}
        onClickApagado={onClickApagado}
        className={className}
      >
        {children}
      </ModalButton>
    );
  }
  const apagado = deshabilitado || Boolean(motivoDeshabilitado) || cargando;
  return (
    <button
      ref={ref}
      type={type}
      form={form}
      data-accion={accion}
      className={`ds-boton-capa${className ? ` ${className}` : ""}`}
      title={motivoDeshabilitado ?? undefined}
      aria-disabled={apagado || undefined}
      aria-busy={cargando || undefined}
      onClick={(evento) => {
        if (apagado) {
          evento.preventDefault();
          if (!cargando) onClickApagado?.();
          return;
        }
        onClick?.(evento);
      }}
    >
      {cargando ? (
        <span className="loading loading-spinner loading-sm" aria-hidden="true" />
      ) : (
        icono && <Iconos nombre={icono} />
      )}
      {children}
    </button>
  );
};

/* ───────────────────────────── Aspa ───────────────────────────── */

type BotonCerrarCapaProps = {
  onClick: () => void;
  deshabilitado?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

/** El aspa cuadrada de la cabecera: hace lo mismo que Escape. */
export const BotonCerrarCapa: FC<BotonCerrarCapaProps> = ({ onClick, deshabilitado = false, ref }) => (
  <button
    ref={ref}
    type="button"
    aria-label="Cerrar"
    aria-disabled={deshabilitado || undefined}
    className="ds-capa-cerrar"
    onClick={() => {
      if (!deshabilitado) onClick();
    }}
  >
    <Iconos nombre="cerrar" />
  </button>
);

/* ───────────────────────────── Pasos ───────────────────────────── */

/** Los pasos de la cabecera: rótulos y el índice (desde 0) del actual. */
export type PasosModal = { etiquetas: string[]; actual: number };

/** Los pasos de la cabecera: hechos con ✓, el actual resaltado y la línea entre ellos. */
export const PasosCapa: FC<PasosModal> = ({ etiquetas, actual }) => (
  <ol className="ds-pasos" aria-label="Pasos">
    {etiquetas.map((etiqueta, indice) => {
      const estado = indice < actual ? "hecho" : indice === actual ? "actual" : "pendiente";
      return (
        <li
          key={etiqueta}
          className="flex items-center gap-2"
          aria-current={estado === "actual" ? "step" : undefined}
        >
          {indice > 0 && <span className="ds-paso-linea" aria-hidden="true" />}
          <span className="ds-paso-punto" data-estado={estado} aria-hidden="true">
            {estado === "hecho" ? "✓" : indice + 1}
          </span>
          <span className="ds-paso-etiqueta" data-estado={estado}>
            {etiqueta}
            {estado === "hecho" && <span className="sr-only"> (hecho)</span>}
          </span>
        </li>
      );
    })}
  </ol>
);

/* ───────────────────────────── Marco ───────────────────────────── */

/** `estandar` 36rem · `confirmacion` 30rem · `amplio` 56rem (tablas dentro). */
/** `extenso` (2026-12-03): dos columnas, como «Vehículos de hoy». */
export type AnchoModal = "estandar" | "confirmacion" | "amplio" | "extenso";

/** Atributos `data-*` que el llamador quiere en la tarjeta (las pruebas los buscan). */
type AtributosDatos = { [clave: `data-${string}`]: string | undefined };

export type CapaModalProps = {
  abierto: boolean;
  /** Escape, el velo y el aspa. Sin él no hay aspa ni cierre. */
  onCerrar?: () => void;
  /** Mientras se procesa: nada cierra y el aspa no se muestra. */
  bloqueado?: boolean;
  kicker?: string;
  titulo: string;
  /** El símbolo opcional a la izquierda del título («✍», el icono de un mensaje). */
  icono?: ReactNode;
  /** Clases del recuadro del icono (el color de la familia de un mensaje). */
  claseIcono?: string;
  ancho?: AnchoModal;
  pasos?: PasosModal;
  /** El aspa de la cabecera (por omisión, sí). Los mensajes no la llevan: tienen su botón seguro. */
  conAspa?: boolean;
  /** `alertdialog` para los mensajes. */
  rol?: "dialog" | "alertdialog";
  /** El id del texto que describe la capa (`aria-describedby`). */
  idDescripcion?: string;
  /** La marca del velo para las pruebas: `data-velo-modal` o `data-velo-mensaje`. */
  marcaVelo?: "modal" | "mensaje";
  atributos?: AtributosDatos;
  onKeyDown?: (evento: KeyboardEvent<HTMLDivElement>) => void;
  /** Los botones del pie, a la derecha (el principal al final). */
  pie?: ReactNode;
  /** A la izquierda del pie: «Esta acción no se puede deshacer». */
  notaPie?: ReactNode;
  /** El contenedor de los botones del pie (el foco inicial de un pie propio). */
  refPie?: Ref<HTMLDivElement>;
  children?: ReactNode;
};

/** El marco del modal con su conducta accesible; sin la confirmación de descarte. */
export const CapaModal: FC<CapaModalProps> = ({
  abierto,
  onCerrar,
  bloqueado = false,
  kicker,
  titulo,
  icono,
  claseIcono,
  ancho = "estandar",
  pasos,
  conAspa = true,
  rol = "dialog",
  idDescripcion,
  marcaVelo = "modal",
  atributos,
  onKeyDown,
  pie,
  notaPie,
  refPie,
  children,
}) => {
  const tarjeta = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const cerrar = bloqueado ? undefined : onCerrar;
  const { esCapaSuperior } = usePanelAccesible(abierto, cerrar, tarjeta);

  if (!abierto) return null;

  const marca = marcaVelo === "mensaje" ? { "data-velo-mensaje": "" } : { "data-velo-modal": "" };

  return createPortal(
    <div className="ds-capa-raiz">
      {/* El velo: el mismo camino que Escape, y solo si es la capa de arriba. */}
      <div
        aria-hidden="true"
        {...marca}
        className="ds-capa-velo"
        onClick={() => {
          if (esCapaSuperior()) cerrar?.();
        }}
      />
      <div
        ref={tarjeta}
        role={rol}
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idDescripcion}
        aria-busy={bloqueado || undefined}
        tabIndex={-1}
        data-ancho={ancho}
        onKeyDown={onKeyDown}
        className="ds-modal"
        {...atributos}
      >
        <header className="ds-capa-cabecera">
          {icono !== undefined && (
            <span aria-hidden="true" className={`ds-capa-icono ${claseIcono ?? ""}`} data-icono-modal="">
              {icono}
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            {kicker && <p className="ds-capa-kicker select-none">{kicker}</p>}
            <h2 id={idTitulo} className="ds-capa-titulo">
              {titulo}
            </h2>
            {pasos && <PasosCapa {...pasos} />}
          </div>
          {conAspa && onCerrar && !bloqueado && <BotonCerrarCapa onClick={onCerrar} />}
        </header>
        <div className="ds-capa-cuerpo" data-cuerpo-modal="">
          {children}
        </div>
        {(pie !== undefined || notaPie) && (
          <footer className="ds-capa-pie">
            {notaPie && (
              <p className="ds-capa-nota-pie" data-nota-modal="">
                {notaPie}
              </p>
            )}
            <div ref={refPie} className="flex flex-wrap items-center justify-end gap-[0.9rem]">
              {pie}
            </div>
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
};

/* ───────────────────────────── Descarte ───────────────────────────── */

type DescartarCambiosProps = {
  abierto: boolean;
  onSeguir: () => void;
  onDescartar: () => void;
};

/** «¿Descartar los cambios?» [Seguir editando] / [Descartar]: se apila sobre el modal. */
const DescartarCambios: FC<DescartarCambiosProps> = ({ abierto, onSeguir, onDescartar }) => {
  const seguir = useRef<HTMLButtonElement>(null);
  const idTexto = useId();

  // El foco empieza en el botón seguro (después del hook de capas, que enfoca la tarjeta).
  useEffect(() => {
    if (abierto) seguir.current?.focus();
  }, [abierto]);

  return (
    <CapaModal
      abierto={abierto}
      onCerrar={onSeguir}
      titulo="¿Descartar los cambios?"
      ancho="confirmacion"
      rol="alertdialog"
      conAspa={false}
      idDescripcion={idTexto}
      pie={
        <>
          <BotonCapa ref={seguir} accion="secundario" onClick={onSeguir}>
            Seguir editando
          </BotonCapa>
          <BotonCapa accion="eliminar" onClick={onDescartar}>
            Descartar
          </BotonCapa>
        </>
      }
    >
      <p id={idTexto} className="text-sm text-app-muted">
        Lo que escribió en esta ventana todavía no se guardó y se perderá si la cierra.
      </p>
    </CapaModal>
  );
};

/* ───────────────────────────── Modal ───────────────────────────── */

export type ModalProps = Omit<CapaModalProps, "onCerrar"> & {
  onCerrar?: () => void;
  /** Hay trabajo sin guardar: cerrar por cualquier camino pregunta antes. */
  hayCambios?: boolean;
};

const Modal: FC<ModalProps> = ({ abierto, onCerrar, bloqueado = false, hayCambios = false, ...resto }) => {
  const [confirmando, setConfirmando] = useState(false);

  // Al cerrarse, una confirmación pendiente no sobrevive a la siguiente apertura.
  const [abiertoAntes, setAbiertoAntes] = useState(abierto);
  if (abiertoAntes !== abierto) {
    setAbiertoAntes(abierto);
    if (!abierto) setConfirmando(false);
  }

  const intentarCerrar = onCerrar
    ? () => {
        if (bloqueado || confirmando) return;
        if (hayCambios) setConfirmando(true);
        else onCerrar();
      }
    : undefined;

  return (
    <>
      <CapaModal abierto={abierto} onCerrar={intentarCerrar} bloqueado={bloqueado} {...resto} />
      <DescartarCambios
        abierto={abierto && confirmando}
        onSeguir={() => setConfirmando(false)}
        onDescartar={() => {
          setConfirmando(false);
          onCerrar?.();
        }}
      />
    </>
  );
};

export default Modal;
