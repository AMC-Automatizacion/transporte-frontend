/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: RepartoDelRegistro.tsx
 * Responsabilidad: El contenido del cajón «Reparto de carga» del paso Personal: cuatro indicadores,
 *   leyenda, los mismos grupos y «Ver solo» que el paso, y una fila por persona con su anillo de
 *   carga, sus operativos, su nivel y Agregar/Agregado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F16. SINCRONIZADO CON EL FORMULARIO: no guarda nada propio, agrega y quita con las mismas
 * funciones del paso 3. LA MISMA ESCALA: índice, cuota y nivel vienen del servidor y se dibujan con
 * `utils/listaPersonal.util.ts` y, desde el 2026-11-27 (plan `PLAN-carga-circular.md`), con el anillo
 * `ui/CargaRing` y el semáforo de `utils/cargaPersonal.util.ts`, las mismas piezas de las tarjetas. Cada
 * puesto va de menor a mayor índice; en carga alta, «· +X,X» sobre la cuota. Va dentro de
 * `DrawerRepartoCarga` (2026-11-26: el marco del cajón es uno solo) y en tarjetas del DS (`Card`).
 */

import { useState, type FC } from "react";

import type { AreaPersonal, GrupoPersonal } from "../../../interfaces/Formulario.ts";
import { nombreDePersona, type PersonaElegible } from "../../../interfaces/Personal.ts";
import {
  agruparPorPuesto,
  cargoDeTarjeta,
  conUnDecimal,
  cuantosPorArea,
  cuotaDeArea,
  estadoDePersona,
} from "../../../utils/listaPersonal.util.ts";
import {
  CLASE_TEXTO_CARGA,
  conteoPorNivel,
  nivelDeCarga,
  sobreLaCuota,
  TEXTO_NIVEL_CARGA,
} from "../../../utils/cargaPersonal.util.ts";
import { horarioCompleto, type HorarioDelOperativo } from "../../../utils/personal.util.ts";
import Button from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";
import CargaRing from "../../ui/CargaRing.tsx";
import LeyendaCarga from "../LeyendaCarga.tsx";
import VerSoloPuesto from "./VerSoloPuesto.tsx";
import { useTextoHora } from "../../../context/FormatoHoraContext.tsx";

type RepartoDelRegistroProps = {
  candidatos: PersonaElegible[];
  grupos: readonly GrupoPersonal[];
  seleccionUnica: boolean;
  tipoPersonal: AreaPersonal | null;
  horario: HorarioDelOperativo;
  idsAgregados: ReadonlySet<number>;
  onAgregar: (persona: PersonaElegible) => void;
  onRetirar: (funcionarioId: number) => void;
  deshabilitado: boolean;
};

const RepartoDelRegistro: FC<RepartoDelRegistroProps> = ({
  candidatos,
  grupos,
  seleccionUnica,
  tipoPersonal,
  horario,
  idsAgregados,
  onAgregar,
  onRetirar,
  deshabilitado,
}) => {
  // Horas en 24 h dentro de los formularios de operativo (2026-12-03, `FormatoHora`).
  const { rango } = useTextoHora();
  const [verSolo, setVerSolo] = useState<AreaPersonal | null>(null);
  const horarioValido = horarioCompleto(horario) ? horario : null;
  const gruposVisibles =
    seleccionUnica && tipoPersonal ? grupos.filter((g) => g.area === tipoPersonal) : grupos;
  const delAlcance =
    seleccionUnica && tipoPersonal
      ? candidatos.filter((persona) => persona.area === tipoPersonal)
      : candidatos;
  /*
    INDICADORES POR PUESTO (ajustes F3): con «Ver solo» (o un solo puesto), los de ese puesto y su
    cuota; sin filtro y con varios, los conteos de todos y «por puesto» en la cuota.
  */
  const areaDeIndicadores =
    gruposVisibles.length === 1 ? gruposVisibles[0].area : gruposVisibles.length > 1 ? verSolo : null;
  const delIndicador = areaDeIndicadores
    ? delAlcance.filter((persona) => persona.area === areaDeIndicadores)
    : delAlcance;
  const cuota = areaDeIndicadores ? cuotaDeArea(delAlcance, areaDeIndicadores) : undefined;
  const conteo = conteoPorNivel(delIndicador);
  const lista = agruparPorPuesto(delAlcance, gruposVisibles, {
    soloArea: gruposVisibles.length > 1 ? verSolo : null,
    horario: horarioValido,
  });

  const fila = (persona: PersonaElegible) => {
    const estado = estadoDePersona(persona, horarioValido, rango);
    const elegida = idsAgregados.has(persona.id);
    const nivel = nivelDeCarga(persona);
    const nombre = nombreDePersona(persona);
    const apagada = estado.tipo !== "disponible";
    const sobre = sobreLaCuota(persona);
    return (
      <li
        key={persona.id}
        data-reparto-persona={persona.id}
        className={`grid grid-cols-[46px_minmax(0,1fr)_4rem_8rem_6.5rem] items-center gap-3 border-b border-base-200 px-2.5 py-1.5 ${
          elegida ? "bg-info-fondo" : ""
        } ${apagada ? "text-app-disabled" : ""}`}
      >
        <span>
          {persona.indiceCarga !== undefined && (
            <CargaRing indice={persona.indiceCarga} nivel={nivel} cuota={persona.cuotaJusta} tamano="lg" />
          )}
        </span>
        <div className="min-w-0">
          <b className="block text-xs font-semibold" title={nombre}>
            {nombre}
          </b>
          <span className="text-xs text-ayuda">
            {cargoDeTarjeta(persona)}
            {estado.tipo !== "disponible" && ` · ${estado.texto}`}
          </span>
        </div>
        <span className="text-xs text-ayuda" data-operativos-semana="">
          {persona.operativosAsignados === undefined ? "—" : `${persona.operativosAsignados} op.`}
        </span>
        {/* La carga en el color del nivel; en alta, cuánto pasa de la cuota (2026-11-27). */}
        <b className={`text-xs ${CLASE_TEXTO_CARGA[nivel]}`} data-nivel-carga={nivel}>
          {persona.indiceCarga === undefined ? "—" : TEXTO_NIVEL_CARGA[nivel]}
          {sobre && ` · ${sobre}`}
        </b>
        <div className="text-right">
          {horarioValido && (
            <Button
              tamano="sm"
              variante={elegida ? "primary" : "outline"}
              className="w-full whitespace-nowrap"
              deshabilitado={deshabilitado || (apagada && !elegida)}
              motivoDeshabilitado={apagada && !elegida ? estado.texto : null}
              aria-pressed={elegida}
              aria-label={`${elegida ? "Quitar a" : seleccionUnica ? "Elegir a" : "Agregar a"} ${nombre}`}
              onClick={() => (elegida ? onRetirar(persona.id) : onAgregar(persona))}
            >
              {elegida
                ? `✓ ${seleccionUnica ? "Elegido" : "Agregado"}`
                : seleccionUnica
                  ? "Elegir"
                  : "+ Agregar"}
            </Button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <Card>
        <div className="grid grid-cols-4 gap-2" data-indicadores-reparto>
          <div className="rounded-card border border-base-200 px-2.5 py-2">
            <b className="block text-xl leading-tight text-secondary">
              {areaDeIndicadores === null ? "Por puesto" : cuota === undefined ? "—" : conUnDecimal(cuota)}
            </b>
            <span className="text-xs text-ayuda">
              {areaDeIndicadores === null ? "cuota justa: ver cada puesto" : "cuota justa del puesto"}
            </span>
          </div>
          {/* Los tres niveles con los colores del semáforo (2026-11-27, plan `PLAN-carga-circular.md`). */}
          <div className="rounded-card border border-exito-borde bg-exito-fondo px-2.5 py-2" data-resumen-carga="baja">
            <b className="block text-xl leading-tight text-carga-baja-texto">{conteo.baja}</b>
            <span className="text-xs text-carga-baja-texto">carga baja · pueden recibir más</span>
          </div>
          <div className="rounded-card border border-aviso-borde bg-aviso-fondo px-2.5 py-2" data-resumen-carga="media">
            <b className="block text-xl leading-tight text-carga-media-texto">{conteo.media}</b>
            <span className="text-xs text-carga-media-texto">carga media</span>
          </div>
          <div className="rounded-card border border-error-borde bg-error-fondo px-2.5 py-2" data-resumen-carga="alta">
            <b className="block text-xl leading-tight text-carga-alta-texto">{conteo.alta}</b>
            <span className="text-xs text-carga-alta-texto">carga alta · ya con carga de más</span>
          </div>
        </div>
        <LeyendaCarga cuota={cuota} />
      </Card>
      {gruposVisibles.length > 1 && (
        <VerSoloPuesto
          grupos={gruposVisibles}
          activo={verSolo}
          onCambiar={setVerSolo}
          cuantos={(area) => cuantosPorArea(delAlcance, area)}
        />
      )}
      <div className="overflow-hidden rounded-card border border-base-200">
        {lista.map((grupo) => (
          <section key={grupo.area} aria-label={grupo.etiqueta}>
            {(gruposVisibles.length > 1 || seleccionUnica) && (
              <h4 className="ds-card-titulo sticky top-0 border-b border-base-200 bg-base-200 px-2.5 py-1.5">
                {grupo.etiqueta}{" "}
                <span className="font-semibold normal-case text-ayuda">
                  · {grupo.personas.length}
                  {cuotaDeArea(delAlcance, grupo.area) !== undefined &&
                    ` · cuota justa ${conUnDecimal(cuotaDeArea(delAlcance, grupo.area) ?? 0)}`}
                </span>
              </h4>
            )}
            <ul>
              {[...grupo.personas]
                .sort((a, b) => (a.indiceCarga ?? Infinity) - (b.indiceCarga ?? Infinity))
                .map(fila)}
            </ul>
          </section>
        ))}
      </div>
      {!horarioValido && (
        <p className="text-xs text-ayuda">Ingrese el horario para poder agregar personas desde aquí.</p>
      )}
    </div>
  );
};

export default RepartoDelRegistro;
