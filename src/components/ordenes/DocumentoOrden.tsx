/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: DocumentoOrden.tsx
 * Responsabilidad: El cuerpo de la vista «documento» del cajón de órdenes: el aviso de borrador
 *                  agrupado por quién completa cada dato y el PDF del memorando al ancho del cajón.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ERA EL CUERPO DE `VisorPdfMemorando` (2026-09-22), que abría un segundo cajón encima de las
 * tarjetas. Desde el 2026-11-09 «Ver documento» REEMPLAZA la vista dentro del mismo cajón
 * (`CajonOrdenesOperativo`): la cabecera, la navegación y el pie son de ese cajón; aquí queda lo que
 * se ve del documento. El PDF lo trae `useDocumentoOrden`.
 *
 * Renderiza con `VisorPdf` (react-pdf), el MISMO visor de la vista previa del editor de plantilla:
 * páginas, zoom, miniaturas y pantalla completa. El documento se dibuja al ANCHO DEL CAJÓN (se mide
 * con `ResizeObserver`), no a 700 px fijos.
 *
 * AVISO DE BORRADOR AGRUPADO POR ORIGEN (E21). Los datos sin completar se agrupan por QUIÉN los
 * completa —funcionario, datos generales de la plantilla (con la tabla de control), firmante y
 * configuración— y cada grupo ofrece su acción: «Completar en la plantilla» abre el editor de la
 * plantilla del Director, solo si la orden es propia (la ajena dice de quién es la plantilla).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): el aviso de borrador es un `Alert` de advertencia y su
 * acción un `ui/Button`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useRef, useState, type FC, type ReactNode } from "react";

import Alert from "../ui/Alert.tsx";
import Button from "../ui/Button.tsx";
import VisorPdf from "./VisorPdf.tsx";
import type {
  Faltante,
  OrdenServicio,
  OrigenFaltante,
} from "../../interfaces/Documento.ts";

type DocumentoOrdenProps = {
  orden: OrdenServicio;
  pdf: Blob | null;
  error: string | null;
  /** Abre el editor de la plantilla: la acción de los grupos «plantilla» y «firmante». */
  onEditarPlantilla?: () => void;
};

const DocumentoOrden: FC<DocumentoOrdenProps> = ({
  orden,
  pdf,
  error,
  onEditarPlantilla,
}) => {
  const { estado, numeroOrden, faltantes, esPropia, directorNombre } = orden;

  // El ancho del cuerpo del cajón, para dibujar el documento a ese ancho. 0 mientras no se mide
  // (o sin `ResizeObserver`, como en las pruebas): entonces, el ancho de siempre.
  const contenedor = useRef<HTMLDivElement>(null);
  const [anchoDisponible, setAnchoDisponible] = useState(0);
  useEffect(() => {
    const nodo = contenedor.current;
    if (!nodo || typeof ResizeObserver === "undefined") return undefined;
    const observador = new ResizeObserver(([entrada]) =>
      setAnchoDisponible(Math.floor(entrada.contentRect.width)),
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  const faltantesDe = (origen: OrigenFaltante): Faltante[] =>
    faltantes.filter((falta) => falta.origen === origen);
  const faltantesPersona = faltantesDe("persona");
  const faltantesPlantilla = faltantesDe("plantilla");
  const faltantesFirmante = faltantesDe("firmante");
  const faltantesConfig = faltantesDe("configuracion");

  /**
   * Acción de los grupos que se completan EN LA PLANTILLA (datos generales y firmante): el botón solo
   * si la orden es propia; si es ajena, se dice de quién es la plantilla, sin botón (punto 31).
   */
  const accionPlantilla: ReactNode = esPropia ? (
    onEditarPlantilla ? (
      <Button variante="outline" tamano="sm" icono="editar" onClick={onEditarPlantilla}>
        Completar en la plantilla
      </Button>
    ) : null
  ) : (
    <span className="text-xs text-app-muted">
      Faltan datos en la plantilla de {directorNombre ?? "otro Director"}
    </span>
  );

  /** Una fila del aviso agrupado: las etiquetas de ese origen y su acción. */
  const filaGrupo = (etiqueta: string, faltas: Faltante[], accion: ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm">
        <span className="font-semibold">{etiqueta}:</span>{" "}
        {faltas.map((falta) => falta.etiqueta).join(", ")}.
      </span>
      {accion}
    </div>
  );

  return (
    <div
      ref={contenedor}
      className="flex min-h-0 flex-1 flex-col gap-3"
    >
      {/* Al completar los datos, la orden pasa a Vigente y toma su número oficial AMC-OS. */}
      {estado === "VIGENTE" && numeroOrden && (
        <p
          className="text-sm text-exito-texto"
          role="status"
        >
          Orden vigente con el número {numeroOrden}
        </p>
      )}

      {/* E21 · aviso de borrador AGRUPADO: un renglón por origen, cada uno con su acción. */}
      {estado === "BORRADOR" && faltantes.length > 0 && (
        <Alert variante="warning" rol="alert">
          <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">
            Borrador: faltan {faltantes.length}{" "}
            {faltantes.length === 1 ? "dato" : "datos"} · aparecen
            resaltados; la orden pasa a «Vigente» al completarlos.
          </p>

          {faltantesPersona.length > 0 &&
            filaGrupo(
              "Datos del funcionario",
              faltantesPersona,
              // Sin acción (2026-10-08): el nombre y la dependencia los deriva el servidor y el cargo
              // sale de la ficha, en blanco si no lo tiene.
              null,
            )}

          {faltantesPlantilla.length > 0 &&
            filaGrupo("Datos generales de la plantilla", faltantesPlantilla, accionPlantilla)}

          {faltantesFirmante.length > 0 &&
            filaGrupo("Firmante", faltantesFirmante, accionPlantilla)}

          {faltantesConfig.length > 0 &&
            filaGrupo(
              "Configuración",
              faltantesConfig,
              // Siglas institucionales: parámetro global, sin formulario aquí.
              <span className="text-xs text-app-muted">
                Se configura en «Ventanas y parámetros».
              </span>,
            )}
          </div>
        </Alert>
      )}

      <VisorPdf
        pdf={pdf}
        cargando={!pdf && !error}
        error={error}
        ancho={anchoDisponible > 0 ? anchoDisponible - 24 : 700}
        maxAlto={Math.round(
          (typeof window !== "undefined" ? window.innerHeight : 900) * 0.72,
        )}
      />
    </div>
  );
};

export default DocumentoOrden;
