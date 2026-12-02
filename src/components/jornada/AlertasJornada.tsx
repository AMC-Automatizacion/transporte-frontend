/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: AlertasJornada.tsx
 * Responsabilidad: El botón «N alertas ▾» de la franja y su lista: cada alerta con su título, su
 *   detalle y su acción («Ver» filtra la tabla; «Asignar» lleva a asignar el Aprobador).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-jornada-dia-franja.md`. La lista sale de
 * `alertasDeJornada` (`utils/alertasJornada.util.ts`): las alertas que el servidor ya manda en cada
 * fila y los departamentos sin Aprobador. Aquí solo se pintan. Sin alertas, un distintivo gris que
 * no se pulsa.
 */

import { useRef, useState, type FC } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Popover from "../ui/Popover.tsx";
import { totalDeAlertas, type AlertaDeJornada } from "../../utils/alertasJornada.util.ts";

type AlertasJornadaProps = {
  alertas: readonly AlertaDeJornada[];
  /** «Jornada del 2 dic», sobre la lista. */
  kicker: string;
  onFiltrar: (codigo: string) => void;
  onAsignar: () => void;
};

const AlertasJornada: FC<AlertasJornadaProps> = ({ alertas, kicker, onFiltrar, onAsignar }) => {
  const ancla = useRef<HTMLSpanElement>(null);
  const [abierto, setAbierto] = useState(false);
  const total = totalDeAlertas(alertas);
  const texto = total === 1 ? "1 alerta" : `${total} alertas`;

  if (total === 0) {
    return (
      <span data-alertas-jornada="0">
        <Badge variante="ghost">Sin alertas</Badge>
      </span>
    );
  }

  const elegir = (alerta: AlertaDeJornada) => {
    setAbierto(false);
    if (alerta.accion?.tipo === "filtrar") onFiltrar(alerta.accion.codigo);
    else if (alerta.accion?.tipo === "asignar") onAsignar();
  };

  return (
    <>
      <span ref={ancla} data-alertas-jornada={total}>
        <Badge
          variante="warning"
          aria-label={`${texto}: ver la lista`}
          presionado={abierto}
          onClick={() => setAbierto((antes) => !antes)}
        >
          ⚠ {texto} ▾
        </Badge>
      </span>
      <Popover
        ancla={ancla}
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        kicker={kicker}
        titulo={texto}
        amplio
        seguir
      >
        <ul className="flex flex-col gap-2" aria-label="Alertas de la jornada">
          {alertas.map((alerta) => (
            <li
              key={alerta.clave}
              className="flex items-start gap-3 rounded-field border border-base-300 p-2.5"
              data-alerta={alerta.clave}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-13 font-semibold text-app-strong">{alerta.titulo}</span>
                <span className="text-xs text-app-muted">{alerta.detalle}</span>
              </span>
              {alerta.accion && (
                <Button variante="outline" tamano="sm" onClick={() => elegir(alerta)}>
                  {alerta.accion.tipo === "filtrar" ? "Ver" : "Asignar"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Popover>
    </>
  );
};

export default AlertasJornada;
