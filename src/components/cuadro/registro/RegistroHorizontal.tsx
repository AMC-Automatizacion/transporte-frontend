/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: RegistroHorizontal.tsx
 * Responsabilidad: La disposición horizontal del ALTA en la página: fila 1 «1 Horario · 2 Datos del
 *   operativo» (o Horario · Tipo de personal · nota y la tabla de zonas), fila 2 [Personal | Transporte
 *   + Observaciones] y la barra de acciones fija. Todo sale de la matriz del formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan `transporte-backend/docs/PLAN-registro-formulario-configurable.md` §3. Vive DENTRO del
 * `<Formik>` de `FormOperativo` (lee y escribe con `useFormikContext`), que le pasa ya armados los
 * campos que comparte con el cajón (zonal y punto, instituciones, tipo de control, notas, compartir
 * unidad). Ninguna rama pregunta por el número del formulario.
 */

import { useFormikContext } from "formik";
import { useEffect, useRef, useState, type FC, type ReactNode } from "react";

import type { AreaPersonal, CatalogosFormulario } from "../../../interfaces/Formulario.ts";
import type { PersonaElegible } from "../../../interfaces/Personal.ts";
import {
  textoIdQueSeAsignara,
  useIdQueSeAsignara,
} from "../../../hooks/useIdQueSeAsignara.ts";
import { comoHoraInstitucional } from "../../../utils/horario.util.ts";
import {
  esNotaCargaAltaDe,
  estaDisponible,
  PREFIJO_NOTA_CARGA_ALTA,
} from "../../../utils/listaPersonal.util.ts";
import { agregarNota, horasAlineadas } from "../../../utils/notasOperativo.util.ts";
import { horarioCompleto, type HorarioDelOperativo } from "../../../utils/personal.util.ts";
import {
  conductorObligatorio,
  cuantasExcepciones,
  esExcepcionDeHorario,
  estadoDePasos,
  horarioListo,
  textoExcepcionesMantenidas,
  type PasoRegistro,
} from "../../../utils/registroConfigurable.util.ts";
import {
  faltantesDeZonas,
  rangosDeVistaPrevia,
  zonaVacia,
  type ZonaCaptura,
} from "../../../utils/registroPorZonas.util.ts";
import { nombreTipoTransporte } from "../../../utils/tipoTransporte.util.ts";
import { toast } from "../../../utils/mensaje.ts";
import {
  horarioDeLaCaptura,
  type ValoresOperativo,
} from "../../../utils/valoresOperativo.util.ts";
import { esTipoElegible } from "../../../utils/tipoOperativo.util.ts";
import { nombresQueFaltan } from "../../../utils/politicasOperativo.util.ts";
import MensajeModal from "../../common/MensajeModal.tsx";
import type { PersonaAgregada } from "../SelectorPersonal.tsx";
import SelectorTipoOperativo from "../SelectorTipoOperativo.tsx";
import BarraAccionesRegistro from "./BarraAccionesRegistro.tsx";
import CampoHorario from "./CampoHorario.tsx";
import { NumeroPaso } from "./EncabezadoPaso.tsx";
import PasoPersonal from "./PasoPersonal.tsx";
import PasoTransporte from "./PasoTransporte.tsx";
import TablaZonas from "./TablaZonas.tsx";

/** `id` de cada paso, para «ir al paso» desde la barra. */
const ID_PASO: Record<PasoRegistro, string> = {
  horario: "paso-datos",
  datos: "paso-datos",
  personal: "bloque-personal",
  transporte: "paso-transporte",
};

type RegistroHorizontalProps = {
  catalogos: CatalogosFormulario | null;
  formularioCodigo: string;
  fechaJornada: string | null;
  refrescoIdentificador: number;
  /** Zonal y punto (dos celdas), instituciones y tipo de control, ya armados por el formulario. */
  camposLugar: ReactNode;
  campoInstituciones: ReactNode;
  campoTipoControl: ReactNode;
  notas: ReactNode;
  sugerenciaCompartir: ReactNode;
  candidatos: PersonaElegible[];
  cargandoPersonal: boolean;
  personalAgregado: PersonaAgregada[];
  onAgregarPersona: (persona: PersonaElegible) => void;
  onRetirarPersona: (funcionarioId: number) => void;
  onReemplazarPersona?: (salienteId: number, entrante: PersonaElegible) => void;
  onCambiarHorarioPersona?: (funcionarioId: number, horaInicio: string, horaFin: string) => void;
  avisoPersonal: string | null;
  idPersonaRechazada: number | null;
  faltaPersonal: string | null;
  faltaComposicion: string[];
  onCrucesCambian: (cuantas: number) => void;
  motivoCruce: string | null;
  bloqueado: boolean;
  guardando: boolean;
  onLimpiar?: () => void;
  hayDatos: boolean;
  textoAccion: string;
  repartoSubtitulo: string;
  idCaptura?: string;
  fechaTramites?: string | null;
  onCambiarTramitePersona?: (funcionarioId: number, codigoTramite: string | null) => void;
};

const RegistroHorizontal: FC<RegistroHorizontalProps> = ({
  catalogos,
  formularioCodigo,
  fechaJornada,
  refrescoIdentificador,
  camposLugar,
  campoInstituciones,
  campoTipoControl,
  notas,
  sugerenciaCompartir,
  candidatos,
  cargandoPersonal,
  personalAgregado,
  onAgregarPersona,
  onRetirarPersona,
  onReemplazarPersona,
  onCambiarHorarioPersona,
  avisoPersonal,
  idPersonaRechazada,
  faltaPersonal,
  faltaComposicion,
  onCrucesCambian,
  motivoCruce,
  bloqueado,
  guardando,
  onLimpiar,
  hayDatos,
  textoAccion,
  repartoSubtitulo,
  idCaptura,
  fechaTramites,
  onCambiarTramitePersona,
}) => {
  const { values, setFieldValue, submitCount } = useFormikContext<ValoresOperativo>();
  const configuracion = catalogos?.configuracion;
  const multiZona = Boolean(configuracion?.multiZona ?? catalogos?.cantidadPorZona);
  const seleccionUnica = Boolean(configuracion?.seleccionUnica);
  const usaOcIc = esTipoElegible(catalogos?.idOperativo);
  const grupos = configuracion?.grupos ?? [];
  const horario = horarioDeLaCaptura(values);
  const zonas: ZonaCaptura[] = values.zonas && values.zonas.length > 0 ? values.zonas : [zonaVacia()];
  const [resaltado, setResaltado] = useState<PasoRegistro | null>(null);
  const [cambioDeTipo, setCambioDeTipo] = useState<AreaPersonal | null>(null);

  /** El tipo de personal: el de la persona elegida o, sin nadie, el marcado. */
  const tipoPersonal: AreaPersonal | null = seleccionUnica
    ? (personalAgregado[0]?.area ?? values.tipoPersonal ?? null)
    : null;

  /* El área que decide el prefijo de la vista previa: el tipo, o la primera persona elegida. */
  const areaDelId = tipoPersonal ?? personalAgregado[0]?.area ?? null;
  const vistaId = useIdQueSeAsignara({
    // OC/IC (ajustes F2): la misma consulta por tipo alimenta el encabezado y la barra.
    activo: usaOcIc ? Boolean(values.tipoCodigo) : !multiZona || tipoPersonal !== null,
    tipo: usaOcIc ? (values.tipoCodigo ?? null) : null,
    fecha: fechaJornada,
    formularioCodigo,
    area: areaDelId,
    refresco: refrescoIdentificador,
  });
  const rangos =
    multiZona && vistaId.estado === "listo"
      ? rangosDeVistaPrevia(zonas, vistaId.vista.prefijo, vistaId.vista.siguiente)
      : null;
  /** Un registro de varias personas crea un Id por persona (`variosPorPersona`). */
  const idsDeMas = catalogos?.variosPorPersona ? Math.max(0, personalAgregado.length - 1) : 0;
  const textoId = `${textoIdQueSeAsignara(vistaId)}${idsDeMas > 0 && vistaId.estado === "listo" ? ` … +${idsDeMas}` : ""}`;

  /*
    El horario del paso 1: quien tenía el anterior (o nada) toma el nuevo; las excepciones se
    mantienen. «El anterior» es el ÚLTIMO HORARIO COMPLETO (2026-11-25, `PLAN-registro-horario-por-
    persona.md` §5), no el valor a medio escribir: con «16:3» en el campo, la tecla siguiente ya no
    encontraba a nadie con ese horario y las personas se quedaban con el viejo.
  */
  const ultimoCompleto = useRef<HorarioDelOperativo | null>(horarioCompleto(horario) ? horario : null);
  useEffect(() => {
    if (horarioCompleto(horario)) ultimoCompleto.current = horario;
  }, [horario]);
  const cambiarHorario = (nuevo: HorarioDelOperativo) => {
    const anterior = ultimoCompleto.current;
    void setFieldValue("horarioOperativo", nuevo);
    if (!horarioCompleto(nuevo) || !onCambiarHorarioPersona) return;
    if (anterior && anterior.horaInicio === nuevo.horaInicio && anterior.horaFin === nuevo.horaFin) return;
    let mantienen = 0;
    for (const persona of personalAgregado) {
      const teniaElAnterior =
        (!persona.horaInicio && !persona.horaFin) ||
        (anterior !== null &&
          persona.horaInicio === anterior.horaInicio &&
          persona.horaFin === anterior.horaFin);
      if (teniaElAnterior && persona.editable !== false) {
        onCambiarHorarioPersona(persona.funcionarioId, nuevo.horaInicio, nuevo.horaFin);
      } else if (esExcepcionDeHorario(persona, nuevo)) {
        mantienen += 1;
      }
    }
    ultimoCompleto.current = nuevo;
    const aviso = textoExcepcionesMantenidas(mantienen);
    if (aviso) toast.info(aviso);
  };

  /*
    LA NOTA DE «AGREGAR IGUAL» (2026-11-25, plan `PLAN-aviso-carga-alta.md`, D2 opción A). Entra en
    las observaciones de la captura, como cualquier nota de la sesión (se ve, se corrige o se quita
    en «Observaciones») y viaja al registrar. Si se retira a la persona antes —sola, con «Quitar
    todos» o al cambiar el tipo—, su nota sale con ella: se sincroniza con quienes siguen elegidos.
  */
  const agregarNotaCargaAlta = (nota: string) => {
    const resultado = agregarNota(
      { notas: values.observaciones ?? [], horas: values.observacionesHoras ?? [] },
      nota,
      new Date(),
    );
    void setFieldValue("observaciones", resultado.notas);
    void setFieldValue("observacionesHoras", resultado.horas);
  };
  const notasHuerfanas = (values.observaciones ?? []).some(
    (nota) =>
      nota.startsWith(PREFIJO_NOTA_CARGA_ALTA) &&
      !personalAgregado.some((persona) => esNotaCargaAltaDe(nota, persona.nombre)),
  );
  useEffect(() => {
    if (!notasHuerfanas) return;
    const notas = values.observaciones ?? [];
    const horas = horasAlineadas(notas, values.observacionesHoras);
    const quedan = notas
      .map((nota, indice) => ({ nota, hora: horas[indice] }))
      .filter(
        ({ nota }) =>
          !nota.startsWith(PREFIJO_NOTA_CARGA_ALTA) ||
          personalAgregado.some((persona) => esNotaCargaAltaDe(nota, persona.nombre)),
      );
    void setFieldValue("observaciones", quedan.map(({ nota }) => nota));
    void setFieldValue("observacionesHoras", quedan.map(({ hora }) => hora));
  }, [notasHuerfanas, values.observaciones, values.observacionesHoras, personalAgregado, setFieldValue]);

  /* Los pasos: Horario, Datos, Personal, Transporte. */
  const faltaDatos = multiZona
    ? faltantesDeZonas(zonas)
    : nombresQueFaltan(values, null).filter((nombre) => nombre !== "observaciones");
  const pasos = estadoDePasos({
    horario,
    faltaDatos,
    faltaTipoDePersonal: multiZona && seleccionUnica && tipoPersonal === null,
    personas: personalAgregado.length,
    faltaPersonal: faltaPersonal === "personal" ? null : (faltaPersonal ?? motivoCruce),
    transporte: values.tipoTransporte,
  });
  const completo = (paso: PasoRegistro) => pasos.find((p) => p.paso === paso)?.completo ?? false;

  const irAPaso = (paso: PasoRegistro) => {
    const elemento = document.getElementById(ID_PASO[paso]);
    elemento?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    elemento?.focus({ preventScroll: true });
    setResaltado(paso);
    window.setTimeout(() => setResaltado((actual) => (actual === paso ? null : actual)), 1500);
  };

  /* Cambiar el tipo de personal con alguien elegido pide confirmar y lo quita. */
  const elegirTipo = (area: AreaPersonal) => {
    if (area === tipoPersonal) return;
    if (personalAgregado.length > 0) {
      setCambioDeTipo(area);
      return;
    }
    void setFieldValue("tipoPersonal", area);
  };
  const confirmarCambioDeTipo = () => {
    if (cambioDeTipo === null) return;
    for (const persona of personalAgregado) onRetirarPersona(persona.funcionarioId);
    void setFieldValue("tipoPersonal", cambioDeTipo);
    setCambioDeTipo(null);
  };

  const nocturno = conductorObligatorio(configuracion, horario);
  const resaltadoFila1 = resaltado === "horario" || resaltado === "datos";
  const prefijoDe = (area: AreaPersonal) =>
    catalogos?.prefijosPorArea?.find((fila) => fila.area === area)?.prefijo ?? null;
  const puntoElegido = (catalogos?.puntos ?? []).find((p) => String(p.id) === values.punto)?.nombre;
  const zonalesElegidas = (catalogos?.zonales ?? [])
    .filter((z) => values.zonalesIds.includes(z.id))
    .map((z) => z.nombre)
    .join(", ");

  const encabezadoId = usaOcIc && catalogos?.idOperativo ? (
    <SelectorTipoOperativo
      variante="encabezado"
      configuracion={catalogos.idOperativo}
      instituciones={catalogos.instituciones}
      modo="alta"
      formularioCodigo={formularioCodigo}
      fechaJornada={fechaJornada}
      refresco={refrescoIdentificador}
      deshabilitado={bloqueado}
      textoId={textoIdQueSeAsignara(vistaId)}
    />
  ) : multiZona ? (
    <span className="text-xs text-ayuda" data-id-encabezado>
      Id por zona · prefijo{" "}
      {tipoPersonal ? (prefijoDe(tipoPersonal) ?? "—") : "según el tipo de personal"}
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-2 rounded-card border border-dashed border-info-borde bg-info-fondo px-2.5 py-1 text-xs"
      data-id-encabezado
    >
      Id que se asignará:{" "}
      <span className="font-mono font-bold" data-testid="vista-previa-id">
        {textoId}
      </span>
    </span>
  );

  const excepciones = cuantasExcepciones(personalAgregado, horarioListo(horario) ? horario : null);
  const resumen = [
    {
      etiqueta: "Id",
      valor: multiZona && !tipoPersonal ? "—" : textoIdQueSeAsignara(vistaId),
      mono: true,
    },
    multiZona
      ? { etiqueta: "Zonas", valor: String(zonas.length) }
      : {
          etiqueta: "Zonal",
          valor: zonalesElegidas ? `${zonalesElegidas}${puntoElegido ? ` · ${puntoElegido}` : ""}` : "—",
        },
    {
      etiqueta: "Horario",
      valor: horarioListo(horario)
        ? `${comoHoraInstitucional(horario.horaInicio)}–${comoHoraInstitucional(horario.horaFin)}`
        : "—",
      distintivo: excepciones > 0 ? `${excepciones} distinto` : undefined,
    },
    {
      etiqueta: seleccionUnica ? "Persona" : "Personal",
      valor: seleccionUnica ? (personalAgregado.length > 0 ? "1" : "—") : String(personalAgregado.length),
    },
    {
      etiqueta: "Transporte",
      valor: `${nombreTipoTransporte(values.tipoTransporte)}${values.esMacrooperativo ? " · exclusivo" : ""}`,
    },
  ];

  return (
    <div className="flex flex-col gap-3" data-registro-horizontal>
      <section
        id="paso-datos"
        tabIndex={-1}
        aria-label="1 · Horario y 2 · Datos del operativo"
        className={`scroll-mt-4 rounded-card border focus:outline-none ${
          resaltadoFila1 ? "border-aviso-borde ring-4 ring-warning/30" : "border-base-200"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5 rounded-t-card border-b border-base-200 bg-base-200/40 px-3 py-2">
          <NumeroPaso numero={1} completo={completo("horario")} />
          <h3 className="text-sm font-semibold text-secondary">Horario</h3>
          <span className="ml-3.5">
            <NumeroPaso numero={2} completo={completo("datos")} />
          </span>
          <h3 className="text-sm font-semibold text-secondary">Datos del operativo</h3>
          {nocturno && (
            <span
              className="inline-flex h-[22px] items-center rounded-badge border border-aviso-borde bg-aviso-fondo px-2 text-11 font-semibold text-aviso-texto"
              data-franja-nocturna
            >
              🌙 Franja nocturna · conductor obligatorio
            </span>
          )}
          <span className="ml-auto">{encabezadoId}</span>
        </div>
        <div className="p-3">
          {multiZona ? (
            <>
              <div className="grid grid-cols-1 items-start gap-3 min-[1300px]:grid-cols-[1fr_1fr_1.2fr]">
                <CampoHorario
                  horario={horario}
                  onCambiar={cambiarHorario}
                  atajos={configuracion?.horariosFrecuentes ?? []}
                  deshabilitado={bloqueado}
                />
                <div className="form-control" role="radiogroup" aria-label="Tipo de personal">
                  <span className="label">
                    <span className="label-text">
                      Tipo de personal<span className="text-error ml-1">*</span>
                    </span>
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {grupos.map((grupo) => {
                      const activo = tipoPersonal === grupo.area;
                      const disponibles = candidatos.filter(
                        (persona) =>
                          persona.area === grupo.area &&
                          estaDisponible(persona, horarioCompleto(horario) ? horario : null),
                      ).length;
                      const prefijo = prefijoDe(grupo.area);
                      return (
                        <button
                          key={grupo.area}
                          type="button"
                          role="radio"
                          aria-checked={activo}
                          disabled={bloqueado}
                          data-tipo-personal={grupo.area}
                          className={`flex items-center gap-2.5 rounded-card border px-3 py-2 text-left ${
                            activo ? "border-primary bg-info-fondo" : "border-neutro-borde bg-base-100"
                          }`}
                          onClick={() => elegirTipo(grupo.area)}
                        >
                          <span
                            aria-hidden="true"
                            className={`size-4 shrink-0 rounded-full border-2 ${activo ? "border-[5px] border-primary" : "border-neutro-borde"}`}
                          />
                          <span>
                            <b className="block text-13">{grupo.etiqueta}</b>
                            <span className="text-11 text-ayuda">
                              DMIP · {disponibles} disponibles{prefijo ? ` · prefijo ${prefijo}` : ""}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="pt-6 text-xs text-ayuda">
                  ⓘ Zonal, punto, instituciones, tipo de control y cantidad se eligen <b>por zona</b>.
                  Persona, horario, transporte y observaciones son comunes a todo el operativo.
                </p>
              </div>
              <TablaZonas
                zonas={zonas}
                onCambiar={(lista) => void setFieldValue("zonas", lista)}
                catalogos={catalogos}
                rangos={rangos}
                indicePrincipal={0}
                deshabilitado={bloqueado}
                intentado={submitCount > 0}
              />
            </>
          ) : (
            <div className="grid grid-cols-1 items-start gap-3 min-[700px]:grid-cols-2 min-[1300px]:grid-cols-[minmax(300px,1.25fr)_repeat(4,minmax(0,1fr))]">
              <CampoHorario
                horario={horario}
                onCambiar={cambiarHorario}
                atajos={configuracion?.horariosFrecuentes ?? []}
                deshabilitado={bloqueado}
              />
              {camposLugar}
              {campoInstituciones}
              {campoTipoControl}
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-3 min-[1300px]:grid-cols-[minmax(0,1fr)_360px]">
        <PasoPersonal
          key={idCaptura}
          id="bloque-personal"
          numero={3}
          completo={completo("personal")}
          candidatos={candidatos}
          cargando={cargandoPersonal}
          agregadas={personalAgregado}
          onAgregar={onAgregarPersona}
          onRetirar={onRetirarPersona}
          onReemplazar={onReemplazarPersona}
          onCambiarHorario={onCambiarHorarioPersona}
          horario={horario}
          atajosHorario={configuracion?.horariosFrecuentes ?? []}
          grupos={grupos}
          seleccionUnica={seleccionUnica}
          tipoPersonal={tipoPersonal}
          deshabilitado={bloqueado}
          aviso={avisoPersonal}
          idPersonaRechazada={idPersonaRechazada}
          faltaComposicion={faltaComposicion}
          onCrucesCambian={onCrucesCambian}
          subtituloReparto={repartoSubtitulo}
          fechaTramites={fechaTramites}
          onCambiarTramite={onCambiarTramitePersona}
          requiereTramite={Boolean(configuracion?.requiereTramiteInspeccion)}
          onNotaCargaAlta={agregarNotaCargaAlta}
          resaltado={resaltado === "personal"}
        />
        <div className="flex min-w-0 flex-col gap-3">
          <PasoTransporte
            id="paso-transporte"
            numero={4}
            configuracion={configuracion}
            horario={horario}
            deshabilitado={bloqueado}
            porZonas={multiZona}
            resaltado={resaltado === "transporte"}
          >
            {sugerenciaCompartir}
          </PasoTransporte>
          <section aria-label="5 · Observaciones" className="rounded-card border border-base-200">
            <div className="flex items-center gap-2.5 rounded-t-card border-b border-base-200 bg-base-200/40 px-3 py-2">
              <NumeroPaso numero={5} completo={false} opcional />
              <h3 className="text-sm font-semibold text-secondary">Observaciones</h3>
              <span className="ml-auto text-xs text-ayuda">Opcional</span>
            </div>
            <div className="p-3">{notas}</div>
          </section>
        </div>
      </div>

      <BarraAccionesRegistro
        resumen={resumen}
        pasos={pasos}
        seleccionUnica={seleccionUnica}
        onIrAPaso={irAPaso}
        onLimpiar={onLimpiar}
        hayDatos={hayDatos}
        guardando={guardando}
        bloqueado={bloqueado}
        motivoCruce={motivoCruce}
        textoAccion={textoAccion}
      />

      <MensajeModal
        abierto={cambioDeTipo !== null}
        variante="advertencia"
        titulo={`¿Cambiar a ${grupos.find((g) => g.area === cambioDeTipo)?.etiqueta ?? "otro tipo"}?`}
        mensaje={`Se quitará a ${personalAgregado[0]?.nombre ?? "la persona elegida"}.`}
        textoSecundario="Cancelar"
        textoPrincipal="Cambiar"
        onPrincipal={confirmarCambioDeTipo}
        onSecundario={() => setCambioDeTipo(null)}
      />
    </div>
  );
};

export default RegistroHorizontal;
