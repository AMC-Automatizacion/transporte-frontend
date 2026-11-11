/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: useDocumentoOrden.tsx
 * Responsabilidad: Traer el PDF del memorando de UNA orden e imprimirlo o descargarlo, con la
 *                  confirmación del borrador. Lo usa la vista «documento» del cajón de órdenes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SALE DE `VisorPdfMemorando` (2026-11-09), que era un cajón propio. Ahora el documento es una VISTA
 * dentro del cajón de las órdenes del operativo, y el pie (Imprimir · Descargar PDF) lo arma ese
 * cajón: por eso el estado del PDF vive en un hook que el cajón llama siempre, con la orden que se
 * está viendo o `null` en la lista (entonces no pide nada).
 *
 * SE PIDE POR `httpClient` COMO BLOB, NO POR URL. La orden va detrás de sesión (cookie, solo
 * DIRECTOR): pasarle a react-pdf una URL haría que pdf.js la pidiera SIN la cookie y el servidor
 * respondería 401.
 *
 * IMPRIMIR usa un `iframe` oculto con una URL `blob:` del propio origen (sin recursos externos, por
 * la CSP estricta del nginx). Si la CSP bloqueara el `blob:` en un marco, «Descargar PDF» queda como
 * la acción fiable —y por eso es la primaria—. Un BORRADOR no es un documento válido (E22): antes de
 * imprimirlo o descargarlo se pide confirmación, y el archivo lleva el sufijo «-BORRADOR».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

import MensajeModal from "../components/common/MensajeModal.tsx";
import type { OrdenServicio } from "../interfaces/Documento.ts";
import { DocumentoService } from "../services/documento.service.ts";
import { descargarArchivo } from "../utils/banner.util.ts";
import { presentarError } from "../utils/errorApi.util.ts";

type ResultadoPedido =
  | { codigo: string; pdf: Blob; error: null }
  | { codigo: string; pdf: null; error: string };

export type DocumentoOrden = {
  /** El PDF de la orden que se ve, o `null` mientras carga (o en la lista). */
  pdf: Blob | null;
  /** El mensaje del servidor si no se pudo traer (regla 7). */
  error: string | null;
  pedirImprimir: () => void;
  pedirDescargar: () => void;
  /** La confirmación del borrador (E22): el llamador la pinta dentro de su cajón. */
  confirmacion: ReactNode;
};

/** Quita el marco de impresión anterior y libera su URL `blob:`. */
const retirarMarco = (marco: HTMLIFrameElement | null) => {
  if (!marco) return;
  if (marco.src) URL.revokeObjectURL(marco.src);
  marco.remove();
};

export function useDocumentoOrden(orden: OrdenServicio | null): DocumentoOrden {
  const codigoOrden = orden?.codigo ?? null;
  // La CLAVE del documento lleva la firma (2026-11-10): al firmarse, el mismo código trae otro PDF.
  const codigo = codigoOrden ? `${codigoOrden}|${orden?.firma?.firmadaEn ?? ""}` : null;
  const esBorrador = orden?.estado === "BORRADOR";

  // El resultado se guarda con el código que lo pidió: al pasar a otra orden, el PDF anterior deja de
  // contar sin tener que limpiarlo en un efecto.
  const [resultado, setResultado] = useState<ResultadoPedido | null>(null);
  const vigente = resultado !== null && resultado.codigo === codigo;
  const pdf = vigente ? resultado.pdf : null;
  const error = vigente ? resultado.error : null;

  const [confirmando, setConfirmando] = useState<"imprimir" | "descargar" | null>(
    null,
  );
  const iframeImpresion = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!codigo) return undefined;
    let vigenteEfecto = true;

    DocumentoService.verOrdenMemorando(codigo.split("|")[0])
      .then((blob) => {
        if (vigenteEfecto) setResultado({ codigo, pdf: blob, error: null });
      })
      .catch((fallo: unknown) => {
        if (vigenteEfecto) {
          setResultado({ codigo, pdf: null, error: presentarError(fallo).mensaje });
        }
      });

    return () => {
      vigenteEfecto = false;
    };
  }, [codigo]);

  // Al desmontar, no deja URLs `blob:` ni nodos sueltos.
  useEffect(
    () => () => {
      retirarMarco(iframeImpresion.current);
      iframeImpresion.current = null;
    },
    [],
  );

  // El archivo lleva el número oficial si ya lo tiene; si no, el código interno. Un borrador avisa
  // en el propio nombre que NO es un documento válido (E22).
  const nombreArchivo = orden
    ? `orden-${orden.numeroOrden ?? orden.codigo}${esBorrador ? "-BORRADOR" : ""}.pdf`
    : "";

  const imprimir = () => {
    if (!pdf) return;
    retirarMarco(iframeImpresion.current);
    const marco = document.createElement("iframe");
    marco.style.position = "fixed";
    marco.style.right = "0";
    marco.style.bottom = "0";
    marco.style.width = "0";
    marco.style.height = "0";
    marco.style.border = "0";
    marco.src = URL.createObjectURL(pdf);
    marco.onload = () => {
      marco.contentWindow?.focus();
      marco.contentWindow?.print();
    };
    document.body.appendChild(marco);
    iframeImpresion.current = marco;
  };

  const descargar = () => {
    if (pdf) descargarArchivo(pdf, nombreArchivo);
  };

  const pedirImprimir = () => {
    if (!pdf) return;
    if (esBorrador) setConfirmando("imprimir");
    else imprimir();
  };

  const pedirDescargar = () => {
    if (!pdf) return;
    if (esBorrador) setConfirmando("descargar");
    else descargar();
  };

  const confirmarAccion = () => {
    const accion = confirmando;
    setConfirmando(null);
    if (accion === "imprimir") imprimir();
    else if (accion === "descargar") descargar();
  };

  const confirmacion = (
    <MensajeModal
      abierto={confirmando !== null}
      variante="advertencia"
      titulo={
        confirmando === "imprimir" ? "¿Imprimir el borrador?" : "¿Descargar el borrador?"
      }
      mensaje="La orden aún tiene datos sin completar y el documento sale con la marca «BORRADOR · NO VÁLIDO»."
      textoPrincipal={confirmando === "imprimir" ? "Sí, imprimir" : "Sí, descargar"}
      onPrincipal={confirmarAccion}
      onSecundario={() => setConfirmando(null)}
    />
  );

  return { pdf, error, pedirImprimir, pedirDescargar, confirmacion };
}
