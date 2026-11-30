/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: ConfirmDialog.tsx
 * Responsabilidad: El modal ÚNICO de mensajes —advertencia, peligro, error, éxito e información—
 *   con el aspecto del DS: cabecera blanca con el icono de la familia (o el kicker), texto, detalle
 *   técnico colapsable, el campo «escriba X para confirmar» opcional y los botones de capa a la
 *   derecha (o un `pie` propio). La acción asíncrona y su fallo se resuelven en el mismo modal. Es
 *   lo que pinta `mensaje.*` y lo que sigue llamándose `MensajeModal`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ANATOMÍA (sección 18 del DS, ancho de confirmación). Velo al 45 % sobre todo —también sobre un
 * cajón—; tarjeta de 30rem (36rem con `antetitulo`, que pasa a ser el kicker); cabecera blanca con el
 * círculo de la familia y el título (una pregunta, en una confirmación); cuerpo a la izquierda; pie a
 * la derecha con el botón seguro primero y la acción al final.
 *
 *   · peligro       icono de advertencia; la acción en rojo (`eliminar`) y el seguro neutro.
 *   · advertencia   consecuencias no destructivas: acción azul, «Cancelar» rojo.
 *   · error         [Entendido], o [Cerrar] + [Reintentar].
 *   · éxito         [Aceptar], o [Cerrar] + la acción siguiente.
 *   · info          [Entendido].
 *
 * COMPORTAMIENTO (el de siempre, plan «mensajes-estandar»).
 *   · Foco inicial en el botón SEGURO si es peligroso; en el principal en las demás; en el campo si
 *     hay que escribir para confirmar.
 *   · Escape y el velo = el botón secundario (o cerrar, si hay uno solo). Nunca ejecutan lo peligroso.
 *   · Enter sobre la acción peligrosa no la dispara (la barra espaciadora y el clic, sí).
 *   · Foco atrapado y devuelto, en la pila de capas de `usePanelAccesible`.
 *   · `onPrincipal` asíncrono: «Procesando…», los dos botones apagados y Escape y velo bloqueados.
 *     Bien → `onExito`. Mal → el MISMO modal pasa a error con `traductorErrores`; si reintentar tiene
 *     sentido, [Cerrar] + [Reintentar].
 *   · `confirmarEscribiendo`: la acción queda apagada hasta escribir ese texto (sin distinguir
 *     mayúsculas ni espacios de los extremos), como la eliminación del DS.
 *   · `role="alertdialog"`, `aria-modal`, nombre por el título y descripción por el texto.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useRef, useState, type FC, type KeyboardEvent, type ReactNode } from "react";

import { BotonCapa, CapaModal, type AccionBotonCapa } from "./Modal.tsx";
import Button from "./Button.tsx";
import type { VarianteBoton } from "./clasesBoton.ts";
import IconoMensaje, { type FamiliaMensaje } from "../common/IconoMensaje.tsx";
import { CLASES_FAMILIA } from "../common/familiasMensaje.ts";
import type { VarianteMensaje } from "../../utils/mensaje.ts";
import { traducirError, type ErrorTraducido } from "../../utils/traductorErrores.ts";

/** El icono y el círculo de cada variante: el peligro comparte los de la advertencia. */
const FAMILIA: Record<VarianteMensaje, FamiliaMensaje> = {
  advertencia: "advertencia",
  peligro: "advertencia",
  error: "error",
  exito: "exito",
  info: "info",
};

/** El rótulo de la acción si no se indica. */
const TEXTO_PRINCIPAL: Record<VarianteMensaje, string> = {
  advertencia: "Confirmar",
  peligro: "Confirmar",
  error: "Entendido",
  exito: "Aceptar",
  info: "Entendido",
};

/** El color de capa que corresponde a cada variante de `Boton` pedida para la acción. */
const ACCION_DE_VARIANTE: Partial<Record<VarianteBoton, AccionBotonCapa>> = {
  exito: "firmar",
  exitoRelleno: "firmar",
  advertencia: "advertencia",
  advertenciaRelleno: "advertencia",
  peligro: "eliminar",
  peligroRelleno: "eliminar",
  secundario: "secundario",
};

/** Lo que se compara al confirmar escribiendo: sin espacios de los extremos ni mayúsculas. */
const normalizar = (texto: string) => texto.trim().toLocaleUpperCase("es");

export type ConfirmDialogProps = {
  /** `true` por omisión: el host lo monta y desmonta. */
  abierto?: boolean;
  variante: VarianteMensaje;
  titulo: string;
  mensaje?: ReactNode;
  /** El texto técnico (código HTTP, de negocio, seguimiento). Nunca el mensaje principal. */
  detalle?: string | null;
  textoPrincipal?: string;
  /** `null` = un solo botón. Sin indicar: «Cancelar» en advertencia y peligro, nada en las demás. */
  textoSecundario?: string | null;
  /** La acción. Si devuelve una promesa, el modal espera y, si falla, pasa a error. */
  onPrincipal?: () => unknown;
  /** El botón seguro, Escape y el velo. */
  onSecundario?: () => void;
  /** `onPrincipal` terminó bien. */
  onExito?: () => void;
  /** Por omisión, la variante `peligro`. */
  peligroso?: boolean;
  /** Procesando por fuera (quien lo monta lleva su propio estado). */
  cargando?: boolean;
  /** Apaga la acción con su motivo («Elija el motivo»). */
  motivoPrincipal?: string | null;
  /** Antes de la acción: `false` la detiene sin cerrar ni pasar a error. */
  validar?: () => boolean;
  /** El título del error si `onPrincipal` falla. */
  tituloError?: string;
  /** Un contenido corto bajo el texto (el motivo de una baja). */
  children?: ReactNode;
  /** Un pie propio en lugar de la fila de botones. Sobre un error manda el error. */
  pie?: ReactNode;
  /** El kicker de la cabecera («ENVIAR A APROBACIÓN · 24/11/2026»): el modal pasa a 36rem. */
  antetitulo?: string;
  /** El color de la acción (Aprobar en verde, Devolver en naranja). Sin él, azul (o rojo si es peligroso). */
  variantePrincipal?: VarianteBoton;
  /**
   * El papel del botón principal en el pie, con los nombres de `BotonCapa` (firmar verde, advertencia
   * naranja…). Manda sobre `variantePrincipal`; un peligroso sigue en rojo y un fallo en azul.
   */
  accionPrincipal?: AccionBotonCapa;
  /** Una nota a la izquierda del pie («Mientras se revisa…»). */
  notaPie?: ReactNode;
  /** El clic sobre la acción apagada por `motivoPrincipal`. */
  onPrincipalApagado?: () => void;
  /** Hay que escribir este texto (el nombre, la placa) para habilitar la acción. */
  confirmarEscribiendo?: string;
};

const ConfirmDialog: FC<ConfirmDialogProps> = ({
  abierto = true,
  variante: varianteInicial,
  titulo,
  mensaje,
  detalle,
  textoPrincipal,
  textoSecundario,
  onPrincipal,
  onSecundario,
  onExito,
  peligroso,
  cargando = false,
  motivoPrincipal,
  validar,
  tituloError,
  children,
  pie,
  antetitulo,
  variantePrincipal,
  accionPrincipal: accionPedida,
  notaPie,
  onPrincipalApagado,
  confirmarEscribiendo,
}) => {
  const contenedorPie = useRef<HTMLDivElement>(null);
  const botonPrincipal = useRef<HTMLButtonElement>(null);
  const botonSecundario = useRef<HTMLButtonElement>(null);
  const campoConfirmar = useRef<HTMLInputElement>(null);
  const idMensaje = useId();
  const idDetalle = useId();
  const idCampo = useId();
  const [procesandoPropio, setProcesando] = useState(false);
  const [fallo, setFallo] = useState<ErrorTraducido | null>(null);
  const [verDetalle, setVerDetalle] = useState(false);
  const [escrito, setEscrito] = useState("");

  // Montado con `abierto`, al cerrarse el fallo, el detalle y lo escrito no sobreviven a la siguiente
  // apertura (se ajusta al pintar, como en el cajón).
  const [abiertoAntes, setAbiertoAntes] = useState(abierto);
  if (abiertoAntes !== abierto) {
    setAbiertoAntes(abierto);
    if (!abierto) {
      setFallo(null);
      setProcesando(false);
      setVerDetalle(false);
      setEscrito("");
    }
  }

  const procesando = cargando || procesandoPropio;

  // Tras un fallo, el modal ES un error: otra variante, otro texto y otros botones.
  const variante: VarianteMensaje = fallo ? "error" : varianteInicial;
  const esPeligroso = !fallo && (peligroso ?? varianteInicial === "peligro");
  const familia = FAMILIA[variante];
  const tituloVisible = fallo ? fallo.titulo : titulo;
  const mensajeVisible = fallo ? fallo.mensaje : mensaje;
  const detalleVisible = fallo ? fallo.detalle : detalle;
  const puedeReintentar = Boolean(fallo?.reintentable && onPrincipal);
  const pideEscribir = Boolean(confirmarEscribiendo) && !fallo;
  const faltaEscribir =
    pideEscribir && normalizar(escrito) !== normalizar(confirmarEscribiendo ?? "")
      ? `Escriba ${confirmarEscribiendo} para confirmar`
      : null;

  const rotuloPrincipal = fallo
    ? puedeReintentar
      ? "Reintentar"
      : "Entendido"
    : (textoPrincipal ?? TEXTO_PRINCIPAL[varianteInicial]);
  const rotuloSecundario = fallo
    ? puedeReintentar
      ? "Cerrar"
      : null
    : textoSecundario === undefined
      ? varianteInicial === "advertencia" || varianteInicial === "peligro"
        ? "Cancelar"
        : null
      : textoSecundario;

  /** Escape, el velo y el botón seguro. Con un solo botón, «cerrar» es ese botón (si no es peligroso). */
  const cerrar = () => {
    if (procesando) return;
    if (onSecundario) onSecundario();
    else if (!esPeligroso && !fallo) void ejecutar();
  };

  async function ejecutar() {
    if (procesando) return;
    // El error sin reintento se cierra con su único botón.
    if (fallo && !puedeReintentar) {
      onSecundario?.();
      return;
    }
    // Sin acción, el botón único cierra: «Entendido» de un error no hizo nada (`false`); «Aceptar» o
    // «Entendido» de un aviso, sí lo dio por leído (`true`).
    if (!onPrincipal) {
      if (varianteInicial === "error") onSecundario?.();
      else (onExito ?? onSecundario)?.();
      return;
    }
    if (!fallo && validar && !validar()) return;
    let resultado: unknown;
    try {
      resultado = onPrincipal();
    } catch (error) {
      setFallo(traducirError(error, { titulo: tituloError }));
      return;
    }
    if (!(resultado instanceof Promise)) {
      onExito?.();
      return;
    }
    setProcesando(true);
    try {
      await resultado;
      setProcesando(false);
      setFallo(null);
      onExito?.();
    } catch (error) {
      setProcesando(false);
      setVerDetalle(false);
      setFallo(traducirError(error, { titulo: tituloError }));
    }
  }

  // Foco inicial: el campo si hay que escribir; si no, el botón seguro si es peligroso y el principal
  // en lo demás. El hook de capas del marco (un hijo) ya enfocó la tarjeta: este efecto le gana.
  useEffect(() => {
    if (!abierto) return;
    const primeroDelPie = contenedorPie.current?.querySelector<HTMLElement>("button");
    const destino = pideEscribir
      ? campoConfirmar.current
      : (primeroDelPie ??
        (esPeligroso && botonSecundario.current ? botonSecundario.current : botonPrincipal.current));
    destino?.focus();
  }, [abierto, esPeligroso, fallo, pideEscribir]);

  if (!abierto) return null;

  /** Enter sobre la acción peligrosa no la dispara (la barra espaciadora y el clic, sí). */
  const alPulsar = (evento: KeyboardEvent<HTMLDivElement>) => {
    if (esPeligroso && evento.key === "Enter" && evento.target === botonPrincipal.current) {
      evento.preventDefault();
    }
  };

  const clases = CLASES_FAMILIA[familia];
  /** El pie propio no tiene sentido sobre un error: ahí manda el error. */
  const conPiePropio = pie !== undefined && !fallo;
  const accionPrincipal: AccionBotonCapa = esPeligroso
    ? "eliminar"
    : fallo
      ? "guardar"
      : (accionPedida ?? (variantePrincipal && ACCION_DE_VARIANTE[variantePrincipal]) ?? "guardar");
  // Dos rojos juntos confunden: junto a una acción roja, el seguro va neutro.
  const accionSecundaria: AccionBotonCapa = accionPrincipal === "eliminar" ? "secundario" : "cancelar";

  const botones = (
    <>
      {rotuloSecundario && (
        <BotonCapa
          ref={botonSecundario}
          accion={accionSecundaria}
          deshabilitado={procesando}
          onClick={() => onSecundario?.()}
        >
          {rotuloSecundario}
        </BotonCapa>
      )}
      <BotonCapa
        ref={botonPrincipal}
        accion={accionPrincipal}
        cargando={procesando}
        motivoDeshabilitado={fallo ? null : (motivoPrincipal ?? faltaEscribir)}
        onClickApagado={fallo ? undefined : onPrincipalApagado}
        onClick={() => void ejecutar()}
      >
        {procesando ? "Procesando…" : rotuloPrincipal}
      </BotonCapa>
    </>
  );

  return (
    <CapaModal
      abierto
      onCerrar={cerrar}
      bloqueado={procesando}
      kicker={antetitulo}
      titulo={tituloVisible}
      icono={antetitulo ? undefined : <IconoMensaje familia={familia} tamano={22} />}
      claseIcono={`rounded-badge ${clases.fondo} ${clases.color}`}
      ancho={antetitulo ? "estandar" : "confirmacion"}
      conAspa={false}
      rol="alertdialog"
      idDescripcion={mensajeVisible ? idMensaje : undefined}
      marcaVelo="mensaje"
      atributos={{
        "data-variante": variante,
        "data-con-encabezado": antetitulo ? "" : undefined,
      }}
      onKeyDown={alPulsar}
      notaPie={fallo ? undefined : notaPie}
      refPie={conPiePropio ? contenedorPie : undefined}
      pie={conPiePropio ? pie : botones}
    >
      {mensajeVisible && (
        <div
          id={idMensaje}
          className={`text-sm leading-normal ${fallo && antetitulo ? clases.color : "text-app-muted"}`}
        >
          {mensajeVisible}
        </div>
      )}
      {!fallo && children}
      {pideEscribir && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idCampo} className="text-xs font-bold text-app-label">
            Escriba <span className="app-id">{confirmarEscribiendo}</span> para confirmar
          </label>
          <input
            ref={campoConfirmar}
            id={idCampo}
            className="input input-bordered w-full"
            autoComplete="off"
            value={escrito}
            disabled={procesando}
            onChange={(evento) => setEscrito(evento.target.value)}
          />
        </div>
      )}
      {detalleVisible && (
        <div className="flex w-full flex-col items-start gap-2">
          <Button
            variante="enlace"
            tamano="sm"
            aria-expanded={verDetalle}
            aria-controls={idDetalle}
            onClick={() => setVerDetalle((previo) => !previo)}
          >
            {verDetalle ? "Ocultar detalle" : "Ver detalle"}
          </Button>
          {verDetalle && (
            <pre
              id={idDetalle}
              className="w-full whitespace-pre-wrap break-words rounded-field bg-base-200 p-3 text-left font-mono text-xs text-app-label"
            >
              {detalleVisible}
            </pre>
          )}
        </div>
      )}
    </CapaModal>
  );
};

export default ConfirmDialog;
