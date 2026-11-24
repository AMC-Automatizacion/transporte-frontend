/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: CajonOrdenesOperativo.tsx
 * Responsabilidad: El cajón lateral con las órdenes de UN operativo: la lista de sus hojas y, en el
 *                  mismo cajón, el documento de cada una.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL DETALLE YA NO VA DEBAJO DE LA TABLA (2026-11-09). «Ver» en una fila pintaba el panel «Órdenes de
 * X» al pie de la página: había que bajar con el scroll y la tabla se perdía de vista, y desde ahí
 * «Ver documento» abría un SEGUNDO cajón. Ahora todo vive en UN `DrawerLateral` con dos vistas:
 *
 *   · LISTA: «Órdenes de <identificador corto>», «<formulario> · N órdenes vigentes», la nota «Una
 *     hoja por funcionario…» y una tarjeta por orden (`VistaPreviaOrden`, mismo contenido de antes).
 *     Pie: [Cerrar] + [Emitir órdenes (N) | Reemitir órdenes], con las mismas reglas de apagado.
 *   · DOCUMENTO: «Orden de servicio · <funcionario>» con número, estado y formato; «← Órdenes» para
 *     volver y, con varias hojas, «‹ Orden i de N ›»; el mismo visor (`DocumentoOrden`) y el pie
 *     [Imprimir] [Cerrar] [Descargar PDF].
 *
 * Con una sola orden el cajón también abre en la lista: el camino es siempre el mismo.
 *
 * TECLADO Y FOCO. La X y el velo cierran el cajón en las dos vistas; Escape cierra desde la lista y,
 * desde el documento, vuelve primero a la lista (`alEscape`). Al entrar al documento el foco va a
 * «← Órdenes»; al volver, al «Ver documento» de esa orden; al cerrar, `usePanelAccesible` lo devuelve
 * al botón de la fila. Si una reemisión cambia los códigos mientras se ve un documento, la orden ya
 * no está en la lista y el cajón vuelve solo a la lista.
 *
 * FIRMA ELECTRÓNICA (2026-11-10): el pie de la lista suma [Firmar órdenes (N)] con las vigentes,
 * propias y sin firmar. Apagado con su motivo si el Director no tiene firma activa en Auth
 * (`GET /ordenes-servicio/firma/estado`) o si no hay ninguna por firmar. La clave se pide una vez
 * (`ModalFirmarOrdenes`); al terminar, la página vuelve a leer las órdenes (`onFirmadas`).
 *
 * MODAL ÚNICO (2026-11-23, plan `transporte-backend/docs/PLAN-firmar-ordenes-modal.md`): «Firmar
 * órdenes» abre `FirmarOrdenesModal` (el mismo de «Firmar pendientes»): con una orden, «Firmar la
 * orden de …» y «Ver documento» en el pie, que vuelve a este cajón en el documento; con varias, el lote.
 * Las órdenes llegan de `GET …/firma/pendientes` (`pendientesFirma`), con horario, conductor y placa.
 *
 * Los datos, los endpoints de lectura y la emisión siguen en la página.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useRef, useState, type FC } from "react";

import FirmarOrdenesModal from "./FirmarOrdenesModal.tsx";

import Boton from "../common/Boton.tsx";
import type { OpcionMenu } from "../common/AccionesFila.tsx";
import DrawerLateral from "../common/DrawerLateral.tsx";
import Insignia from "../common/Insignia.tsx";
import DocumentoOrden from "./DocumentoOrden.tsx";
import VistaPreviaOrden from "./VistaPreviaOrden.tsx";
import { useDocumentoOrden } from "../../hooks/useDocumentoOrden.tsx";
import type {
  EstadoOrden,
  OrdenPendienteDeFirma,
  OrdenServicio,
} from "../../interfaces/Documento.ts";
import { motivoParaNoFirmar, ordenesPorFirmar } from "../../utils/ordenes.util.ts";
import { useFirmaOrdenes } from "../../hooks/useFirmaOrdenes.ts";
import type { OperativoEmisible } from "../../utils/ordenes.util.ts";
import { textoFormato } from "../../utils/ordenes.util.ts";
import { identificadorCorto } from "../../utils/rangoIdentificadores.util.ts";

type CajonOrdenesOperativoProps = {
  operativo: OperativoEmisible;
  /** Las hojas emitidas del operativo (con las reemplazadas), como las devuelve el servidor. */
  ordenes: OrdenServicio[];
  /** Primera consulta de lo emitido, aún sin nada que mostrar. */
  cargando: boolean;
  /** Rótulo de la acción principal de la lista: «Emitir órdenes (N)» o «Reemitir órdenes». */
  textoAccion: string;
  /** Por qué la acción principal está apagada, o `null` si se puede (regla 6). */
  motivoAccion: string | null;
  /** Se está emitiendo: la acción muestra su carga y el cuerpo no se toca. */
  emitiendo: boolean;
  onAccion: () => void;
  onEditarPlantilla?: () => void;
  /** Se firmaron órdenes: la página vuelve a leerlas. */
  onFirmadas?: () => Promise<void> | void;
  /** Abre el envío por correo de las firmadas de este operativo (2026-11-12). */
  onEnviarCorreo?: () => void;
  /** Por qué no se puede enviar por correo, o `null`. */
  motivoEnviarCorreo?: string | null;
  /** Abre directo en el documento de esa orden («Ver documento» del avance de la firma en lote). */
  codigoInicial?: string | null;
  /** La jornada y las pendientes de firma del servidor: alimentan el modal (2026-11-23). */
  fecha?: string;
  pendientesFirma?: OrdenPendienteDeFirma[];
  /** El nombre de la sesión: la tarjeta del firmante. */
  firmante?: string;
  /** «Asignar transporte primero», solo con el permiso de asignar. */
  onAsignarTransporte?: () => void;
  /** Todo firmado: «✉ Enviar por correo (N)» con esas órdenes. */
  onEnviarCorreoOrdenes?: (ordenIds: number[]) => void;
  onCerrar: () => void;
};

const NOMBRE_ESTADO: Record<EstadoOrden, string> = {
  VIGENTE: "Vigente",
  BORRADOR: "Borrador",
  REEMPLAZADA: "Reemplazada",
};

const VARIANTE_ESTADO = {
  VIGENTE: "exito",
  BORRADOR: "aviso",
  REEMPLAZADA: "neutro",
} as const;

/** «<formulario> · N órdenes vigentes», o «Sin órdenes emitidas» antes de emitir. */
const subtituloLista = (formulario: string, ordenes: OrdenServicio[]): string => {
  const vigentes = ordenes.filter((orden) => orden.vigente).length;
  if (ordenes.length === 0) return `${formulario} · Sin órdenes emitidas`;
  return `${formulario} · ${vigentes} ${vigentes === 1 ? "orden vigente" : "órdenes vigentes"}`;
};

const CajonOrdenesOperativo: FC<CajonOrdenesOperativoProps> = ({
  operativo,
  ordenes,
  cargando,
  textoAccion,
  motivoAccion,
  emitiendo,
  onAccion,
  onEditarPlantilla,
  onFirmadas,
  onEnviarCorreo,
  motivoEnviarCorreo = null,
  codigoInicial = null,
  fecha = "",
  pendientesFirma = [],
  firmante = "",
  onAsignarTransporte,
  onEnviarCorreoOrdenes,
  onCerrar,
}) => {
  /** ¿El Director puede firmar? Se pregunta una vez al abrir el cajón (`useFirmaOrdenes`). */
  const { estado: estadoFirma } = useFirmaOrdenes();
  const [firmando, setFirmando] = useState(false);
  // Las de este operativo que el servidor deja firmar, con sus datos para el modal.
  const codigosPorFirmar = new Set(ordenesPorFirmar(ordenes).map((orden) => orden.codigo));
  const porFirmar = pendientesFirma.filter((orden) => codigosPorFirmar.has(orden.codigo));
  /** El código de la orden cuyo documento se ve; `null` en la lista. */
  const [viendo, setViendo] = useState<string | null>(codigoInicial);
  // Si la orden ya no está (una reemisión cambió los códigos), se vuelve a la lista.
  const indice = viendo ? ordenes.findIndex((orden) => orden.codigo === viendo) : -1;
  const orden = indice >= 0 ? ordenes[indice] : null;
  const documento = useDocumentoOrden(orden);

  /*
   * FOCO entre vistas. Al entrar al documento desde la lista, a «← Órdenes» (no al pasar con ‹ ›:
   * quien navega conserva su botón). Al volver, al «Ver documento» de la orden que se veía.
   */
  const volverRef = useRef<HTMLButtonElement>(null);
  const codigoAnterior = useRef<string | null>(null);
  const codigoVisto = orden?.codigo ?? null;
  useEffect(() => {
    const anterior = codigoAnterior.current;
    codigoAnterior.current = codigoVisto;
    if (codigoVisto && !anterior) {
      volverRef.current?.focus();
    } else if (!codigoVisto && anterior) {
      Array.from(document.querySelectorAll<HTMLElement>("[data-ver-documento]"))
        .find((boton) => boton.dataset.verDocumento === anterior)
        ?.focus();
    }
  }, [codigoVisto]);

  const volver = () => setViendo(null);

  if (orden) {
    const total = ordenes.length;
    const motivoCargando = documento.pdf ? null : "El documento todavía se está cargando.";

    return (
      <DrawerLateral
        abierto
        ancho="lg"
        modo="lectura"
        titulo={`Orden de servicio · ${orden.datoAislado.funcionario}`}
        subtitulo={
          // Sin punto suelto delante de nada (sistema de diseño, 2026-11-14): el estado primero y
          // el resto unido por « · ».
          <span className="inline-flex flex-wrap items-center gap-2">
            <Insignia className="whitespace-nowrap" variante={VARIANTE_ESTADO[orden.estado]}>
              {NOMBRE_ESTADO[orden.estado]}
            </Insignia>
            <span>
              <span className="font-mono">{orden.numeroOrden ?? "Borrador · sin número"}</span>
              {" · "}
              {textoFormato(orden.formato)}
              {orden.firma && (
                <span data-firma-documento>
                  {" · "}Firmado electrónicamente por {orden.firma.certificado}
                </span>
              )}
            </span>
          </span>
        }
        onCerrar={onCerrar}
        alEscape={volver}
        textoAccionLectura="Descargar PDF"
        onAccionLectura={documento.pedirDescargar}
        motivoGuardar={motivoCargando}
        accionesPie={
          <Boton
            tamano="lg"
            motivoDeshabilitado={motivoCargando}
            onClick={documento.pedirImprimir}
          >
            Imprimir
          </Boton>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Boton ref={volverRef} variante="enlace" tamano="sm" icono="atras" onClick={volver}>
            Órdenes
          </Boton>
          {total > 1 && (
            <div
              className="flex items-center gap-2"
              role="group"
              aria-label="Pasar de una orden a otra"
            >
              <Boton
                tamano="sm"
                aria-label="Orden anterior"
                motivoDeshabilitado={indice === 0 ? "Es la primera orden." : null}
                onClick={() => setViendo(ordenes[indice - 1].codigo)}
              >
                ‹
              </Boton>
              <span className="text-sm text-app-label" aria-live="polite">
                Orden {indice + 1} de {total}
              </span>
              <Boton
                tamano="sm"
                aria-label="Orden siguiente"
                motivoDeshabilitado={indice === total - 1 ? "Es la última orden." : null}
                onClick={() => setViendo(ordenes[indice + 1].codigo)}
              >
                ›
              </Boton>
            </div>
          )}
        </div>

        {/* Remontado por orden: el visor arranca en la página 1 y con su zoom al pasar con ‹ ›. */}
        <DocumentoOrden
          key={orden.codigo}
          orden={orden}
          pdf={documento.pdf}
          error={documento.error}
          onEditarPlantilla={onEditarPlantilla}
        />

        {documento.confirmacion}
      </DrawerLateral>
    );
  }

  /*
    UN SOLO PRIMARIO (sistema de diseño, 2026-11-14). Sin órdenes, el primario es «Emitir órdenes».
    Con órdenes, es «Firmar órdenes (N)» y lo demás —Reemitir, Enviar por correo— va en «Más
    acciones», cada uno con su motivo si no aplica.
  */
  const hayOrdenes = ordenes.length > 0;
  const masAcciones: OpcionMenu[] = hayOrdenes
    ? [
        { texto: textoAccion, icono: "actualizar", onClick: onAccion, motivo: motivoAccion },
        // ENVIAR POR CORREO (2026-11-12): las firmadas de este operativo, a sus funcionarios.
        ...(onEnviarCorreo
          ? [
              {
                texto: "Enviar por correo",
                icono: "correo" as const,
                onClick: onEnviarCorreo,
                motivo: motivoEnviarCorreo,
              },
            ]
          : []),
      ]
    : [];

  return (
    <DrawerLateral
      abierto
      ancho="lg"
      modo="lectura"
      titulo={`Órdenes de ${identificadorCorto(operativo.identificador)}`}
      subtitulo={subtituloLista(operativo.formulario, ordenes)}
      onCerrar={onCerrar}
      textoAccionLectura={
        hayOrdenes
          ? porFirmar.length > 0
            ? `Firmar órdenes (${porFirmar.length})`
            : "Firmar órdenes"
          : textoAccion
      }
      onAccionLectura={hayOrdenes ? () => setFirmando(true) : onAccion}
      motivoGuardar={
        hayOrdenes ? motivoParaNoFirmar(estadoFirma, porFirmar.length) : motivoAccion
      }
      guardando={emitiendo}
      masAcciones={masAcciones}
    >
      {firmando && (
        <FirmarOrdenesModal
          fecha={fecha}
          ordenes={porFirmar}
          firmante={firmante}
          onCerrar={(huboFirmas) => {
            setFirmando(false);
            if (huboFirmas) void onFirmadas?.();
          }}
          onVerDocumento={(orden) => {
            setFirmando(false);
            setViendo(orden.codigo);
          }}
          onAsignarTransporte={onAsignarTransporte}
          onEnviarCorreo={onEnviarCorreoOrdenes}
        />
      )}
      {/*
        «Consultando…» SOLO en la primera carga (aún sin emitidas). En un REFRESCO —al volver del
        editor de plantilla— se mantienen las tarjetas con los datos actuales y el cajón no se cierra.
      */}
      {cargando ? (
        <span className="badge badge-ghost badge-sm">Consultando lo emitido…</span>
      ) : ordenes.length > 0 ? (
        <VistaPreviaOrden ordenes={ordenes} onVerDocumento={setViendo} />
      ) : (
        <p className="text-sm text-app-muted">
          Aún no se emiten las órdenes de este operativo. Se emitirá una por cada una de las{" "}
          {operativo.personal.length} personas asignadas, y cada hoja contendrá únicamente
          horario, funcionario, conductor y placa.
        </p>
      )}
    </DrawerLateral>
  );
};

export default CajonOrdenesOperativo;
