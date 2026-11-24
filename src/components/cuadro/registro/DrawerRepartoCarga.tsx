/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: DrawerRepartoCarga.tsx
 * Responsabilidad: El cajón «Reparto de carga» del registro: cuatro indicadores, leyenda, los mismos
 *   grupos y «Ver solo» que el paso 3, una fila por persona con su barra y Agregar/Agregado, y el pie
 *   «N agregados al formulario · lo que agregue aquí pasa al formulario».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F16. SINCRONIZADO CON EL FORMULARIO: no guarda nada propio, agrega y quita con las mismas
 * funciones del paso 3. LA MISMA ESCALA: índice, cuota y nivel vienen del servidor y se dibujan con
 * `utils/listaPersonal.util.ts`, la misma pieza de las tarjetas. 640 px (`ancho="md"`).
 */

import { useState, type FC } from "react";

import type { AreaPersonal, GrupoPersonal } from "../../../interfaces/Formulario.ts";
import { nombreDePersona, type PersonaElegible } from "../../../interfaces/Personal.ts";
import {
  agruparPorPuesto,
  cargoDeTarjeta,
  claseDePersona,
  conUnDecimal,
  conteoDeReparto,
  cuantosPorArea,
  cuotaDeArea,
  escalaDeIndice,
  estadoDePersona,
  textoDesviacion,
} from "../../../utils/listaPersonal.util.ts";
import { horarioCompleto, type HorarioDelOperativo } from "../../../utils/personal.util.ts";
import Boton from "../../common/Boton.tsx";
import DrawerLateral from "../../common/DrawerLateral.tsx";

type DrawerRepartoCargaProps = {
  abierto: boolean;
  onCerrar: () => void;
  /** «<formulario> · semana N». */
  subtitulo: string;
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

const DrawerRepartoCarga: FC<DrawerRepartoCargaProps> = ({
  abierto,
  onCerrar,
  subtitulo,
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
  const [verSolo, setVerSolo] = useState<AreaPersonal | null>(null);
  const horarioValido = horarioCompleto(horario) ? horario : null;
  const gruposVisibles =
    seleccionUnica && tipoPersonal ? grupos.filter((g) => g.area === tipoPersonal) : grupos;
  const delAlcance =
    seleccionUnica && tipoPersonal
      ? candidatos.filter((persona) => persona.area === tipoPersonal)
      : candidatos;
  const escala = escalaDeIndice(delAlcance);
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
  const conteo = conteoDeReparto(delIndicador);
  const lista = agruparPorPuesto(delAlcance, gruposVisibles, {
    soloArea: gruposVisibles.length > 1 ? verSolo : null,
    horario: horarioValido,
  });
  const agregados = [...idsAgregados].length;

  const fila = (persona: PersonaElegible) => {
    const estado = estadoDePersona(persona, horarioValido);
    const elegida = idsAgregados.has(persona.id);
    const cuotaPropia = persona.cuotaJusta;
    const clase = claseDePersona(persona);
    const nombre = nombreDePersona(persona);
    const apagada = estado.tipo !== "disponible";
    const ancho =
      persona.indiceCarga === undefined ? 0 : Math.min(100, (persona.indiceCarga / escala) * 100);
    return (
      <li
        key={persona.id}
        data-reparto-persona={persona.id}
        className={`grid grid-cols-[minmax(0,1fr)_190px_104px] items-center gap-3 border-b border-base-200 px-2.5 py-1.5 ${
          elegida ? "bg-info-fondo" : ""
        } ${apagada ? "text-app-disabled" : ""}`}
      >
        <div className="min-w-0">
          <b className="block truncate text-xs font-semibold" title={nombre}>
            {nombre}
          </b>
          <span className="text-11 text-ayuda">
            {cargoDeTarjeta(persona)}
            {estado.tipo !== "disponible" && ` · ${estado.texto}`}
          </span>
        </div>
        <div>
          <div className="relative h-2 rounded-full bg-base-200" aria-hidden="true">
            <i
              className={`absolute inset-y-0 left-0 rounded-full ${clase === "sobre" ? "bg-warning" : "bg-[var(--app-exito-relleno)]"}`}
              style={{ width: `${ancho}%` }}
            />
            {cuotaPropia !== undefined && (
              <u
                className="absolute -inset-y-1 w-0.5 bg-neutro-texto"
                style={{ left: `${Math.min(100, (cuotaPropia / escala) * 100)}%` }}
              />
            )}
          </div>
          <div className="mt-0.5 text-11 text-ayuda">
            Índice{" "}
            <b className="text-app-strong">
              {persona.indiceCarga === undefined ? "—" : conUnDecimal(persona.indiceCarga)}
            </b>{" "}
            ·{" "}
            <span className={clase === "sobre" ? "text-aviso-texto" : ""}>
              {textoDesviacion(persona)}
            </span>
          </div>
        </div>
        <div className="text-right">
          {horarioValido && (
            <Boton
              tamano="sm"
              variante={elegida ? "primario" : "secundario"}
              className="min-w-[92px] whitespace-nowrap"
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
            </Boton>
          )}
        </div>
      </li>
    );
  };

  return (
    <DrawerLateral
      abierto={abierto}
      titulo="Reparto de carga"
      subtitulo={subtitulo}
      onCerrar={onCerrar}
      ancho="md"
      modo="lectura"
      onAccionLectura={onCerrar}
      textoAccionLectura="Listo"
      extraPie={
        <span data-pie-reparto>
          {agregados > 0
            ? `${agregados} ${seleccionUnica ? "persona elegida" : "agregados al formulario"}`
            : "Aún no agrega personal"}{" "}
          · lo que agregue aquí pasa al formulario
        </span>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-4 gap-2" data-indicadores-reparto>
          <div className="rounded-card border border-base-200 px-2.5 py-2">
            <b className="block text-xl leading-tight text-secondary">
              {areaDeIndicadores === null ? "Por puesto" : cuota === undefined ? "—" : conUnDecimal(cuota)}
            </b>
            <span className="text-11 text-ayuda">
              {areaDeIndicadores === null ? "cuota justa: ver cada puesto" : "cuota justa del puesto"}
            </span>
          </div>
          <div className="rounded-card border border-exito-borde bg-exito-fondo px-2.5 py-2">
            <b className="block text-xl leading-tight text-exito-texto">{conteo.bajo}</b>
            <span className="text-11 text-exito-texto">bajo su parte · pueden recibir más</span>
          </div>
          <div className="rounded-card border border-base-200 px-2.5 py-2">
            <b className="block text-xl leading-tight text-secondary">{conteo.en}</b>
            <span className="text-11 text-ayuda">en su parte</span>
          </div>
          <div className="rounded-card border border-aviso-borde bg-aviso-fondo px-2.5 py-2">
            <b className="block text-xl leading-tight text-aviso-texto">{conteo.sobre}</b>
            <span className="text-11 text-aviso-texto">sobre su parte · ya con carga de más</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3.5 text-11 text-ayuda">
          <span className="inline-flex items-center gap-1">
            <i className="inline-block h-1.5 w-3.5 rounded-full bg-[var(--app-exito-relleno)]" aria-hidden="true" />
            bajo o en su parte
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="inline-block h-1.5 w-3.5 rounded-full bg-warning" aria-hidden="true" />
            sobre su parte
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="inline-block h-3 w-0.5 bg-neutro-texto" aria-hidden="true" />
            cuota justa del puesto · ±20 % = en su parte
          </span>
          <span className="ml-auto">Índice = carga acumulada de la semana</span>
        </div>
        {gruposVisibles.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Ver solo un puesto">
            <span className="text-xs text-ayuda">Ver solo:</span>
            {gruposVisibles.map((grupo) => {
              const activo = verSolo === grupo.area;
              return (
                <button
                  key={grupo.area}
                  type="button"
                  className={`h-7 rounded-badge border px-2.5 text-xs font-semibold ${
                    activo
                      ? "border-secondary bg-secondary text-secondary-content"
                      : "border-neutro-borde bg-base-100 text-neutro-texto"
                  }`}
                  aria-pressed={activo}
                  onClick={() => setVerSolo(activo ? null : grupo.area)}
                >
                  {grupo.etiqueta}{" "}
                  <span className="font-medium">{cuantosPorArea(delAlcance, grupo.area)}</span>
                  {activo && " ✕"}
                </button>
              );
            })}
          </div>
        )}
        <div className="overflow-hidden rounded-card border border-base-200">
          {lista.map((grupo) => (
            <section key={grupo.area} aria-label={grupo.etiqueta}>
              {(gruposVisibles.length > 1 || seleccionUnica) && (
                <h4 className="sticky top-0 border-b border-base-200 bg-base-200/60 px-2.5 py-1.5 text-11 font-bold uppercase tracking-wider text-secondary">
                  {grupo.etiqueta}{" "}
                  <span className="font-semibold normal-case tracking-normal text-ayuda">
                    · {grupo.personas.length}
                    {cuotaDeArea(delAlcance, grupo.area) !== undefined &&
                      ` · cuota justa ${conUnDecimal(cuotaDeArea(delAlcance, grupo.area) ?? 0)}`}
                  </span>
                </h4>
              )}
              <ul>{grupo.personas.map(fila)}</ul>
            </section>
          ))}
        </div>
        {!horarioValido && (
          <p className="text-xs text-ayuda">Ingrese el horario para poder agregar personas desde aquí.</p>
        )}
      </div>
    </DrawerLateral>
  );
};

export default DrawerRepartoCarga;
