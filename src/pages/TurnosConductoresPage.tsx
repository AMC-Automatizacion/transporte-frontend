/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Turnos de conductores
 * Archivo: TurnosConductoresPage.tsx
 * Responsabilidad: Pantalla M-38. La matriz mensual de turnos de los conductores.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * REUTILIZA la matriz de la cobertura (`MatrizCobertura`) con su configuración propia
 * (`CONFIG_CONDUCTORES`): rotación por clic, rango y teclado, patrones, continuar rotación,
 * deshacer, publicar y exportar se comportan igual que en Instrucción. Permiso
 * `flota:administrar`, el mismo en la ruta y en el menú (regla 4).
 *
 * PLANTILLA VISUAL (2026-10-24; DS de Ejecución desde el 2026-11-26): el encabezado es
 * `HeaderPage`. El estado del mes y el selector ‹ mes › los tiene la matriz, así que ella entrega
 * sus piezas (`marco`) y la página las coloca: el estado en los chips, ‹ mes › en las acciones y,
 * debajo, el panel de datos.
 *
 * 2026-11-26 (plan `PLAN-planificar-paso1-modal-y-turnos-descansos.md`):
 *   · `?corregir=descansos` (desde «Corregir descansos» de Planificar el día) abre «Asignar turnos»
 *     ya armado para quienes superan el máximo de días seguidos.
 *   · `?conductor=<id>` (desde «Turnos» de Flota) muestra solo ese conductor con su fila resaltada.
 *   · Con `flota:ausencias`, el nombre del conductor abre sus ausencias (el mismo cajón de Flota, D2).
 */

import { useState, type FC } from "react";
import { useSearchParams } from "react-router-dom";

import PanelAusenciasConductor from "../components/flota/AusenciasConductor.tsx";
import MatrizCobertura from "../components/personal/MatrizCobertura.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import { CONFIG_CONDUCTORES } from "../components/flota/configTurnosConductores.ts";
import { useFechaDaf } from "../context/FechaDafContext.tsx";
import { usePermiso } from "../hooks/usePermiso.ts";
import type { Conductor } from "../interfaces/Transporte.ts";
import { FlotaService } from "../services/flota.service.ts";
import { hoyEnGuayaquil } from "../utils/flota.util.ts";
import { mensaje } from "../utils/mensaje.ts";

const TurnosConductoresPage: FC = () => {
  // Abre en el mes de la fecha de trabajo de la DAF (2026-10-06): viene de «Planificar el día».
  const { fecha } = useFechaDaf();
  const [params] = useSearchParams();
  const corregir = params.get("corregir") === "descansos";
  const idConductor = Number(params.get("conductor"));
  const conductorEnfocado = Number.isInteger(idConductor) && idConductor > 0 ? idConductor : null;

  const puedeAusencias = usePermiso("flota:ausencias");
  const [enAusencias, setEnAusencias] = useState<Conductor | null>(null);
  const [recarga, setRecarga] = useState(0);

  const verAusencias = async (id: number) => {
    try {
      const conductor = (await FlotaService.listarConductores()).find((c) => c.id === id);
      if (conductor) setEnAusencias(conductor);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudieron abrir las ausencias" });
    }
  };

  return (
    <section className="app-page-shell">
      <MatrizCobertura
        config={CONFIG_CONDUCTORES}
        mesInicial={fecha.slice(0, 7)}
        corregirDescansosAlAbrir={corregir}
        conductorEnfocado={conductorEnfocado}
        onVerAusencias={puedeAusencias ? (id) => void verAusencias(id) : undefined}
        recarga={recarga}
        marco={({ estadoMes, selectorMes, panel }) => (
          <>
            <HeaderPage
              kicker="Transporte · DAF"
              titulo="Turnos de conductores"
              subtitulo="Turno de cada conductor, día por día. La asignación de transporte lo lee."
              chips={estadoMes}
              acciones={selectorMes}
            />
            {panel}
          </>
        )}
      />
      {enAusencias && (
        <PanelAusenciasConductor
          key={enAusencias.id}
          conductor={enAusencias}
          hoy={hoyEnGuayaquil()}
          onCambio={() => setRecarga((n) => n + 1)}
          onCerrar={() => setEnAusencias(null)}
        />
      )}
    </section>
  );
};

export default TurnosConductoresPage;
