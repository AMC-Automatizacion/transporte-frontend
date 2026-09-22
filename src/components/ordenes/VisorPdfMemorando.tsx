/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: VisorPdfMemorando.tsx
 * Responsabilidad: Ver el PDF del memorando DENTRO de la app, tal cual, antes de descargarlo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-22
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL VISOR RENDERIZA EL PDF REAL, NO UN MOCKUP. 2026-09-22.
 *
 * Hasta hoy «Ver PDF» descargaba el archivo y la única vista previa era el mockup HTML de
 * tarjetas (`VistaPreviaOrden`). Ahora la Dirección ve el memorando EXACTO —lo que va a
 * entregar— sin salir de la pantalla, con paginación y un botón para descargarlo.
 *
 * SE PIDE POR `httpClient` COMO BLOB, NO POR URL. La orden va detrás de sesión (cookie,
 * solo DIRECTOR): pasarle a react-pdf una URL haría que pdf.js la pidiera SIN la cookie y
 * el servidor respondería 401. Por eso se trae el Blob con `verOrdenMemorando` (que ya
 * viaja con credenciales) y se le entrega a `<Document file={blob}>`.
 *
 * EL WORKER DE pdf.js SE SIRVE DESDE EL PROPIO ORIGEN. Vite lo emite como asset con `?url`
 * (mismo `pdfjs-dist` que instala react-pdf, sin desajuste de versión) y sin CDN, de modo
 * que la CSP estricta lo admite. La única holgura que hace falta es `worker-src 'self'
 * blob:` (pdf.js puede caer a un worker `blob:`), ya añadida en `nginx.conf`.
 *
 * SIN CAPA DE TEXTO NI DE ANOTACIONES (`renderTextLayer`/`renderAnnotationLayer` en false):
 * es una vista para revisar y descargar, no para seleccionar texto. Así no hacen falta las
 * hojas de esas capas ni sus estilos en línea, y el visor queda a un solo lienzo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useMemo, useState, type FC } from "react";
import { Document as DocumentoPdf, Page as PaginaPdf, pdfjs } from "react-pdf";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import MarcoModal from "../common/MarcoModal.tsx";
import { DocumentoService } from "../../services/documento.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";
import { presentarError } from "../../utils/errorApi.util.ts";

// El worker vive en el propio origen (Vite lo emite como asset); sin CDN, la CSP lo admite.
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type VisorPdfMemorandoProps = {
  codigo: string;
  onCerrar: () => void;
};

const VisorPdfMemorando: FC<VisorPdfMemorandoProps> = ({ codigo, onCerrar }) => {
  const [pdf, setPdf] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paginas, setPaginas] = useState(0);
  const [pagina, setPagina] = useState(1);

  // Ancho de página acotado a la pantalla: en móvil no desborda; en escritorio, cómodo.
  const ancho = useMemo(
    () =>
      Math.min(
        620,
        (typeof window !== "undefined" ? window.innerWidth : 800) - 96,
      ),
    [],
  );

  // El padre remonta el visor por `key={codigo}`, así que el estado nace limpio en cada apertura
  // y el efecto solo trae el PDF (sin resetear estado de forma síncrona dentro del efecto).
  useEffect(() => {
    let vigente = true;

    DocumentoService.verOrdenMemorando(codigo)
      .then((blob) => {
        if (vigente) setPdf(blob);
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      });

    return () => {
      vigente = false;
    };
  }, [codigo]);

  const pie = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={pagina <= 1}
          onClick={() => setPagina((numero) => Math.max(1, numero - 1))}
        >
          Anterior
        </button>
        <span className="text-xs text-base-content/70">
          {paginas > 0 ? `Página ${pagina} de ${paginas}` : "—"}
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={paginas === 0 || pagina >= paginas}
          onClick={() =>
            setPagina((numero) => Math.min(paginas, numero + 1))
          }
        >
          Siguiente
        </button>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={!pdf}
        onClick={() => pdf && descargarArchivo(pdf, `orden-${codigo}.pdf`)}
      >
        Descargar
      </button>
    </div>
  );

  return (
    <MarcoModal
      abierto
      etiqueta={`Orden de servicio ${codigo}`}
      titulo="Orden de servicio"
      antetitulo={codigo}
      ancho="4xl"
      onCerrar={onCerrar}
      pie={pie}
    >
      {error ? (
        // El mensaje del servidor se muestra tal cual (regla 7).
        <div className="alert alert-error" role="alert">
          <span className="text-xs">{error}</span>
        </div>
      ) : !pdf ? (
        <p className="py-8 text-center text-sm text-base-content/70">
          Cargando el documento…
        </p>
      ) : (
        <div className="overflow-x-auto">
          <DocumentoPdf
            file={pdf}
            onLoadSuccess={({ numPages }) => setPaginas(numPages)}
            onLoadError={(fallo) => setError(fallo.message)}
            loading={
              <p className="py-8 text-center text-sm text-base-content/70">
                Cargando el documento…
              </p>
            }
            error={
              <div className="alert alert-error" role="alert">
                <span className="text-xs">No se pudo mostrar el PDF.</span>
              </div>
            }
          >
            <PaginaPdf
              pageNumber={pagina}
              width={ancho}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
          </DocumentoPdf>
        </div>
      )}
    </MarcoModal>
  );
};

export default VisorPdfMemorando;
