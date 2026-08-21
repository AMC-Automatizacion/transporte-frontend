/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mis operativos
 * Archivo: PanelEdicionOperativo.tsx
 * Responsabilidad: Editar un operativo existente con el formulario de registro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SE EDITA CON EL MISMO FORMULARIO CON EL QUE SE REGISTRA, y el plan lo pide así:
 * «las mismas validaciones de P-01 al editar». Un segundo formulario significaría un
 * segundo esquema, y el día que se corrija VAL-07 en uno, el otro seguirá aceptando lo
 * que el servidor rechaza.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * EL PERSONAL SE GUARDA AL INSTANTE, NO AL PULSAR «GUARDAR». No es una inconsistencia:
 * son contratos distintos. `PATCH /operativos/:id` cambia horario, punto, tipo e
 * instituciones; el personal entra y sale por `POST` y `DELETE /operativos/:id/personal`,
 * porque cada asignación tiene su propio veredicto de descanso y puede fallar sola. Al
 * registrar no existía todavía el operativo al que colgarlas, así que allí se difieren;
 * aquí existe, y diferirlas solo serviría para perderlas si alguien cierra la pantalla.
 *
 * EL PANEL VA ARRIBA, NO EN UN MODAL. El formulario ocupa cuatro columnas a 1440 px
 * (FASE5 §4.1); dentro de un modal habría que estrecharlo a una, que es justo la
 * disposición que el Product Owner descartó por lenta.
 */

import type { FC } from "react";
import type { FormikHelpers } from "formik";

import FormularioOperativo from "./FormularioOperativo.tsx";
import {
  comoValoresDeFormulario,
  type ValoresOperativo,
} from "../../utils/valoresOperativo.util.ts";
import type { CatalogosFormulario } from "../../interfaces/Formulario.ts";
import type { Operativo } from "../../interfaces/Operativo.ts";
import type { PersonaElegible } from "../../interfaces/Personal.ts";
import type { PersonaAgregada } from "./SelectorPersonal.tsx";

type PanelEdicionOperativoProps = {
  operativo: Operativo;
  catalogos: CatalogosFormulario | null;
  puntos: CatalogosFormulario["puntos"];
  cargandoPuntos: boolean;
  onZonalElegida: (zonalId: number | null) => void;
  /** Ver `FormularioOperativo`: la lista de personal se pide con el horario. */
  onHorarioElegido: (horaInicio: string, horaFin: string) => void;

  candidatos: PersonaElegible[];
  cargandoPersonal: boolean;
  onAgregarPersona: (persona: PersonaElegible) => void;
  onRetirarPersona: (funcionarioId: number) => void;
  avisoPersonal: string | null;

  bloqueado: boolean;
  guardando: boolean;
  onGuardar: (
    valores: ValoresOperativo,
    ayudas: FormikHelpers<ValoresOperativo>,
  ) => void | Promise<void>;
  onCancelar: () => void;
};

const PanelEdicionOperativo: FC<PanelEdicionOperativoProps> = ({
  operativo,
  catalogos,
  puntos,
  cargandoPuntos,
  onZonalElegida,
  onHorarioElegido,
  candidatos,
  cargandoPersonal,
  onAgregarPersona,
  onRetirarPersona,
  avisoPersonal,
  bloqueado,
  guardando,
  onGuardar,
  onCancelar,
}) => {
  /**
   * El personal ya asignado se toma **del operativo**, no de un estado propio: así lo que
   * muestra el panel es siempre lo que el servidor acaba de confirmar.
   */
  const personalAgregado: PersonaAgregada[] = operativo.personal.map(
    (persona) => ({
      funcionarioId: persona.funcionarioId,
      nombre: persona.nombre,
      telefono: persona.telefono,
    }),
  );

  return (
    <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-md border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
      <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
          Editando {operativo.identificador}
        </h2>
        {/* El color del banner lo entrega el servidor (regla 3 de CLAUDE.md). */}
        <span
          className="badge badge-sm text-white"
          style={{ backgroundColor: operativo.formulario.colorFondo }}
        >
          {operativo.formulario.numero}. {operativo.formulario.nombre}
        </span>
      </div>

      <div className="app-data-panel-body flex flex-col gap-4 px-4 pb-4 pt-3 md:px-6">
        {/* RN-13: el identificador no cambia al editar, y conviene que se vea. */}
        <p className="text-xs text-base-content/70">
          El identificador y el secuencial no cambian al editar. El personal se
          guarda en el momento; el resto, al pulsar «Guardar cambios».
        </p>

        <FormularioOperativo
          formularioCodigo={operativo.formulario.codigo}
          catalogos={catalogos}
          puntos={puntos}
          cargandoPuntos={cargandoPuntos}
          onZonalElegida={onZonalElegida}
          onHorarioElegido={onHorarioElegido}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          personalAgregado={personalAgregado}
          onAgregarPersona={onAgregarPersona}
          onRetirarPersona={onRetirarPersona}
          avisoPersonal={avisoPersonal}
          valoresIniciales={comoValoresDeFormulario(operativo)}
          textoAccion="Guardar cambios"
          onCancelar={onCancelar}
          bloqueado={bloqueado}
          guardando={guardando}
          onGuardar={onGuardar}
        />
      </div>
    </div>
  );
};

export default PanelEdicionOperativo;
