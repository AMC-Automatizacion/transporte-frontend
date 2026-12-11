/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: ProgressSummary.tsx
 * Responsabilidad: La línea de avance de una captura por filas (DS v4, sección 28): «N de M
 *   completos», la barra, la acción que abre la edición y un chip por elemento, completo o no.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL ALTO NO DEPENDE DE LA CANTIDAD: una línea, la barra y los chips cortos. La edición va en una
 * ventana aparte (`BulkEditModal`). Nació con el trámite por identificador del formulario 8
 * (`cuadro/ResumenTramiteZona`, que ahora es su adaptador) y vale para cualquier captura de varias
 * filas iguales. Cada chip dice su estado en el texto oculto y en el `title`: la señal no depende
 * solo del color (regla 6). Con `marcar`, el borde va en rojo (se intentó guardar con faltantes).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import Badge from "./Badge.tsx";
import Button from "./Button.tsx";

type AtributosDatos = { [clave: `data-${string}`]: string | undefined };

export type ElementoProgreso = {
  clave: string;
  /** El texto del chip («IG-001»). */
  texto: string;
  completo: boolean;
  /** Lo que dice el chip en el `title` y para el lector («falta memorando y motivo»). */
  estado: string;
  /** El texto completo del `title` antes del estado; por omisión, el del chip. */
  titulo?: string;
  atributos?: AtributosDatos;
};

export type ProgressSummaryProps = {
  titulo: string;
  completos: number;
  total: number;
  /** Se intentó guardar con faltantes: el borde en rojo. */
  marcar?: boolean;
  accion: { texto: string; onClick: () => void; deshabilitado?: boolean };
  elementos: readonly ElementoProgreso[];
  etiquetaBarra: string;
  etiquetaLista: string;
  atributos?: AtributosDatos;
  atributosConteo?: AtributosDatos;
};

export default function ProgressSummary({
  titulo,
  completos,
  total,
  marcar = false,
  accion,
  elementos,
  etiquetaBarra,
  etiquetaLista,
  atributos,
  atributosConteo,
}: ProgressSummaryProps) {
  const todos = completos === total;
  return (
    <div
      className={`mt-2.5 rounded-field border p-2 ${marcar ? "border-error" : "border-base-200"}`}
      data-incompleta={marcar ? "si" : undefined}
      {...atributos}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-app-label">{titulo}</span>
        <Badge variante={todos ? "success" : "error"} {...atributosConteo}>
          {completos} de {total} completos
        </Badge>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <progress
          className={`progress h-2 flex-1 ${todos ? "progress-success" : "progress-error"}`}
          value={completos}
          max={Math.max(total, 1)}
          aria-label={etiquetaBarra}
        />
        <Button variante="soft" tamano="sm" deshabilitado={accion.deshabilitado} onClick={accion.onClick}>
          {accion.texto}
        </Button>
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-1" aria-label={etiquetaLista}>
        {elementos.map((elemento) => (
          <li
            key={elemento.clave}
            title={`${elemento.titulo ?? elemento.texto} · ${elemento.estado}`}
            data-completo={elemento.completo ? "si" : "no"}
            className={`rounded-badge border px-1.5 font-mono text-xs ${
              elemento.completo
                ? "border-exito-borde bg-exito-fondo text-exito-texto"
                : "border-error-borde bg-error-fondo text-error-texto"
            }`}
            {...elemento.atributos}
          >
            {elemento.texto}
            <span className="sr-only"> · {elemento.estado}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
