/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Indicadores
 * Archivo: TarjetaIndicador.tsx
 * Responsabilidad: Una tarjeta de indicador clicable: título, número, detalle y, si hay que
 *                  atenderlo, el tono ámbar con su aviso en palabras.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA ÚNICA TARJETA DE INDICADOR ESTABA ESCRITA EN LÍNEA en el paso 4 de «Planificar el día»
 * (`PasoEmitir`). Esta es la misma composición —`rounded-2xl border p-3`, título `text-app-label`,
 * valor `text-2xl font-semibold text-app-strong`, detalle `text-xs text-app-muted`— con dos
 * diferencias: es un BOTÓN (lleva a la pestaña con su filtro) y puede pedir atención.
 *
 * EL ÁMBAR NO ES LA SEÑAL (regla 6). Con `atencion`, además del borde y el fondo, el nombre
 * accesible dice «requiere atención» y el detalle se lee igual. `activa` marca la tarjeta cuyo
 * filtro está puesto (`aria-pressed`).
 *
 * DOS GRADOS DE ATENCIÓN (2026-10-15): `atencion` (borde y fondo ámbar) para lo que ya es un
 * problema, y `atencion="suave"` (solo el borde ámbar tenue) para un dato que falta —documentos
 * sin fechas—. `nota` es una segunda línea bajo el detalle (p. ej. «3 sin fechas registradas»).
 *
 * CHEVRON A LA DERECHA (2026-11-25, opción A de `Prototipo_Tarjetas_KPI.html`; reemplaza el pie con
 * la acción de la opción B del mismo día). A la derecha, centrado, un círculo de 24 px con «›»; la
 * tarjeta deja 40 px para que el texto no lo toque. Al pasar: borde primario, `shadow-lg` (D1: la
 * sombra del prototipo está fuera de la escala) y sube 1 px; el chevron se pinta de azul y se corre
 * 3 px. ACTIVA: borde interior de 2 px y el chevron pasa a «✓» sobre azul. Qué tarjeta está activa y
 * qué hace un segundo clic lo decide la página. `accion` («Ver vehículos») ya no se pinta: es el
 * `title` y abre el nombre accesible, seguida del dato (D3: con la acción sola, el lector perdería
 * el número). Todas miden lo mismo en la fila (`h-full`). `extra` (la barra de cobertura) va bajo el
 * detalle.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, ReactNode } from "react";

type TarjetaIndicadorProps = {
  titulo: string;
  /** `null` mientras no hay dato (el resumen falló o no llegó): se pinta «—». */
  valor: number | null;
  detalle: string;
  /** Una segunda línea bajo el detalle; se omite si no hay. */
  nota?: string | null;
  /**
   * Pide atención: `true` con borde y fondo ámbar; `"suave"` solo con el borde ámbar tenue. Las
   * dos lo dicen en el nombre accesible.
   */
  atencion?: boolean | "suave";
  /** Su filtro (o su pestaña, en las de navegación) está puesto. */
  activa?: boolean;
  /** Lo que hace la tarjeta («Ver vehículos»): `title` y comienzo del nombre accesible. */
  accion?: string;
  /** Algo más bajo el detalle (la barra de cobertura); decorativo para el lector de pantalla. */
  extra?: ReactNode;
  onClick: () => void;
};

const CLASE_ATENCION = {
  fuerte: "border-aviso-borde bg-aviso-fondo",
  suave: "border-aviso-borde bg-base-100",
  ninguna: "border-base-300 bg-base-100",
} as const;

const TarjetaIndicador: FC<TarjetaIndicadorProps> = ({
  titulo,
  valor,
  detalle,
  nota = null,
  atencion = false,
  activa = false,
  accion,
  extra,
  onClick,
}) => {
  const grado = atencion === "suave" ? "suave" : atencion ? "fuerte" : "ninguna";
  const textoAtencion =
    grado === "fuerte" ? ". Requiere atención" : grado === "suave" ? ". Requiere revisión" : "";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      aria-label={`${accion ? `${accion}. ` : ""}${titulo}: ${valor ?? "sin dato"}. ${detalle}${nota ? `. ${nota}` : ""}${textoAtencion}`}
      title={accion}
      data-atencion={grado}
      className={`group relative flex h-full flex-col gap-1 rounded-card border py-3 pl-3.5 pr-10 text-left transition hover:-translate-y-px hover:border-primary hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        CLASE_ATENCION[grado]
      } ${activa ? "border-primary ring-2 ring-inset ring-primary" : ""}`}
    >
      <span className="text-sm font-semibold text-app-label">{titulo}</span>
      <span className="text-2xl font-semibold text-app-strong">{valor ?? "—"}</span>
      <span className="text-xs text-app-muted">{detalle}</span>
      {nota && <span className="text-xs text-app-muted">{nota}</span>}
      {extra && <span aria-hidden="true">{extra}</span>}
      <span
        aria-hidden="true"
        data-chevron
        className={`absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full leading-none transition group-hover:translate-x-[3px] group-hover:bg-primary group-hover:text-primary-content ${
          activa ? "bg-primary text-13 text-primary-content" : "bg-base-200 text-base text-app-muted"
        }`}
      >
        {activa ? "✓" : "›"}
      </span>
    </button>
  );
};

export default TarjetaIndicador;
