/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: VisorPdf.tsx
 * Responsabilidad: Renderizar un PDF (ya en memoria) DENTRO de la app, con paginación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-22
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * VISOR REUTILIZABLE, SOBRE UN BLOB QUE YA SE TIENE.
 *
 * No pide nada al servidor: recibe el PDF como Blob y lo pinta con react-pdf. Así sirve a
 * dos casos: el modal «Ver PDF» del memorando emitido, y la VISTA PREVIA EN VIVO del editor
 * (editar → previsualizar → generar), que ya tiene el Blob de `generarMemorandoEditado`.
 *
 * EL WORKER DE pdf.js SE SIRVE DESDE EL PROPIO ORIGEN. Vite lo emite como asset con `?url`
 * (misma versión que instala react-pdf, sin CDN); la CSP lo admite con `worker-src 'self'
 * blob:`, y nginx sirve el `.mjs` como `text/javascript` (sin eso el worker no ejecuta).
 *
 * SIN CAPA DE TEXTO NI DE ANOTACIONES: es una vista para revisar, a un solo lienzo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, useState, type FC } from "react";
import { Document as DocumentoPdf, Page as PaginaPdf, pdfjs } from "react-pdf";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
// La capa de texto hace el PDF SELECCIONABLE, como el visor de resolución. Su hoja usa estilos
// en línea, que la CSP admite (`style-src 'unsafe-inline'`).
import "react-pdf/dist/Page/TextLayer.css";

// El worker vive en el propio origen (Vite lo emite como asset); sin CDN, la CSP lo admite.
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type VisorPdfProps = {
  /** El PDF a mostrar. `null` mientras se genera o carga. */
  pdf: Blob | null;
  /** Aún no hay PDF porque se está generando/pidiendo. */
  cargando?: boolean;
  /** Mensaje de error del servidor, si lo hubo. Se muestra tal cual (regla 7). */
  error?: string | null;
  /** Texto mientras no hay nada que mostrar (ni cargando ni error). */
  vacio?: string;
  /** Ancho de la página, en px. Por omisión se acota a la pantalla. */
  ancho?: number;
  /**
   * Alto máximo del área del PDF, en px. Dentro de esa caja el documento HACE SCROLL (como el
   * visor de resolución), en vez de estirar el modal. Por omisión se acota a la ventana.
   * Se ignora con `llenarAlto`.
   */
  maxAlto?: number;
  /**
   * El visor LLENA EL ALTO de su contenedor (2026-09-23), en lugar de acotarse con `maxAlto`.
   * Así hay UN SOLO scroll: la caja del PDF ocupa exactamente el cuerpo del modal (que ya no
   * necesita su propia barra) y desplaza el documento a lo largo y ancho. Requiere que el
   * contenedor tenga alto definido (el modal a pantalla completa lo da con `altoCompleto`).
   */
  llenarAlto?: boolean;
  /**
   * Estado del botón maximizar/minimizar. Solo pinta el botón si además llega `onAlternarMaximizar`;
   * el tamaño real (ancho del modal y de la página) lo decide quien lo usa.
   */
  maximizado?: boolean;
  /** Si llega, se pinta el botón de maximizar/minimizar y se llama al pulsarlo. */
  onAlternarMaximizar?: () => void;
};

const VisorPdf: FC<VisorPdfProps> = ({
  pdf,
  cargando,
  error,
  vacio,
  ancho,
  maxAlto,
  llenarAlto = false,
  maximizado = false,
  onAlternarMaximizar,
}) => {
  const [paginas, setPaginas] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [errorRender, setErrorRender] = useState<string | null>(null);

  // Al cambiar el PDF (nueva vista previa) se reinicia el estado. Es el patrón de React de
  // «ajustar estado durante el render» comparando con el valor anterior, no un efecto: así no
  // se pinta un instante la paginación del documento viejo sobre el nuevo.
  const [pdfPrevio, setPdfPrevio] = useState(pdf);
  if (pdf !== pdfPrevio) {
    setPdfPrevio(pdf);
    setPagina(1);
    setPaginas(0);
    setErrorRender(null);
  }

  // El ancho pedido, pero nunca más que la pantalla disponible (en móvil no desborda).
  const anchoPagina = useMemo(() => {
    const disponible =
      (typeof window !== "undefined" ? window.innerWidth : 800) - 96;
    return Math.min(ancho ?? 600, disponible);
  }, [ancho]);

  // El alto del área del PDF: acotado a la ventana, para que el documento haga SCROLL dentro de
  // una caja (como el visor de resolución) y el modal no se estire.
  const alturaMaxima = useMemo(() => {
    const disponible =
      (typeof window !== "undefined" ? window.innerHeight : 800) - 220;
    return Math.max(320, Math.min(maxAlto ?? 900, disponible));
  }, [maxAlto]);

  // Salto a una página escribiendo su número (como el visor de resolución), acotado a [1, total].
  const irAPagina = (numero: number): void => {
    if (Number.isNaN(numero)) return;
    setPagina(Math.min(Math.max(1, numero), Math.max(1, paginas)));
  };

  const problema = error ?? errorRender;

  if (problema) {
    return (
      <div className="alert alert-error" role="alert">
        <span className="text-xs">{problema}</span>
      </div>
    );
  }

  if (cargando || !pdf) {
    return (
      <p className="py-8 text-center text-sm text-base-content/70">
        {cargando ? "Cargando el documento…" : (vacio ?? "Sin documento.")}
      </p>
    );
  }

  return (
    // Columna: BOTONERA arriba y, debajo, UNA SOLA caja de scroll (vertical y horizontal).
    // Con `llenarAlto` la columna ocupa todo el alto del cuerpo del modal (`h-full`), y la
    // caja crece (`flex-1`): así el modal ya no necesita su propia barra y solo scrollea aquí.
    <div className={`flex flex-col gap-2 ${llenarAlto ? "h-full" : ""}`}>
      {(paginas > 1 || onAlternarMaximizar) && (
        <div className="flex flex-wrap items-center gap-2">
          {paginas > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagina <= 1}
                onClick={() => setPagina(1)}
                aria-label="Primera página"
                title="Primera página"
              >
                «
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagina <= 1}
                onClick={() => setPagina((numero) => Math.max(1, numero - 1))}
                aria-label="Página anterior"
                title="Página anterior"
              >
                ‹
              </button>

              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={paginas}
                  value={pagina}
                  onChange={(evento) =>
                    irAPagina(Number.parseInt(evento.target.value, 10))
                  }
                  className="input input-bordered input-xs w-12 text-center"
                  aria-label={`Página ${pagina} de ${paginas}`}
                />
                <span className="text-xs text-base-content/70">
                  / {paginas}
                </span>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagina >= paginas}
                onClick={() =>
                  setPagina((numero) => Math.min(paginas, numero + 1))
                }
                aria-label="Página siguiente"
                title="Página siguiente"
              >
                ›
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagina >= paginas}
                onClick={() => setPagina(paginas)}
                aria-label="Última página"
                title="Última página"
              >
                »
              </button>
            </div>
          )}

          {onAlternarMaximizar && (
            <button
              type="button"
              className="btn btn-ghost btn-sm ml-auto"
              onClick={onAlternarMaximizar}
              aria-label={maximizado ? "Minimizar el PDF" : "Maximizar el PDF"}
              title={maximizado ? "Minimizar el PDF" : "Maximizar el PDF"}
            >
              {maximizado ? "⤡ Minimizar" : "⤢ Maximizar"}
            </button>
          )}
        </div>
      )}

      {/* LA ÚNICA caja de scroll: desplaza el documento a lo largo (vertical) y a lo ancho
          (horizontal). Con `llenarAlto` crece con `flex-1`; si no, se acota con `maxAlto`. */}
      <div
        className={`min-w-0 overflow-auto rounded-md bg-base-200/40 ${
          llenarAlto ? "flex-1" : ""
        }`}
        style={llenarAlto ? undefined : { maxHeight: `${alturaMaxima}px` }}
      >
        <div className="mx-auto w-fit p-2">
          <DocumentoPdf
            file={pdf}
            onLoadSuccess={({ numPages }) => setPaginas(numPages)}
            onLoadError={(fallo) => setErrorRender(fallo.message)}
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
              width={anchoPagina}
              renderAnnotationLayer={false}
            />
          </DocumentoPdf>
        </div>
      </div>
    </div>
  );
};

export default VisorPdf;
