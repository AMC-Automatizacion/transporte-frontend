/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: Drawer.tsx
 * Responsabilidad: El cajón derecho a toda la altura del sistema de diseño —velo, panel blanco,
 *   cabecera, cuerpo y pie con los botones de capa— con la conducta del cajón estándar: estado del
 *   pie, descarte, guardado, foco y modo lectura. Ofrece también `BarraPieCapa`, la barra del pie
 *   (estado a la izquierda, acciones a la derecha) que comparte con el alta del registro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SECCIÓN 19 DEL DS. Pegado a la derecha, blanco, sombra lateral y entrada de .22 s; anchos sm 480 ·
 * md 640 · lg 880 (`--ancho-cajon-*`), el 100 % por debajo de `md`. La MISMA cabecera, tarjetas y
 * botones que el modal: cabecera blanca con filete (título de 1.4rem en secondary, subtítulo y aspa
 * de 2.45rem), cuerpo con su propio desplazamiento (el único) y pie blanco con filete arriba.
 *
 * Es la API de `DrawerLateral` (que queda como adaptador) y conserva su conducta:
 *   · PIE: [extraPie · estado] ··· [Más acciones] [accionesPie] [Cancelar] [Guardar]. Cancelar es el
 *     botón de capa rojo y Guardar el azul; en lectura, [Cerrar] neutro (+ [Listo]). El estado va en
 *     `role="status"` y nunca solo por color: el error y el listo llevan su icono (regla 6).
 *   · DESCARTE: con `sucio`, el aspa, Escape, el velo y «Cancelar» preguntan «¿Descartar cambios?»;
 *     sin cambios, cierran. Mientras `guardando` no cierra nada y el cuerpo va `inert`.
 *   · FOCO: al abrir, el primer campo editable; en lectura, el aspa. Tras «Guardar» con errores, el
 *     primer campo inválido.
 *   · `alEscape`: Escape hace eso (volver a la vista anterior) y el aspa y el velo cierran.
 *   · UN CAJÓN A LA VEZ: la pila de capas de `usePanelAccesible` avisa en desarrollo si se abre otro.
 *
 * Ajustes del 2026-11-27 (plan `PLAN-ajustes-design-system.md`): la cabecera es la del modal, con
 * antetítulo (`kicker`; sin él, el nombre de la pantalla, D5) y el subtítulo en una línea de .82rem.
 * En lectura con acción principal, salir es «Cancelar» rojo y la acción, el botón azul.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import ConfirmDialog from "./ConfirmDialog.tsx";
import { BotonCapa, BotonCerrarCapa } from "./Modal.tsx";
import { MenuFila, type OpcionMenu } from "./MenuFila.tsx";
import Alert from "./Alert.tsx";
import Iconos from "../common/Iconos.tsx";
import { usePanelAccesible } from "../../hooks/usePanelAccesible.ts";
import { enfocarPrimerError } from "../../utils/enfocarPrimerError.util.ts";
import type { VarianteAviso } from "../../utils/errorApi.util.ts";
import { nombrePantallaActual } from "../../utils/pantallaActual.util.ts";

/* ───────────────────────────── Barra del pie ───────────────────────────── */

export type TonoEstadoPie = "sinCambios" | "pendiente" | "cambios" | "error" | "listo";

/**
 * Lo que dice el pie a la izquierda: «Sin cambios pendientes», «N campos por completar»,
 * «Cambios sin guardar», «Falta: …», «Listo para guardar».
 */
export type EstadoPie = { tono: TonoEstadoPie; texto: string };

/** Los colores de los mensajes estándar sobre el blanco del pie (regla 19). */
const CLASE_TONO: Record<TonoEstadoPie, string> = {
  sinCambios: "text-app-muted",
  pendiente: "text-app-muted",
  cambios: "text-[var(--app-msg-advertencia-fg)]",
  error: "text-[var(--app-msg-error-fg)]",
  listo: "font-semibold text-[var(--app-msg-exito-fg)]",
};

/** `cajon` (el pie del cajón, con su relleno) o `pagina` (el pie del alta del registro). */
export type VarianteBarraPie = "cajon" | "pagina";

type BarraPieCapaProps = {
  variante?: VarianteBarraPie;
  estadoPie?: EstadoPie | null;
  /** Se está guardando: el estado dice «Guardando…» con su indicador. */
  guardando?: boolean;
  /** Antes del estado, a la izquierda: «Agregar otro después». */
  extraPie?: ReactNode;
  /** Clases de acomodo (relleno, esquinas) que pone cada sitio. */
  className?: string;
  /** El valor de `data-tono` (las pruebas y el registro lo buscan). */
  marca?: string;
  /** Las acciones, a la derecha. */
  children: ReactNode;
};

/** La barra del pie: [extraPie · estado] ··· [acciones], blanca con filete arriba. */
export const BarraPieCapa: FC<BarraPieCapaProps> = ({
  variante = "cajon",
  estadoPie,
  guardando = false,
  extraPie,
  className = "",
  marca,
  children,
}) => {
  const estado = guardando ? (
    <span className="inline-flex items-center gap-1.5 text-sm text-app-muted">
      <span className="loading loading-spinner loading-sm" aria-hidden="true" />
      Guardando…
    </span>
  ) : (
    estadoPie && (
      <span className={`inline-flex items-center gap-1.5 text-sm ${CLASE_TONO[estadoPie.tono]}`}>
        {estadoPie.tono === "error" && <Iconos nombre="alerta" />}
        {estadoPie.tono === "listo" && <Iconos nombre="check" />}
        {estadoPie.texto}
      </span>
    )
  );

  const base =
    variante === "cajon"
      ? "ds-capa-pie"
      : "flex flex-wrap items-center gap-3 border-t border-[var(--app-line)] bg-base-100";

  return (
    <div className={`${base} ${className}`} data-tono={marca ?? variante}>
      {extraPie}
      <div role="status" aria-live="polite" className="mr-auto">
        {estado}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-[0.9rem]">{children}</div>
    </div>
  );
};

/* ───────────────────────────── Cajón ───────────────────────────── */

/** sm 480 · md 640 · lg 880; 100 % por debajo de `md`. */
export type AnchoDrawer = "lg" | "md" | "sm";

export type DrawerProps = {
  abierto: boolean;
  /**
   * Antetítulo sobre el título (12 px, mayúsculas, muted). Sin él, el nombre de la pantalla según
   * el menú (`nombrePantallaActual`); `null` lo quita.
   */
  kicker?: string | null;
  /** Título del cajón; es el nombre accesible del diálogo (`aria-labelledby`). */
  titulo: string;
  /** Contexto bajo el título. Admite un nodo (identificador en mono, distintivo de color…). */
  subtitulo?: ReactNode;
  /** Línea de ayuda opcional al principio del cuerpo. */
  ayuda?: string;
  /** Sin `onCerrar` no se pinta el aspa ni cierra con Escape/velo. */
  onCerrar?: () => void;
  /** Escape hace esto en lugar de cerrar (el aspa y el velo siguen cerrando). */
  alEscape?: () => void;
  /** «lg» por omisión; «md» para los formularios cortos. */
  ancho?: AnchoDrawer;
  /** «form» (por omisión) con Cancelar + Guardar; «lectura» con Cerrar (+ Listo). */
  modo?: "form" | "lectura";
  /** Hay cambios sin guardar: cerrar pregunta antes. */
  sucio?: boolean;
  /** Se está guardando: nada cierra, el cuerpo queda `inert` y el botón dice «Guardando…». */
  guardando?: boolean;
  /** Acción del botón principal (si no hay `formId`). */
  onGuardar?: () => void;
  /** Con `formId`, el botón principal envía ese `<form>`. */
  formId?: string;
  /** Rótulo del botón principal; «Guardar» por omisión. */
  textoGuardar?: string;
  estadoPie?: EstadoPie | null;
  /** Apagado de verdad, con el motivo en el `title`. En lectura, el de «Listo». */
  motivoGuardar?: string | null;
  /** Se ve apagado pero al pulsarlo valida igual (lleva al primer error). */
  guardarPendiente?: boolean;
  /** Antes del estado, a la izquierda: «Agregar otro después». */
  extraPie?: ReactNode;
  /** Antes de Cancelar/Cerrar, a la derecha: «← Atrás», «Imprimir». */
  accionesPie?: ReactNode;
  /** Las acciones secundarias del pie, en un menú «Más acciones». */
  masAcciones?: OpcionMenu[];
  /** El mensaje del servidor, tal cual (regla 7), sobre el pie. */
  errorServidor?: ReactNode;
  /** La familia del mensaje del servidor según su trato; «error» por omisión. */
  varianteErrorServidor?: VarianteAviso;
  /** Qué se pierde al descartar, si no es lo de siempre. */
  mensajeDescarte?: string;
  /** Modo lectura: rótulo y acción del botón principal («Listo»). */
  textoAccionLectura?: string;
  onAccionLectura?: () => void;
  /** Lectura con acción principal: rótulo del botón rojo de salir («Cancelar» por omisión). */
  textoSalirLectura?: string;
  /** Fondo propio del cuerpo (la ficha gris). */
  claseCuerpo?: string;
  /**
   * Abierto desde un modal (2026-12-03, «Programar mantenimiento» desde «Vehículos de hoy»): va en la
   * capa del modal (`--z-modal`). Se monta después, así que se pinta encima, con su propio velo; las
   * confirmaciones que abra se montan aún después y quedan sobre él.
   */
  sobreModal?: boolean;
  children: ReactNode;
};

/** Clase de ancho del panel por variante. */
const ANCHO: Record<AnchoDrawer, string> = {
  lg: "md:max-w-(--ancho-cajon-lg)",
  md: "md:max-w-(--ancho-cajon-md)",
  sm: "md:max-w-(--ancho-cajon-sm)",
};

/** El primer campo que se puede escribir: ni botones, ni casillas, ni apagados, ni de solo lectura. */
const CAMPO_EDITABLE =
  'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([disabled]):not([readonly]), select:not([disabled]), textarea:not([disabled]):not([readonly])';

const Drawer: FC<DrawerProps> = ({
  abierto,
  kicker,
  titulo,
  subtitulo,
  ayuda,
  onCerrar,
  alEscape,
  ancho = "lg",
  modo = "form",
  sucio = false,
  guardando = false,
  onGuardar,
  formId,
  textoGuardar = "Guardar",
  estadoPie,
  motivoGuardar,
  guardarPendiente = false,
  extraPie,
  accionesPie,
  masAcciones = [],
  errorServidor,
  varianteErrorServidor = "error",
  mensajeDescarte = "Los cambios que no se guardaron se perderán.",
  textoAccionLectura = "Listo",
  onAccionLectura,
  textoSalirLectura = "Cancelar",
  claseCuerpo,
  sobreModal = false,
  children,
}) => {
  const tarjeta = useRef<HTMLDivElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const aspa = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();
  const [confirmando, setConfirmando] = useState(false);

  /*
   * `intentarCerrar` es ESTABLE (va a Escape por la pila de capas): lee el estado por referencia.
   * Sin cambios cierra; con cambios abre la confirmación; mientras se guarda o ya se confirma, nada.
   */
  const refSucio = useRef(sucio);
  const refGuardando = useRef(guardando);
  const refConfirmando = useRef(confirmando);
  const refOnCerrar = useRef(onCerrar);
  useEffect(() => {
    refSucio.current = sucio;
    refGuardando.current = guardando;
    refConfirmando.current = confirmando;
    refOnCerrar.current = onCerrar;
  }, [sucio, guardando, confirmando, onCerrar]);

  const intentarCerrar = useCallback(() => {
    if (refGuardando.current || refConfirmando.current) return;
    if (refSucio.current) setConfirmando(true);
    else refOnCerrar.current?.();
  }, []);

  const descartar = useCallback(() => {
    setConfirmando(false);
    refOnCerrar.current?.();
  }, []);

  const cerrar = onCerrar ? intentarCerrar : undefined;
  // Escape: lo que pida el llamador (`alEscape`) o, si no, lo mismo que el aspa. Mientras se guarda
  // o se confirma un descarte, Escape no hace nada, igual que al cerrar.
  const refAlEscape = useRef(alEscape);
  useEffect(() => {
    refAlEscape.current = alEscape;
  }, [alEscape]);
  const escapar = useCallback(() => {
    if (refGuardando.current || refConfirmando.current) return;
    if (refAlEscape.current) refAlEscape.current();
    else intentarCerrar();
  }, [intentarCerrar]);
  const { esCapaSuperior } = usePanelAccesible(
    abierto,
    onCerrar || alEscape ? escapar : undefined,
    tarjeta,
    { cajon: true },
  );

  // Al cerrarse, una confirmación pendiente no sobrevive a la siguiente apertura.
  const [abiertoAntes, setAbiertoAntes] = useState(abierto);
  if (abiertoAntes !== abierto) {
    setAbiertoAntes(abierto);
    if (!abierto) setConfirmando(false);
  }

  // Foco inicial: el primer campo editable; en lectura (o sin campos), el aspa. Se respeta lo que un
  // hijo ya enfocó por su cuenta (`autoFocus`).
  useEffect(() => {
    if (!abierto) return;
    const activo = document.activeElement;
    if (activo && activo !== tarjeta.current && tarjeta.current?.contains(activo)) return;
    const campo = modo === "form" ? cuerpo.current?.querySelector<HTMLElement>(CAMPO_EDITABLE) : null;
    (campo ?? aspa.current)?.focus();
  }, [abierto, modo]);

  if (!abierto) return null;

  /** Sin `formId`, tras «Guardar» la vista y el foco van al primer campo inválido del cuerpo. */
  const pulsarGuardar = () => {
    onGuardar?.();
    window.setTimeout(() => {
      if (cuerpo.current) enfocarPrimerError(cuerpo.current);
    }, 0);
  };

  /** El botón principal con `formId` envía ese formulario; apagado y pendiente, también valida. */
  const accionGuardar = () => {
    if (formId) {
      const formulario = document.getElementById(formId);
      if (formulario instanceof HTMLFormElement) formulario.requestSubmit();
    } else {
      pulsarGuardar();
    }
  };

  const motivo = motivoGuardar ?? (estadoPie?.tono === "sinCambios" ? "Sin cambios" : null);

  const conPie = modo === "lectura" || Boolean(onGuardar) || Boolean(formId);
  const antetitulo = kicker === undefined ? nombrePantallaActual() : kicker;

  const acciones = conPie && (
    <>
      {masAcciones.length > 0 && (
        <MenuFila
          nombre={titulo}
          etiqueta="Más acciones"
          texto="Más acciones"
          tamano="lg"
          opciones={masAcciones}
          procesando={guardando}
        />
      )}
      {accionesPie}
      {modo === "lectura" ? (
        <>
          {/* Con una acción principal, salir es «Cancelar» en rojo; sin ella, «Cerrar» neutro. */}
          <BotonCapa accion={onAccionLectura ? "cancelar" : "secundario"} onClick={intentarCerrar}>
            {onAccionLectura ? textoSalirLectura : "Cerrar"}
          </BotonCapa>
          {onAccionLectura && (
            <BotonCapa
              accion="guardar"
              cargando={guardando}
              motivoDeshabilitado={motivoGuardar}
              onClick={onAccionLectura}
            >
              {textoAccionLectura}
            </BotonCapa>
          )}
        </>
      ) : (
        <>
          <BotonCapa accion="cancelar" onClick={intentarCerrar} deshabilitado={guardando}>
            Cancelar
          </BotonCapa>
          <BotonCapa
            accion="guardar"
            type={formId ? "submit" : "button"}
            form={formId}
            cargando={guardando}
            deshabilitado={guardarPendiente}
            motivoDeshabilitado={motivo}
            onClick={formId ? undefined : pulsarGuardar}
            onClickApagado={guardarPendiente && !motivo ? accionGuardar : undefined}
          >
            {guardando ? "Guardando…" : textoGuardar}
          </BotonCapa>
        </>
      )}
    </>
  );

  return createPortal(
    <div className="ds-capa-raiz-cajon" data-sobre-modal={sobreModal || undefined}>
      {/* El velo es un `<button>` (operable y con nombre); cierra como Escape, solo en la capa de arriba. */}
      <button
        type="button"
        aria-label="Cerrar"
        onClick={() => {
          if (cerrar && esCapaSuperior()) cerrar();
        }}
        className="ds-capa-velo-cajon"
      />

      <div
        ref={tarjeta}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className={`ds-cajon ${ANCHO[ancho]}`}
      >
        <div className="ds-capa-cabecera">
          <div className="flex min-w-0 flex-1 flex-col">
            {antetitulo && <p className="ds-capa-kicker">{antetitulo}</p>}
            <h2 id={idTitulo} className={`ds-capa-titulo${antetitulo ? "" : " mt-0"}`}>
              {titulo}
            </h2>
            {subtitulo && <div className="ds-capa-subtitulo">{subtitulo}</div>}
          </div>
          {/* El aspa hace lo mismo que Escape y que «Cancelar»; solo si hay `onCerrar`. */}
          {onCerrar && <BotonCerrarCapa ref={aspa} onClick={intentarCerrar} deshabilitado={guardando} />}
        </div>

        {/* El cuerpo es lo único que se desplaza; columna flex para que un hijo ocupe todo el alto. */}
        <div
          ref={cuerpo}
          inert={guardando || undefined}
          className={`ds-capa-cuerpo flex-1${claseCuerpo ? ` ${claseCuerpo}` : ""}`}
        >
          {ayuda && <p className="text-xs text-ayuda">{ayuda}</p>}
          {children}
        </div>

        {/* El mensaje del servidor va sobre el pie, como aviso en línea. */}
        {errorServidor && (
          <div className="shrink-0 px-[1.4rem] pb-3">
            <Alert variante={varianteErrorServidor}>{errorServidor}</Alert>
          </div>
        )}

        {acciones && (
          <BarraPieCapa estadoPie={estadoPie} guardando={guardando} extraPie={extraPie}>
            {acciones}
          </BarraPieCapa>
        )}
      </div>

      <ConfirmDialog
        abierto={confirmando}
        variante="peligro"
        titulo="¿Descartar cambios?"
        mensaje={mensajeDescarte}
        textoSecundario="Seguir editando"
        textoPrincipal="Descartar"
        onPrincipal={descartar}
        onSecundario={() => setConfirmando(false)}
      />
    </div>,
    document.body,
  );
};

export default Drawer;
